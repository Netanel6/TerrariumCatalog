import Foundation
import FirebaseCore
import FirebaseFirestore
import FirebaseStorage
import AdminDomain

enum FirebaseBootstrap {
    /// Launch argument that turns on saving. Off by default, so a development run never writes to the
    /// live project by accident. Set it in the scheme ("-AdminWritesEnabled YES") only on purpose.
    static let writesEnabledArgument = "AdminWritesEnabled"

    /// True once `FirebaseApp.configure()` has run. Reads `allApps`, not `FirebaseApp.app()`: the latter logs
    /// "The default Firebase app has not yet been configured" as an error whenever it is called too early,
    /// including by the check that decides whether to configure.
    static var isConfigured: Bool {
        FirebaseApp.allApps?.isEmpty == false
    }

    /// Configures Firebase once. Skips quietly when the plist is not bundled, so the app still launches.
    static func configureIfNeeded() {
        guard !isConfigured,
              Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist") != nil else { return }
        FirebaseApp.configure()
    }

    /// Read-only catalog source for the admin screens. Nil when Firebase is not configured on this device.
    static func catalogReader() -> (any AdminCatalogReading)? {
        guard isConfigured else { return nil }
        return FirestoreCatalogReader(db: Firestore.firestore())
    }

    /// Everything the catalog screens need from Firebase. `canEdit` is false for the public,
    /// signed-out browse: there the editor does not open at all.
    @MainActor
    static func catalogServices(canEdit: Bool) -> CatalogServices {
        let configured = isConfigured
        let writesOn = UserDefaults.standard.bool(forKey: writesEnabledArgument)
        let bucket = configured ? FirebaseApp.app()?.options.storageBucket : nil
        var writer: (any PlantWriting)?
        var uploader: (any ImageUploading)?
        var imageDeleter: (any ImageDeleting)?
        var categoryWriter: (any CategoryWriting)?
        var itemDeleter: (any ItemDeleting)?
        var siteWriter: (any SiteSettingsWriting)?
        if configured && canEdit && writesOn {
            let db = Firestore.firestore()
            writer = FirestorePlantWriter(db: db)
            categoryWriter = FirestoreCategoryWriter(db: db)
            itemDeleter = FirestoreItemDeleter(db: db)
            siteWriter = FirestoreSiteSettingsWriter(db: db)
            uploader = FirebaseImageUploader(storage: Storage.storage())
            imageDeleter = FirebaseImageDeleter(storage: Storage.storage())
        }
        return CatalogServices(
            canEdit: canEdit,
            writer: writer,
            uploader: uploader,
            imageDeleter: imageDeleter,
            categoryWriter: categoryWriter,
            itemDeleter: itemDeleter,
            siteWriter: siteWriter,
            newCategoryID: {
                guard configured else { return UUID().uuidString }
                return Firestore.firestore().collection("categories").document().documentID
            },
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
