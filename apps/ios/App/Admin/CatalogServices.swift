import Foundation
import AdminDomain

/// What the catalog screens get from the composition root. No Firebase types here.
struct CatalogServices {
    /// False for the signed-out public browse: rows do not open the editor.
    let canEdit: Bool
    /// Nil while saving is turned off (Prod without the launch flag; see `FirebaseBootstrap.writesEnabledArgument`).
    /// The editor still opens and validates, but the save button stays disabled.
    let writer: (any PlantWriting)?
    /// Nil while saving is off. Picked photos then stay on the device.
    let uploader: (any ImageUploading)?
    /// Nil while saving is off. Removes Storage files of deleted photos and items.
    let imageDeleter: (any ImageDeleting)?
    /// Nil while saving is off, like `writer`.
    let categoryWriter: (any CategoryWriting)?
    let itemDeleter: (any ItemDeleting)?
    let siteWriter: (any SiteSettingsWriting)?
    /// A fresh document id for a new category. Local only.
    let newCategoryID: @MainActor () -> String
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

/// Messages shown while writing is off (the Prod default, or Firebase not configured; see `FirebaseBootstrap.writesEnabledArgument`).
enum AdminNotice {
    static var savingOff: String {
        FirebaseBootstrap.environment == .dev
            ? "השמירה כבויה (אין חיבור ל-Firebase)."
            : "השמירה כבויה בסביבת הייצור. להפעלה: Edit Scheme › Run › סמנו AdminWritesEnabled."
    }
    /// The message, plus the technical detail in Debug builds only.
    static func withDetail(_ message: String, _ detail: String?) -> String {
        #if DEBUG
        if let detail { return "\(message) [\(detail)]" }
        #endif
        return message
    }

    static var deletingOff: String {
        FirebaseBootstrap.environment == .dev
            ? "המחיקה כבויה (אין חיבור ל-Firebase)."
            : "המחיקה כבויה בסביבת הייצור. להפעלה: Edit Scheme › Run › סמנו AdminWritesEnabled."
    }
}
