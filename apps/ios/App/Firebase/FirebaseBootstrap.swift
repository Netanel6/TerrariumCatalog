import Foundation
import FirebaseCore
import FirebaseFirestore
import AdminDomain

enum FirebaseBootstrap {
    /// Launch argument that turns on saving. Off by default, so a development run never writes to the
    /// live project by accident. Set it in the scheme ("-AdminWritesEnabled YES") only on purpose.
    static let writesEnabledArgument = "AdminWritesEnabled"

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

    /// Everything the catalog screens need from Firebase. `canEdit` is false for the public,
    /// signed-out browse: there the editor does not open at all.
    @MainActor
    static func catalogServices(canEdit: Bool) -> CatalogServices {
        let configured = FirebaseApp.app() != nil
        let writesOn = UserDefaults.standard.bool(forKey: writesEnabledArgument)
        let bucket = FirebaseApp.app()?.options.storageBucket
        var writer: (any PlantWriting)?
        if configured && canEdit && writesOn {
            writer = FirestorePlantWriter(db: Firestore.firestore())
        }
        return CatalogServices(
            canEdit: canEdit,
            writer: writer,
            newItemID: { kind in
                guard configured else { return UUID().uuidString }
                // Builds a random document id locally. Nothing is written until save.
                return Firestore.firestore().collection(FirestorePlantWriter.collection(for: kind)).document().documentID
            },
            imageURL: { path in StorageImageURL.url(bucket: bucket, path: path) }
        )
    }
}

/// Public download URL for a Storage path, the same form the website builds (image-url.ts).
/// Reading needs no SDK call: the Storage rules allow public reads of catalog images.
enum StorageImageURL {
    static func url(bucket: String?, path: String) -> URL? {
        guard let bucket, !bucket.isEmpty, !path.isEmpty else { return nil }
        var allowed = CharacterSet.alphanumerics
        allowed.insert(charactersIn: "-_.~")
        guard let encoded = path.addingPercentEncoding(withAllowedCharacters: allowed) else { return nil }
        return URL(string: "https://firebasestorage.googleapis.com/v0/b/\(bucket)/o/\(encoded)?alt=media")
    }
}
