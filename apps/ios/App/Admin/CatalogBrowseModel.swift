import Foundation
import Observation
import AdminDomain

/// Loads the catalog once per call for the admin screens. Never writes; saves go through the editor.
@MainActor
@Observable
final class CatalogBrowseModel {
    enum Content {
        case loading
        /// Firebase is not configured on this device, so nothing can be read.
        case unavailable
        case failed
        case loaded(CatalogSnapshot)
    }

    private(set) var content: Content = .loading
    private let reader: (any AdminCatalogReading)?

    init(reader: (any AdminCatalogReading)?) {
        self.reader = reader
    }

    func load() async {
        guard let reader else {
            content = .unavailable
            return
        }
        // A reload after a save keeps the current lists on screen instead of flashing a spinner.
        if case .loaded = content {} else { content = .loading }
        do {
            let snapshot = try await CatalogSnapshot.load(from: reader)
            content = .loaded(snapshot)
        } catch is CancellationError {
            // A cancelled load (for example, the screen went away) leaves the previous state alone.
            return
        } catch {
            // The error text is not shown: it can name fields or paths from the database.
            content = .failed
        }
    }
}
