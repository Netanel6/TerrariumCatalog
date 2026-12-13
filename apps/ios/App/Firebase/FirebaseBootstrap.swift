import Foundation
import FirebaseCore

enum FirebaseBootstrap {
    /// Configures Firebase once. Skips quietly when the plist is not bundled, so the app still launches.
    static func configureIfNeeded() {
        guard FirebaseApp.app() == nil,
              Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist") != nil else { return }
        FirebaseApp.configure()
    }
}
