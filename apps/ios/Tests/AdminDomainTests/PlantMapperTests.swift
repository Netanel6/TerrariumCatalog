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
}
