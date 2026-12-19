import Foundation
import FirebaseStorage
import AdminDomain

/// Deletes one file from Firebase Storage. Only built when saving is on (see FirebaseBootstrap).
/// Needs the Storage rule that lets the admin claim delete (apps/web/storage.rules).
struct FirebaseImageDeleter: ImageDeleting, @unchecked Sendable {
    let storage: Storage

    func delete(path: String) async throws {
        do {
            try await storage.reference().child(path).delete()
        } catch let error as NSError
            where error.domain == StorageErrorDomain && error.code == StorageErrorCode.objectNotFound.rawValue {
            // Already gone (some older paths never existed): nothing left to delete.
            return
        }
    }
}
