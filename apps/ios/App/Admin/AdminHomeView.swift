import SwiftUI
import AdminDomain

/// Signed-in home: the read-only catalog, with sign-out in the toolbar.
struct AdminHomeView: View {
    let session: AdminSessionStore
    @State private var browse: CatalogBrowseModel

    init(session: AdminSessionStore) {
        self.session = session
        _browse = State(initialValue: CatalogBrowseModel(reader: FirebaseBootstrap.catalogReader()))
    }

    var body: some View {
        NavigationStack {
            CatalogBrowseView(model: browse)
                .navigationTitle("ניהול")
                .toolbar {
                    ToolbarItem(placement: .topBarTrailing) {
                        Button("התנתקות", role: .destructive) {
                            session.signOut()
                        }
                    }
                }
        }
    }
}
