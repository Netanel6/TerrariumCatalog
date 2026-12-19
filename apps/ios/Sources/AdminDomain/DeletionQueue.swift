import Foundation
import Observation

/// Delete with undo: a deleted item is hidden at once, and removed from the database only after the undo
/// window closes (owner's decision). If the app is closed during the window nothing was deleted.
/// Nothing is queued offline: a failed delete shows the item again with an error.
@MainActor
@Observable
public final class DeletionQueue {
    public struct Entry: Equatable, Sendable, Identifiable {
        public let id: String
        public let name: String
        public let kind: CatalogItemKind
        public let slug: String
        /// Storage files to delete after the item is gone, already without files other items still use.
        public let imagePaths: [String]

        public init(id: String, name: String, kind: CatalogItemKind, slug: String, imagePaths: [String] = []) {
            self.id = id
            self.name = name
            self.kind = kind
            self.slug = slug
            self.imagePaths = imagePaths
        }
    }

    /// Ids to hide from the list while their delete is pending.
    public private(set) var hiddenIds: Set<String> = []
    /// The latest deletion, shown in the undo toast until its window closes.
    public private(set) var toast: Entry?
    public private(set) var errorMessage: String?
    /// Technical detail of the last failed delete, for Debug builds.
    public private(set) var errorDetail: String?

    private var tasks: [String: Task<Void, Never>] = [:]
    private let sleep: @Sendable () async throws -> Void
    private let perform: @MainActor (Entry) async throws -> Void
    private let onCommitted: @MainActor () async -> Void

    /// - Parameter sleep: the undo window; 4 seconds in the app, instant or endless in tests.
    public init(
        sleep: @escaping @Sendable () async throws -> Void = { try await Task.sleep(for: .seconds(4)) },
        perform: @escaping @MainActor (Entry) async throws -> Void,
        onCommitted: @escaping @MainActor () async -> Void
    ) {
        self.sleep = sleep
        self.perform = perform
        self.onCommitted = onCommitted
    }

    public func request(_ entry: Entry) {
        guard tasks[entry.id] == nil else { return }
        errorMessage = nil
        hiddenIds.insert(entry.id)
        toast = entry
        tasks[entry.id] = Task { [weak self, sleep] in
            do {
                try await sleep()
            } catch {
                return // cancelled by undo
            }
            await self?.commit(entry)
        }
    }

    /// Brings the latest deleted item back, if its window is still open.
    public func undo() {
        guard let entry = toast, let task = tasks[entry.id] else { return }
        task.cancel()
        tasks[entry.id] = nil
        hiddenIds.remove(entry.id)
        toast = nil
    }

    public func dismissError() { errorMessage = nil }

    /// Waits for every pending deletion to finish. For tests.
    public func settled() async {
        for task in Array(tasks.values) { await task.value }
    }

    private func commit(_ entry: Entry) async {
        do {
            try await perform(entry)
            await onCommitted()
            hiddenIds.remove(entry.id)
        } catch {
            hiddenIds.remove(entry.id)
            errorMessage = "המחיקה לא הצליחה. הפריט חזר לרשימה."
            errorDetail = ErrorDetail.text(error)
        }
        tasks[entry.id] = nil
        if toast?.id == entry.id { toast = nil }
    }
}
