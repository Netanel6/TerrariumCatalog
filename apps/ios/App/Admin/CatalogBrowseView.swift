import SwiftUI
import AdminDomain
import DesignSystem

/// The four tabs of the admin app: plants, misc, categories and the site.
/// Loads the catalog through `CatalogBrowseModel`; the tabs only read the snapshot.
struct CatalogBrowseView: View {
    @State private var model: CatalogBrowseModel
    let services: CatalogServices
    /// Shown at the bottom of the site tab when set (signed-in admin).
    var onSignOut: (() -> Void)?

    init(model: CatalogBrowseModel, services: CatalogServices, onSignOut: (() -> Void)? = nil) {
        _model = State(initialValue: model)
        self.services = services
        self.onSignOut = onSignOut
    }

    var body: some View {
        Group {
            switch model.content {
            case .loading:
                ProgressView("טוען את הקטלוג…")
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
            case .unavailable:
                ContentUnavailableView(
                    "Firebase לא מוגדר במכשיר",
                    systemImage: "exclamationmark.triangle",
                    description: Text("חסר קובץ GoogleService-Info.plist באפליקציה.")
                )
            case .failed:
                RetryableErrorView(
                    title: "לא הצלחנו לטעון את הקטלוג",
                    message: "בדקו את החיבור לאינטרנט ונסו שוב.",
                    systemImage: "wifi.exclamationmark",
                    retryTitle: "נסו שוב"
                ) { Task { await model.load() } }
            case .loaded(let snapshot):
                tabs(snapshot)
            }
        }
        .background(AdminColor.paper)
        .task { await model.load() }
    }

    private func tabs(_ snapshot: CatalogSnapshot) -> some View {
        TabView {
            Tab("צמחים", systemImage: "leaf") {
                ItemListView(kind: .plant, snapshot: snapshot, services: services, reload: reload)
            }
            Tab("שונות", systemImage: "shippingbox") {
                ItemListView(kind: .misc, snapshot: snapshot, services: services, reload: reload)
            }
            Tab("קטגוריות", systemImage: "list.bullet") {
                CategoriesTabView(snapshot: snapshot, services: services, reload: reload)
            }
            Tab("האתר", systemImage: "macwindow") {
                SiteTabView(
                    settings: snapshot.settings, protectedImagePaths: snapshot.itemImagePaths,
                    services: services, reload: reload, onSignOut: onSignOut
                )
            }
        }
        .tint(AdminColor.primary)
    }

    private func reload() async {
        await model.load()
    }
}
