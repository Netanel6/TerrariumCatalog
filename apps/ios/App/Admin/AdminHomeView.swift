import SwiftUI

/// Placeholder after sign-in. No catalog data is loaded or changed yet.
struct AdminHomeView: View {
    let session: AdminSessionStore

    var body: some View {
        NavigationStack {
            VStack(spacing: 16) {
                Text("מחובר כמנהל")
                    .font(.title2.bold())
                if case .signedIn(let email) = session.status, let email {
                    Text(email)
                        .foregroundStyle(.secondary)
                }
                Button("התנתקות", role: .destructive) {
                    session.signOut()
                }
                .buttonStyle(.borderedProminent)
                if let message = session.errorMessage {
                    Text(message).foregroundStyle(.red)
                }
            }
            .padding()
            .navigationTitle("ניהול")
        }
    }
}
