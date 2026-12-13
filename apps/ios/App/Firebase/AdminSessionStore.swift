import Foundation
import Observation
import FirebaseAuth
import FirebaseCore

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
        guard FirebaseApp.app() != nil else {
            status = .unconfigured
            return
        }
        status = Auth.auth().currentUser.map { .signedIn(email: $0.email) } ?? .signedOut
        listener = Auth.auth().addStateDidChangeListener { [weak self] _, user in
            Task { @MainActor in self?.applyAuthState(user) }
        }
    }

    func signIn(email: String, password: String) async {
        guard status == .signedOut else { return }
        status = .signingIn
        errorMessage = nil
        do {
            let result = try await Auth.auth().signIn(withEmail: email, password: password)
            status = .signedIn(email: result.user.email)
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

    private func applyAuthState(_ user: User?) {
        if let user {
            status = .signedIn(email: user.email)
        } else if case .signedIn = status {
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
