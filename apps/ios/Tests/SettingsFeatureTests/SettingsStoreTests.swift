import XCTest
@testable import SettingsFeature

/// In-memory repository, so tests do not touch real preferences.
private final class MemoryAppearanceRepository: AppearanceRepository {
    var mode: AppearanceMode
    private(set) var saveCount = 0

    init(mode: AppearanceMode) { self.mode = mode }

    func load() -> AppearanceMode { mode }
    func save(_ mode: AppearanceMode) {
        self.mode = mode
        saveCount += 1
    }
}

@MainActor
final class SettingsStoreTests: XCTestCase {
    func testStartsFromSavedAppearance() {
        let store = SettingsStore(repository: MemoryAppearanceRepository(mode: .dark))

        XCTAssertEqual(store.appearance, .dark)
    }

    func testSetAppearanceUpdatesStateAndSaves() {
        let repository = MemoryAppearanceRepository(mode: .system)
        let store = SettingsStore(repository: repository)

        store.setAppearance(.light)

        XCTAssertEqual(store.appearance, .light)
        XCTAssertEqual(repository.mode, .light)
        XCTAssertEqual(repository.saveCount, 1)
    }

    func testUserDefaultsRoundTripsAcrossInstances() throws {
        let name = "SettingsFeatureTests-\(UUID().uuidString)"
        let suite = try XCTUnwrap(UserDefaults(suiteName: name))
        defer { suite.removePersistentDomain(forName: name) }

        UserDefaultsAppearanceRepository(defaults: suite).save(.dark)

        XCTAssertEqual(UserDefaultsAppearanceRepository(defaults: suite).load(), .dark)
    }

    func testUnknownStoredValueFallsBackToSystem() throws {
        let name = "SettingsFeatureTests-\(UUID().uuidString)"
        let suite = try XCTUnwrap(UserDefaults(suiteName: name))
        defer { suite.removePersistentDomain(forName: name) }
        suite.set("neon", forKey: "appearance")

        XCTAssertEqual(UserDefaultsAppearanceRepository(defaults: suite).load(), .system)
    }
}
