import SwiftUI
import CatalogFeature
import SettingsFeature

@main
struct StarterApp: App {
    init() {
        FirebaseBootstrap.configureIfNeeded()
    }

    var body: some Scene {
        WindowGroup { RootView(repository: DemoCatalogRepository()) }
    }
}

struct RootView: View {
    let repository: any CatalogRepository
    @State private var settings = SettingsStore(repository: UserDefaultsAppearanceRepository())
    var body: some View {
        TabView {
            CatalogView(repository: repository)
                .tabItem { Label("Catalog", systemImage: "square.grid.2x2") }
            NavigationStack {
                Form {
                    Picker("Appearance", selection: appearanceBinding) {
                        Text("System").tag(AppearanceMode.system)
                        Text("Light").tag(AppearanceMode.light)
                        Text("Dark").tag(AppearanceMode.dark)
                    }
                    Text("Demo mode — no account or backend required.")
                }.navigationTitle("Settings")
            }.tabItem { Label("Settings", systemImage: "gearshape") }
        }.preferredColorScheme(settings.appearance.colorScheme)
    }

    private var appearanceBinding: Binding<AppearanceMode> {
        Binding(
            get: { settings.appearance },
            set: { settings.setAppearance($0) }
        )
    }
}

private extension AppearanceMode {
    var colorScheme: ColorScheme? {
        switch self {
        case .system: return nil
        case .light: return ColorScheme.light
        case .dark: return ColorScheme.dark
        }
    }
}
