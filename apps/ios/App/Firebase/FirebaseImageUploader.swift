import Foundation
import FirebaseStorage
import AdminDomain

/// Uploads one JPEG to Firebase Storage. Only built when saving is on (see FirebaseBootstrap).
/// `Storage` is documented as thread-safe but is not marked Sendable in the SDK, hence `@unchecked`.
struct FirebaseImageUploader: ImageUploading, @unchecked Sendable {
    let storage: Storage

    func upload(jpegData: Data, to path: String) async throws {
        let metadata = StorageMetadata()
        // The Storage rules accept image content types only.
        metadata.contentType = "image/jpeg"
        _ = try await storage.reference().child(path).putDataAsync(jpegData, metadata: metadata)
    }
}
