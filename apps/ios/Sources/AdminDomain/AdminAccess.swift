import Foundation

/// Admin rights come from the Firebase custom claim `admin`, set once by the owner's script.
/// Firestore and Storage rules already check the same claim. The app checks it too, so that
/// a signed-in user without the claim never reaches the admin screens.
public enum AdminAccess {
    public static func isAdmin(claims: [String: Any]) -> Bool {
        (claims["admin"] as? Bool) == true
    }
}
