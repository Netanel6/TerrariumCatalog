import XCTest
@testable import AdminDomain

final class PhotoEditingTests: XCTestCase {
    func testLargeImageIsScaledToFitLongestSide() {
        let size = ImageSizing.fittedSize(width: 4000, height: 3000)
        XCTAssertEqual(size.width, 1600)
        XCTAssertEqual(size.height, 1200)
        let portrait = ImageSizing.fittedSize(width: 3000, height: 4000)
        XCTAssertEqual(portrait.width, 1200)
        XCTAssertEqual(portrait.height, 1600)
    }

    func testSmallImageIsNeverEnlarged() {
        let size = ImageSizing.fittedSize(width: 800, height: 600)
        XCTAssertEqual(size.width, 800)
        XCTAssertEqual(size.height, 600)
    }

    func testEmptyImageHasNoSize() {
        XCTAssertEqual(ImageSizing.fittedSize(width: 0, height: 10).width, 0)
    }

    func testPathsUseOneFolderPerItem() {
        XCTAssertEqual(PhotoPath.make(kind: .plant, itemId: "p", fileId: "f"), "plants/p/f.jpg")
        XCTAssertEqual(PhotoPath.make(kind: .misc, itemId: "m", fileId: "f"), "misc/m/f.jpg")
    }

    func testRemovingOutOfRangeChangesNothing() {
        let images = [PlantImageDraft(storagePath: "a", alt: "")]
        XCTAssertEqual(PhotoList.removing(images, at: 3), images)
        XCTAssertEqual(PhotoList.makePrimary(images, at: 0), images)
    }
}

final class ImageCleanupTests: XCTestCase {
    func testOnlyRemovedUnprotectedPathsAreDeleted() {
        let result = ImageCleanup.removable(
            old: ["a", "b", "c", "b", ""], kept: ["a"], protected: ["c"]
        )
        XCTAssertEqual(result, ["b"])
    }

    func testSnapshotProtectsOtherItemsAndTheAboutGallery() {
        func item(_ id: String, _ paths: [String]) -> PlantRecord {
            PlantRecord(
                id: id, slug: id, name: id, categoryIds: [], price: 1, salePrice: nil, available: true,
                showOnWebsite: true, description: "", size: "", shareUrl: "",
                images: paths.map { PlantImageDraft(storagePath: $0, alt: "") }
            )
        }
        var settings = SiteSettingsRecord.empty
        settings.aboutPhotoPaths = ["about/1.jpg"]
        let snapshot = CatalogSnapshot(
            categories: [], plants: [item("p1", ["x", "shared"]), item("p2", ["shared"])],
            misc: [item("m1", ["m"])], settings: settings
        )
        XCTAssertEqual(snapshot.imagePathsInUse(excludingItemId: "p1"), ["shared", "m", "about/1.jpg"])
        XCTAssertEqual(snapshot.itemImagePaths, ["x", "shared", "m"])
    }
}

final class ImageCaptionRoundTripTests: XCTestCase {
    func testCaptionSurvivesReadAndWrite() throws {
        let stored: [String: Any] = [
            "slug": "a", "name": "A", "categoryIds": ["c"], "price": 10, "available": true,
            "showOnWebsite": true, "description": "", "size": "", "shareUrl": "",
            "images": [["storagePath": "p.jpg", "alt": "x", "label": "", "caption": "לוח שנה"]],
        ]
        let draft = try PlantMapper.record(id: "p1", data: stored).draft
        XCTAssertEqual(draft.images.first?.caption, "לוח שנה")
        let written = PlantMapper.fields(for: draft, slug: "a")
        let images = written["images"] as? [[String: Any]]
        XCTAssertEqual(images?.first?["caption"] as? String, "לוח שנה")
    }

    func testEmptyCaptionIsNotWritten() {
        let draft = PlantDraft(name: "A", categoryIds: ["c"], price: 1, images: [PlantImageDraft(storagePath: "p.jpg", alt: "")])
        let images = PlantMapper.fields(for: draft, slug: "a")["images"] as? [[String: Any]]
        XCTAssertNil(images?.first?["caption"])
    }
}
