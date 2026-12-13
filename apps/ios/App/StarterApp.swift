import SwiftUI

@main
struct StarterApp: App {
    @State private var session: AdminSessionStore

    init() {
        FirebaseBootstrap.configureIfNeeded()
        _session = State(initialValue: AdminSessionStore())
    }

    var body: some Scene {
        WindowGroup { AdminRootView(session: session) }
    }
}
