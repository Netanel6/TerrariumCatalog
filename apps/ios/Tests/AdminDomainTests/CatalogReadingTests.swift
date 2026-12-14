import XCTest
@testable import AdminDomain

private struct FakeReader: AdminCatalogReading {
    var categoryResult: Result<[PlantCategory], Error> = .success([])
    var plantResult: Result<[PlantRecord], Error> = .success([])
    var miscResult: Result<[PlantRecord], Error> = .success([])
    var settingsResult: Result<SiteSettingsRecord, Error> = .success(.empty)

    func categories() async throws -> [PlantCategory] { try categoryResult.get() }
    func plants() async throws -> [PlantRecord] { try plantResult.get() }
    func misc() async throws -> [PlantRecord] { try miscResult.get() }
    func siteSettings() async throws -> SiteSettingsRecord { try settingsResult.get() }
}

private struct ReadFailure: Error {}

private func plant(_ id: String, _ name: String, categories: [String]) -> PlantRecord {
    PlantRecord(
        id: id, slug: id, name: name, categoryIds: categories,
        price: 30, salePrice: nil, available: true, showOnWebsite: true,
        description: "", size: "", shareUrl: "", images: []
    )
}

final class CatalogReadingTests: XCTestCase {
    // MARK: Grouping

    func testGroupsFollowCategoryOrderAndSortPlantsByName() {
        let categories = [
            PlantCategory(id: "ferns", name: "שרכים", order: 2),
            PlantCategory(id: "orchids", name: "סחלבים", order: 1),
        ]
        let plants = [
            plant("b", "Zeta", categories: ["ferns"]),
            plant("a", "Alpha", categories: ["orchids"]),
            plant("c", "Beta", categories: ["ferns"]),
        ]
        let groups = PlantGrouping.groups(plants: plants, categories: categories)

        XCTAssertEqual(groups.map { $0.category?.id }, ["orchids", "ferns"])
        XCTAssertEqual(groups[1].plants.map(\.name), ["Beta", "Zeta"])
    }

    func testPlantInTwoCategoriesAppearsInBoth() {
        let categories = [
            PlantCategory(id: "orchids", name: "סחלבים", order: 1),
            PlantCategory(id: "ferns", name: "שרכים", order: 2),
        ]
        let groups = PlantGrouping.groups(
            plants: [plant("x", "Shared", categories: ["orchids", "ferns"])],
            categories: categories
        )
        XCTAssertEqual(groups.map { $0.plants.map(\.id) }, [["x"], ["x"]])
    }

    func testUnknownOrMissingCategoriesGoToUncategorizedLast() {
        let categories = [PlantCategory(id: "orchids", name: "סחלבים", order: 1)]
        let plants = [
            plant("none", "No category", categories: []),
            plant("ghost", "Deleted category", categories: ["removed"]),
            plant("ok", "Known", categories: ["orchids"]),
        ]
        let groups = PlantGrouping.groups(plants: plants, categories: categories)

        XCTAssertEqual(groups.count, 2)
        XCTAssertNil(groups[1].category)
        XCTAssertEqual(groups[1].plants.map(\.id), ["ghost", "none"])
    }

    func testEmptyCategoriesAreOmitted() {
        let categories = [PlantCategory(id: "empty", name: "ריק", order: 1)]
        XCTAssertTrue(PlantGrouping.groups(plants: [], categories: categories).isEmpty)
    }

    // MARK: Site settings mapping

    func testMissingFieldsReadAsEmptyAndTextIsTrimmed() {
        let record = SiteSettingsMapper.record(data: [
            "catalogTitle": "  קטלוג  ",
            "catalogIntro": 42,
        ])
        XCTAssertEqual(record.catalogTitle, "קטלוג")
        XCTAssertEqual(record.catalogIntro, "")
        XCTAssertEqual(record.whatsappPhoneNumber, "")
        XCTAssertEqual(record.pickupOptions, [])
    }

    func testPickupItemsWithoutTitleAreDropped() {
        let record = SiteSettingsMapper.record(data: [
            "pickupOptions": [
                ["title": "איסוף עצמי", "subtitle": "בבית", "icon": "pin"],
                ["title": "   ", "subtitle": "ריק"],
                ["subtitle": "בלי כותרת"],
            ],
        ])
        XCTAssertEqual(record.pickupOptions, [PickupItem(title: "איסוף עצמי", subtitle: "בבית", icon: "pin")])
    }

    func testWrongTypedListReadsAsEmpty() {
        XCTAssertEqual(SiteSettingsMapper.record(data: ["goodToKnow": "not a list"]).goodToKnow, [])
    }

    // MARK: Snapshot loading

    func testLoadCollectsAllSources() async throws {
        let reader = FakeReader(
            categoryResult: .success([PlantCategory(id: "orchids", name: "סחלבים", order: 1)]),
            plantResult: .success([plant("p", "Plant", categories: ["orchids"])]),
            miscResult: .success([plant("m", "Pot", categories: [])]),
            settingsResult: .success(SiteSettingsRecord(
                catalogTitle: "כותרת", catalogIntro: "", orderGreeting: "",
                whatsappPhoneNumber: "", whatsappGreeting: "",
                pickupTitle: "", pickupOptionsTitle: "", pickupOptions: [],
                goodToKnowTitle: "", goodToKnow: [], pickupCallButton: ""
            ))
        )
        let snapshot = try await CatalogSnapshot.load(from: reader)

        XCTAssertEqual(snapshot.categories.count, 1)
        XCTAssertEqual(snapshot.plants.map(\.id), ["p"])
        XCTAssertEqual(snapshot.misc.map(\.id), ["m"])
        XCTAssertEqual(snapshot.settings.catalogTitle, "כותרת")
        XCTAssertFalse(snapshot.isEmpty)
    }

    func testAnyFailureThrowsInsteadOfReturningPartialCatalog() async {
        let reader = FakeReader(plantResult: .failure(ReadFailure()))
        do {
            _ = try await CatalogSnapshot.load(from: reader)
            XCTFail("expected the load to throw")
        } catch {
            XCTAssertTrue(error is ReadFailure)
        }
    }

    func testSettingsAloneDoNotCountAsCatalogContent() async throws {
        let snapshot = try await CatalogSnapshot.load(from: FakeReader())
        XCTAssertTrue(snapshot.isEmpty)
    }
}
