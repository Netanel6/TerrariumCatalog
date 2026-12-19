import XCTest
@testable import AdminDomain

final class PlantMapperTests: XCTestCase {
    func testRoundTripKeepsDraftValues() throws {
        let draft = PlantDraft(
            name: "Labisia sp riau",
            categoryIds: ["orchids", "ferns"],
            price: 55,
            salePrice: 35,
            available: false,
            showOnWebsite: true,
            description: "text",
            size: "8 cm",
            shareUrl: "https://example.com/p",
            images: [PlantImageDraft(storagePath: "plants/1/a.jpg", alt: "alt", label: "label")]
        )
        let data = PlantMapper.fields(for: draft, slug: "labisia-sp-riau")
        let record = try PlantMapper.record(id: "1", data: data)

        XCTAssertEqual(record.slug, "labisia-sp-riau")
        XCTAssertEqual(record.categoryIds, ["orchids", "ferns"])
        XCTAssertEqual(record.price, 55)
        XCTAssertEqual(record.salePrice, 35)
        XCTAssertFalse(record.available)
        XCTAssertTrue(record.showOnWebsite)
        XCTAssertEqual(record.images, draft.images)
    }

    func testNullSalePriceReadsAsNil() throws {
        let data = PlantMapper.fields(for: PlantDraft(name: "A", categoryIds: ["orchids"], price: 30), slug: "a")
        XCTAssertNil(try PlantMapper.record(id: "1", data: data).salePrice)
    }

    func testLegacyCategoryIdIsReadWhenListIsMissing() throws {
        let data: [String: Any] = ["slug": "a", "name": "A", "price": 30, "categoryId": "other"]
        XCTAssertEqual(try PlantMapper.record(id: "1", data: data).categoryIds, ["other"])
    }

    func testMissingPriceThrows() {
        XCTAssertThrowsError(try PlantMapper.record(id: "1", data: ["slug": "a", "name": "A"])) { error in
            XCTAssertEqual(error as? PlantMapper.MappingError, .missingField("price"))
        }
    }

    func testWholeDoubleIsAccepted() throws {
        let data: [String: Any] = ["slug": "a", "name": "A", "price": 30.0]
        XCTAssertEqual(try PlantMapper.record(id: "1", data: data).price, 30)
    }

    func testMissingShowOnWebsiteReadsAsShown() throws {
        let data: [String: Any] = ["slug": "a", "name": "A", "price": 30]
        XCTAssertTrue(try PlantMapper.record(id: "1", data: data).showOnWebsite)
    }

    func testMiscFieldsHaveNoCategoryIds() {
        let draft = PlantDraft(name: "Pot", categoryIds: [], price: 20)
        let data = PlantMapper.fields(for: draft, slug: "pot", kind: .misc)
        XCTAssertNil(data["categoryIds"])
        XCTAssertNil(data["categoryId"])
        XCTAssertEqual(data["name"] as? String, "Pot")
    }

    func testPlantFieldsNeverWriteLegacyCategoryId() {
        let data = PlantMapper.fields(for: PlantDraft(name: "A", categoryIds: ["orchids"], price: 30), slug: "a")
        XCTAssertEqual(data["categoryIds"] as? [String], ["orchids"])
        XCTAssertNil(data["categoryId"])
    }

    func testRecordDraftRoundTrip() throws {
        let draft = PlantDraft(name: "A", categoryIds: ["orchids"], price: 30, salePrice: 20, size: "S")
        let record = try PlantMapper.record(id: "1", data: PlantMapper.fields(for: draft, slug: "a"))
        XCTAssertEqual(record.draft, draft)
    }

    func testAboutPhotosReadFromHeroImagePaths() {
        let record = SiteSettingsMapper.record(data: ["heroImagePaths": ["a.jpg", "", 3, "b.jpg"], "aboutText": " hi "])
        XCTAssertEqual(record.aboutPhotoPaths, ["a.jpg", "b.jpg"])
        XCTAssertEqual(record.aboutText, "hi")
    }
}
