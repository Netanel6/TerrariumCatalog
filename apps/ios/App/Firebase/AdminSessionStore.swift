import Foundation
import Observation
import FirebaseAuth
import FirebaseCore
import AdminDomain

/// Email/password sign-in for the admin app. Firebase stays in App/Firebase.
/// Never stores, logs or displays the password.
@MainActor
@Observable
final class AdminSessionStore {
    enum Status: Equatable {
        case unconfigured
        case signedOut
        case signingIn
        case signedIn(email: String?)
    }

    private(set) var status: Status
    private(set) var errorMessage: String?
    private var listener: AuthStateDidChangeListenerHandle?
    
    init() {
        guard FirebaseBootstrap.isConfigured else {
            status = .unconfigured
            return
        }
        if Auth.auth().currentUser != nil {
            status = .signingIn
            Task { await self.verifyAdmin() }
        } else {
            status = .signedOut
        }
        listener = Auth.auth().addStateDidChangeListener { [weak self] _, user in
            Task { @MainActor in self?.applyAuthState(user) }
        }
    }

    func signIn(email: String, password: String) async {
        guard status == .signedOut else { return }
        status = .signingIn
        errorMessage = nil
        do {
            _ = try await Auth.auth().signIn(withEmail: email, password: password)
            await verifyAdmin()
        } catch {
            status = .signedOut
            errorMessage = Self.message(for: error)
        }
    }

    func signOut() {
        guard case .signedIn = status else { return }
        do {
            try Auth.auth().signOut()
            status = .signedOut
            errorMessage = nil
        } catch {
            errorMessage = "ההתנתקות לא הצליחה. נסה שוב."
        }
    }

    /// Forces a token refresh so the claim is current, then signs out anyone without `admin`.
    private func verifyAdmin() async {
        do {
            guard let user = Auth.auth().currentUser else {
                status = .signedOut
                errorMessage = "לא הצלחנו לאמת את החשבון. נסה שוב כשיש חיבור."
                return
            }
            let token = try await user.getIDTokenResult(forcingRefresh: true)
            guard AdminAccess.isAdmin(claims: token.claims) else {
                try? Auth.auth().signOut()
                status = .signedOut
                errorMessage = "החשבון הזה אינו מוגדר כמנהל."
                return
            }
            status = .signedIn(email: user.email)
        } catch {
            try? Auth.auth().signOut()
            status = .signedOut
            errorMessage = "לא הצלחנו לאמת את החשבון. נסה שוב כשיש חיבור."
        }
    }

    private func applyAuthState(_ user: User?) {
        if user == nil, case .signedIn = status {
            status = .signedOut
        }
    }

    private static func message(for error: Error) -> String {
        if (error as NSError).code == AuthErrorCode.operationNotAllowed.rawValue {
            return "ספק ההתחברות באימייל וסיסמה אינו מופעל בפרויקט."
        }
        return "ההתחברות נכשלה. בדוק את האימייל והסיסמה ונסה שוב."
    }
}
