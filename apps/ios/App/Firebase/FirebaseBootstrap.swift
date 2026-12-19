import Foundation
import FirebaseCore
import FirebaseFirestore
import FirebaseStorage
import AdminDomain

enum FirebaseBootstrap {
    /// Launch argument that turns on saving in Prod. Dev saves without it. Off by default in Prod, so a run
    /// never writes to the live project by accident. Set it in the scheme ("-AdminWritesEnabled YES") only on purpose.
    static let writesEnabledArgument = "AdminWritesEnabled"

    /// The environment of this build (Info.plist `APP_ENV`). Nil means not configured: Firebase stays off.
    static let environment = AppEnvironment(infoValue: Bundle.main.object(forInfoDictionaryKey: AppEnvironment.infoKey))

    /// Why Firebase was not configured, when it was refused. Debug builds show it on the sign-in screen.
    private(set) nonisolated(unsafe) static var notConfiguredReason: String?

    /// True once `FirebaseApp.configure()` has run. Reads `allApps`, not `FirebaseApp.app()`: the latter logs
    /// "The default Firebase app has not yet been configured" as an error whenever it is called too early,
    /// including by the check that decides whether to configure.
    static var isConfigured: Bool {
        FirebaseApp.allApps?.isEmpty == false
    }

    /// Configures Firebase once, with the plist that matches `APP_ENV`. Fails closed: an unknown environment,
    /// or a plist whose project id is not the one this environment expects, leaves Firebase off.
    /// A missing plist also leaves it off quietly, so the app still launches.
    static func configureIfNeeded() {
        guard !isConfigured else { return }
        guard let environment else {
            notConfiguredReason = "APP_ENV is missing or not dev/prod"
            return
        }
        guard let path = Bundle.main.path(forResource: environment.plistResourceName, ofType: "plist") else {
            notConfiguredReason = "\(environment.plistResourceName).plist is not bundled"
            return
        }
        guard let options = FirebaseOptions(contentsOfFile: path) else {
            notConfiguredReason = "\(environment.plistResourceName).plist cannot be read"
            return
        }
        let check = environment.checkProjectID(options.projectID)
        guard check.isMatch else {
            notConfiguredReason = check.reason
            return
        }
        FirebaseApp.configure(options: options)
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
        let writesOn = environment?.writesEnabled(launchArgument: UserDefaults.standard.bool(forKey: writesEnabledArgument)) ?? false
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
