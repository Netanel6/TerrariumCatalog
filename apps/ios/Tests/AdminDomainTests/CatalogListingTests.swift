import XCTest
@testable import AdminDomain

final class CatalogListingTests: XCTestCase {
    private func item(
        _ id: String, _ name: String, price: Int = 40, sale: Int? = nil, available: Bool = true,
        categories: [String] = ["orchids"], photos: Int = 1, size: String = ""
    ) -> PlantRecord {
        PlantRecord(
            id: id, slug: id, name: name, categoryIds: categories, price: price, salePrice: sale,
            available: available, showOnWebsite: true, description: "", size: size, shareUrl: "",
            images: (0..<photos).map { PlantImageDraft(storagePath: "plants/\(id)/\($0).jpg", alt: name) }
        )
    }

    private let names = ["orchids": "סחלבים", "ferns": "שרכים"]

    // MARK: Row summary

    func testUnavailableWinsOverSale() {
        let row = ItemRowSummary(record: item("a", "A", sale: 30, available: false), kind: .plant, categoryNames: names)
        XCTAssertEqual(row.status, .unavailable)
    }

    func testSaleShowsSalePriceAndOldPrice() {
        let row = ItemRowSummary(record: item("a", "A", price: 40, sale: 30), kind: .plant, categoryNames: names)
        XCTAssertEqual(row.status, .onSale)
        XCTAssertEqual(row.shownPrice, 30)
        XCTAssertEqual(row.previousPrice, 40)
    }

    func testSaleNotBelowPriceIsIgnored() {
        let row = ItemRowSummary(record: item("a", "A", price: 40, sale: 40), kind: .plant, categoryNames: names)
        XCTAssertEqual(row.status, .available)
        XCTAssertEqual(row.shownPrice, 40)
        XCTAssertNil(row.previousPrice)
    }

    func testMissingFieldsAreListedInOrder() {
        let row = ItemRowSummary(record: item("a", "A", price: 0, categories: [], photos: 0), kind: .plant, categoryNames: names)
        XCTAssertEqual(row.missing, [.photo, .price, .category])
        XCTAssertEqual(row.meta, "חסר: תמונה, מחיר, קטגוריה")
        XCTAssertNil(row.shownPrice)
    }

    func testUnknownCategoryCountsAsMissing() {
        let row = ItemRowSummary(record: item("a", "A", categories: ["gone"]), kind: .plant, categoryNames: names)
        XCTAssertEqual(row.missing, [.category])
    }

    func testPlantMetaListsCategoryNames() {
        let row = ItemRowSummary(record: item("a", "A", categories: ["orchids", "ferns"]), kind: .plant, categoryNames: names)
        XCTAssertEqual(row.meta, "סחלבים · שרכים")
    }

    func testMiscNeedsNoCategoryAndShowsSize() {
        let sized = ItemRowSummary(record: item("m", "Pot", categories: [], size: "10 ס״מ"), kind: .misc, categoryNames: names)
        XCTAssertEqual(sized.meta, "10 ס״מ")
        let plain = ItemRowSummary(record: item("m", "Pot", categories: []), kind: .misc, categoryNames: names)
        XCTAssertEqual(plain.meta, "פריט שונות")
    }

    // MARK: Listing

    func testChipsSkipEmptyCategoriesAndFollowOrder() {
        let plants = [item("a", "A", categories: ["ferns"]), item("b", "B", categories: ["ferns", "orchids"])]
        let categories = [
            PlantCategory(id: "orchids", name: "סחלבים", order: 2),
            PlantCategory(id: "ferns", name: "שרכים", order: 1),
            PlantCategory(id: "empty", name: "ריקה", order: 0),
        ]
        let chips = CatalogListing.chips(plants: plants, categories: categories)
        XCTAssertEqual(chips.map(\.label), ["הכל 2", "שרכים 2", "סחלבים 1"])
        XCTAssertNil(chips.first?.categoryId)
    }

    func testVisibleFiltersByCategoryAndQueryAndSortsByName() {
        let items = [item("b", "Begonia"), item("a", "Anthurium", categories: ["ferns"]), item("c", "begonia rex")]
        XCTAssertEqual(CatalogListing.visible(items, categoryId: nil, query: "").map(\.id), ["a", "b", "c"])
        XCTAssertEqual(CatalogListing.visible(items, categoryId: "orchids", query: "").map(\.id), ["b", "c"])
        XCTAssertEqual(CatalogListing.visible(items, categoryId: nil, query: " BEGONIA ").map(\.id), ["b", "c"])
    }

    func testSummaryCountsWholeList() {
        let items = [item("a", "A"), item("b", "B", available: false), item("c", "C", sale: 20)]
        XCTAssertEqual(CatalogListing.summary(items), "3 פריטים · 1 לא זמינים · 1 במבצע")
    }

    func testPlantCountsCountEachPlantOncePerCategory() {
        let counts = CatalogListing.plantCounts([item("a", "A", categories: ["orchids", "orchids"]), item("b", "B")])
        XCTAssertEqual(counts["orchids"], 2)
    }

    // MARK: Site sections

    func testWhatsappIsOffWithoutPhone() {
        let status = SiteSection.whatsapp.status(for: .empty)
        XCTAssertEqual(status.label, "כבוי")
        XCTAssertTrue(status.needsAttention)
    }

    func testAboutCountsEmptyTexts() {
        var settings = SiteSettingsRecord.empty
        settings.aboutText = "טקסט"
        settings.aboutPhotoPaths = ["about/1.jpg"]
        let status = SiteSection.about.status(for: settings)
        XCTAssertEqual(status.label, "חסר 3")
        XCTAssertTrue(status.meta.hasPrefix("1 תמונות"))
    }

    func testCatalogIsFullWhenBothTextsExist() {
        var settings = SiteSettingsRecord.empty
        settings.catalogTitle = "כותרת"
        settings.catalogIntro = "פתיחה"
        XCTAssertEqual(SiteSection.catalog.status(for: settings).label, "מלא")
    }
}
