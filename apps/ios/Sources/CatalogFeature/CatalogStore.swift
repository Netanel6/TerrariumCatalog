import Observation

/// Presentation store for the catalog screen: state is read-only to views, and the
/// view changes it only by sending an `Intent`. Lives in CatalogFeature so it can be
/// tested without a UI host.
@MainActor @Observable
public final class CatalogStore {
    public struct State: Equatable, Sendable {
        public enum Content: Equatable, Sendable {
            case loading
            case loaded([CatalogItem])
            case empty
            case failed(CatalogError)
        }

        public var content: Content = .loading
        /// Navigation state for the catalog stack. Survives reloads.
        public var path: [CatalogItem] = []

        public init() {}
    }

    public enum Intent: Equatable, Sendable {
        /// Sent when the screen appears. Loads once; later appearances reuse the result.
        case appeared
        /// Sent by the retry control and pull-to-refresh. Always reloads.
        case retryTapped
    }

    public private(set) var state = State()
    private let repository: any CatalogRepository
    private var loadTask: Task<Void, Never>?

    public init(repository: any CatalogRepository) {
        self.repository = repository
    }

    /// Completes when the requested load has finished, so callers can await it.
    public func send(_ intent: Intent) async {
        switch intent {
        case .appeared:
            if let inFlight = loadTask {
                await inFlight.value
            } else {
                await reload()
            }
        case .retryTapped:
            await reload()
        }
    }

    /// Called by the navigation stack on push and pop. Navigation is state, not a one-shot action.
    public func setPath(_ path: [CatalogItem]) {
        state.path = path
    }

    private func reload() async {
        loadTask?.cancel()
        state.content = .loading
        let task = Task { await fetch() }
        loadTask = task
        await task.value
    }

    private func fetch() async {
        let outcome: State.Content
        do {
            let items = try await repository.items()
            outcome = items.isEmpty ? .empty : .loaded(items)
        } catch is CancellationError {
            // A newer load owns the state now, so leave it unchanged.
            return
        } catch let error as CatalogError {
            outcome = .failed(error)
        } catch {
            outcome = .failed(.unknown)
        }
        // A superseded load must not overwrite the newer result.
        guard !Task.isCancelled else { return }
        state.content = outcome
    }
}
