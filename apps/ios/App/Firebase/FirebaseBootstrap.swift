import Foundation
import FirebaseCore
import FirebaseFirestore
import AdminDomain

enum FirebaseBootstrap {
    /// Configures Firebase once. Skips quietly when the plist is not bundled, so the app still launches.
    static func configureIfNeeded() {
        guard FirebaseApp.app() == nil,
              Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist") != nil else { return }
        FirebaseApp.configure()
    }

    /// Read-only catalog source for the admin screens. Nil when Firebase is not configured on this device.
    static func catalogReader() -> (any AdminCatalogReading)? {
        guard FirebaseApp.app() != nil else { return nil }
        return FirestoreCatalogReader(db: Firestore.firestore())
    }
}
