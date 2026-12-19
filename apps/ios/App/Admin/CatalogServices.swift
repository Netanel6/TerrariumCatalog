import Foundation
import AdminDomain

/// What the catalog screens get from the composition root. No Firebase types here.
struct CatalogServices {
    /// False for the signed-out public browse: rows do not open the editor.
    let canEdit: Bool
    /// Nil while saving is turned off (see `FirebaseBootstrap.writesEnabledArgument`).
    /// The editor still opens and validates, but the save button stays disabled.
    let writer: (any PlantWriting)?
    /// A fresh document id for a new item. Local only, nothing is written.
    let newItemID: @MainActor (CatalogItemKind) -> String
    /// Public URL of a Storage path, or nil when it cannot be built.
    let imageURL: (String) -> URL?
}

/// Stands in when saving is off. Never called: the editor disables save first.
struct SavingDisabledWriter: PlantWriting {
    struct Disabled: Error {}
    func write(_ write: PlantWrite) async throws { throw Disabled() }
}

/// Typed navigation value for the editor.
enum EditorRoute: Hashable {
    case existing(CatalogItemKind, id: String)
    case new(CatalogItemKind)
}
