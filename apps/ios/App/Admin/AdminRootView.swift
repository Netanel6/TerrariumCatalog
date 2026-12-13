import SwiftUI

struct AdminRootView: View {
    let session: AdminSessionStore

    var body: some View {
        switch session.status {
        case .signedIn:
            AdminHomeView(session: session)
        case .unconfigured, .signedOut, .signingIn:
            AdminSignInView(session: session)
        }
    }
}
