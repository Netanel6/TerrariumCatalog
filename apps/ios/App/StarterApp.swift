import SwiftUI

@main
struct StarterApp: App {
    @State private var session: AdminSessionStore

    init() {
        FirebaseBootstrap.configureIfNeeded()
        AdminFont.configureNavigationBar()
        _session = State(initialValue: AdminSessionStore())
    }

    var body: some Scene {
        WindowGroup {
            AdminRootView(session: session)
                // The design is light only (design/HANDOFF.md).
                .preferredColorScheme(.light)
                // Hebrew UI. The app has no Hebrew localization yet, so SwiftUI is told the direction.
                .environment(\.layoutDirection, .rightToLeft)
        }
    }
}
