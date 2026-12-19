import SwiftUI
import AdminDomain

/// Signed-in home: the four admin tabs. Sign-out sits at the bottom of the site tab.
struct AdminHomeView: View {
    let session: AdminSessionStore
    @State private var browse: CatalogBrowseModel
    private let services: CatalogServices

    init(session: AdminSessionStore) {
        self.session = session
        _browse = State(initialValue: CatalogBrowseModel(reader: FirebaseBootstrap.catalogReader()))
        services = FirebaseBootstrap.catalogServices(canEdit: true)
    }

    var body: some View {
        CatalogBrowseView(model: browse, services: services) {
            session.signOut()
        }
    }
}
