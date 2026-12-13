import SwiftUI
import CatalogFeature
import DesignSystem

struct CatalogView: View {
    @State private var store: CatalogStore
    init(repository: any CatalogRepository) {
        _store = State(initialValue: CatalogStore(repository: repository))
    }
    var body: some View {
        NavigationStack(path: pathBinding) {
            Group {
                switch store.state.content {
                case .loading: ProgressView("Loading")
                case .failed:
                    RetryableErrorView(
                        title: "Unable to load",
                        message: "Please try again.",
                        systemImage: "wifi.exclamationmark"
                    ) { Task { await store.send(.retryTapped) } }
                case .empty:
                    ContentUnavailableView("No items", systemImage: "tray")
                case .loaded(let items):
                    List(items) { item in
                        NavigationLink(value: item) {
                            VStack(alignment: .leading, spacing: Spacing.small) {
                                Text(item.title).font(.headline)
                                Text(item.summary).font(.subheadline).foregroundStyle(.secondary)
                            }.padding(.vertical, 4)
                        }
                    }.refreshable { await store.send(.retryTapped) }
                }
            }
            .navigationTitle("Catalog")
            .navigationDestination(for: CatalogItem.self) { item in
                ScrollView {
                    VStack(alignment: .leading, spacing: Spacing.medium) {
                        Image(systemName: "shippingbox").font(.largeTitle).accessibilityHidden(true)
                        Text(item.summary)
                    }.frame(maxWidth: .infinity, alignment: .leading).padding()
                }.navigationTitle(item.title)
            }
            .task { await store.send(.appeared) }
        }
    }

    /// SwiftUI writes the stack path on push and pop; the store keeps it as state.
    private var pathBinding: Binding<[CatalogItem]> {
        Binding(
            get: { store.state.path },
            set: { store.setPath($0) }
        )
    }
}

#Preview { CatalogView(repository: DemoCatalogRepository()) }
