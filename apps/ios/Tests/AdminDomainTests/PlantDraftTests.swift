import XCTest
@testable import AdminDomain

final class PlantDraftTests: XCTestCase {
    private let known: Set<String> = ["orchids", "ferns"]

    private func draft(
        name: String = "Labisia",
        categories: [String] = ["orchids"],
        price: Int = 55,
        sale: Int? = nil
    ) -> PlantDraft {
        PlantDraft(name: name, categoryIds: categories, price: price, salePrice: sale)
    }

    func testValidDraftHasNoIssues() {
        XCTAssertEqual(draft(sale: 35).validate(knownCategoryIds: known), [])
    }

    func testSaleMustBeLowerThanPrice() {
        XCTAssertEqual(draft(sale: 55).validate(knownCategoryIds: known), [.salePriceNotBelowPrice])
        XCTAssertEqual(draft(sale: 60).validate(knownCategoryIds: known), [.salePriceNotBelowPrice])
    }

    func testZeroPricesAreRejected() {
        XCTAssertEqual(draft(price: 0).validate(knownCategoryIds: known), [.priceNotPositive])
        XCTAssertEqual(draft(sale: 0).validate(knownCategoryIds: known), [.salePriceNotPositive])
    }

    func testNameAndCategoriesAreRequired() {
        XCTAssertEqual(
            draft(name: "   ", categories: []).validate(knownCategoryIds: known),
            [.emptyName, .noCategory]
        )
    }

    func testUnknownCategoryIsReported() {
        XCTAssertEqual(
            draft(categories: ["orchids", "gone"]).validate(knownCategoryIds: known),
            [.unknownCategory("gone")]
        )
    }

    func testImageWithoutPathIsReported() {
        var value = draft()
        value.images = [PlantImageDraft(storagePath: " ", alt: "x")]
        XCTAssertEqual(value.validate(knownCategoryIds: known), [.imageWithoutPath])
    }

    func testEffectivePriceUsesSaleOnlyWhenLower() {
        XCTAssertEqual(draft(sale: 35).effectivePrice, 35)
        XCTAssertEqual(draft().effectivePrice, 55)
    }

    func testPickupItemNeedsTitle() {
        XCTAssertTrue(PickupItem(title: "איסוף").isValid)
        XCTAssertFalse(PickupItem(title: "  ").isValid)
    }

    func testPickupIconKeysMatchTheSite() {
        XCTAssertEqual(PickupIcon.symbol(for: "pin"), "mappin.and.ellipse")
        XCTAssertEqual(PickupIcon.symbol(for: "bookmark"), "bookmark")
        XCTAssertNil(PickupIcon.symbol(for: "unknown"))
        XCTAssertEqual(Set(PickupIcon.options.map(\.key)).count, PickupIcon.options.count)
    }

    func testMiscSkipsCategoryChecks() {
        let misc = PlantDraft(name: "Pot", categoryIds: [], price: 20)
        XCTAssertEqual(misc.validate(knownCategoryIds: [], kind: .misc), [])
        XCTAssertEqual(misc.validate(knownCategoryIds: []), [.noCategory])
    }

    func testGeneratedAltUsesNameAndLabel() {
        let draft = PlantDraft(
            name: "  Begonia  ", categoryIds: ["a"], price: 10,
            images: [
                PlantImageDraft(storagePath: "p/1.jpg", alt: "old", label: "פרח"),
                PlantImageDraft(storagePath: "p/2.jpg", alt: "", label: "  "),
            ]
        )
        XCTAssertEqual(draft.withGeneratedAlts().images.map(\.alt), ["Begonia – פרח", "Begonia"])
    }
}
