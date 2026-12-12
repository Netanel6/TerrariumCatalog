import XCTest
@testable import CatalogFeature

private struct StubRepository: CatalogRepository {
    let result: Result<[CatalogItem], Error>
    func items() async throws -> [CatalogItem] { try result.get() }
}

/// Counts calls so tests can check how often the store asks for data.
private actor CallCounter {
    private(set) var count = 0
    func increment() { count += 1 }
}

private struct CountingRepository: CatalogRepository {
    let counter: CallCounter
    let items: [CatalogItem]
    func items() async throws -> [CatalogItem] {
        await counter.increment()
        return items
    }
}

private let sampleItems = [CatalogItem(id: "a", title: "A", summary: "first")]

@MainActor
final class CatalogStoreTests: XCTestCase {
    func testPathIsNavigationStateThatReloadsKeep() async {
        let store = CatalogStore(repository: StubRepository(result: .success(sampleItems)))

        store.setPath(sampleItems)
        await store.send(.retryTapped)

        XCTAssertEqual(store.state.path, sampleItems)
        store.setPath([])
        XCTAssertEqual(store.state.path, [])
    }

    func testStartsLoading() {
        let store = CatalogStore(repository: StubRepository(result: .success(sampleItems)))

        XCTAssertEqual(store.state.content, .loading)
    }

    func testAppearedLoadsItems() async {
        let store = CatalogStore(repository: StubRepository(result: .success(sampleItems)))

        await store.send(.appeared)

        XCTAssertEqual(store.state.content, .loaded(sampleItems))
    }

    func testEmptyResultEndsEmptyNotFailed() async {
        let store = CatalogStore(repository: StubRepository(result: .success([])))

        await store.send(.appeared)

        XCTAssertEqual(store.state.content, .empty)
    }

    func testRepositoryErrorKeepsItsReason() async {
        let store = CatalogStore(repository: StubRepository(result: .failure(CatalogError.server)))

        await store.send(.appeared)

        XCTAssertEqual(store.state.content, .failed(.server))
    }

    func testUnexpectedErrorMapsToUnknown() async {
        let store = CatalogStore(repository: StubRepository(result: .failure(URLError(.badURL))))

        await store.send(.appeared)

        XCTAssertEqual(store.state.content, .failed(.unknown))
    }

    func testRetryAfterFailureLoadsItems() async {
        let store = CatalogStore(repository: StubRepository(result: .success(sampleItems)))

        await store.send(.retryTapped)

        XCTAssertEqual(store.state.content, .loaded(sampleItems))
    }

    func testAppearedDoesNotReloadAfterLoading() async {
        let counter = CallCounter()
        let store = CatalogStore(repository: CountingRepository(counter: counter, items: sampleItems))

        await store.send(.appeared)
        await store.send(.appeared)

        let calls = await counter.count
        XCTAssertEqual(calls, 1)
        XCTAssertEqual(store.state.content, .loaded(sampleItems))
    }

    func testRetryReloadsEvenWhenLoaded() async {
        let counter = CallCounter()
        let store = CatalogStore(repository: CountingRepository(counter: counter, items: sampleItems))

        await store.send(.appeared)
        await store.send(.retryTapped)

        let calls = await counter.count
        XCTAssertEqual(calls, 2)
    }

    func testDemoRepositoryLoadsSampleItems() async {
        let store = CatalogStore(repository: DemoCatalogRepository())

        await store.send(.appeared)

        guard case .loaded(let items) = store.state.content else {
            return XCTFail("Expected loaded, got \(store.state.content)")
        }
        XCTAssertFalse(items.isEmpty)
    }
}
