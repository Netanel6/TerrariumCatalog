import SwiftUI
import AdminDomain
import DesignSystem

/// Read-only view of the live catalog: plants by category, misc items, categories and site settings.
struct CatalogBrowseView: View {
    @State private var model: CatalogBrowseModel

    init(model: CatalogBrowseModel) {
        _model = State(initialValue: model)
    }

    var body: some View {
        Group {
            switch model.content {
            case .loading:
                ProgressView("טוען את הקטלוג…")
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
                if snapshot.isEmpty {
                    ContentUnavailableView(
                        "אין עדיין פריטים",
                        systemImage: "tray",
                        description: Text("לא נמצאו צמחים, פריטי שונות או קטגוריות.")
                    )
                } else {
                    loadedTabs(snapshot)
                }
            }
        }
        .task { await model.load() }
    }

    private func loadedTabs(_ snapshot: CatalogSnapshot) -> some View {
        TabView {
            PlantsListView(snapshot: snapshot)
                .tabItem { Label("צמחים", systemImage: "leaf") }
            MiscListView(items: snapshot.misc)
                .tabItem { Label("שונות", systemImage: "shippingbox") }
            CategoriesListView(categories: snapshot.categories)
                .tabItem { Label("קטגוריות", systemImage: "list.bullet") }
            SiteSettingsView(settings: snapshot.settings)
                .tabItem { Label("הגדרות אתר", systemImage: "gearshape") }
        }
    }
}

private struct PlantsListView: View {
    let snapshot: CatalogSnapshot

    var body: some View {
        let groups = PlantGrouping.groups(plants: snapshot.plants, categories: snapshot.categories)
        NavigationStack {
            List {
                if groups.isEmpty {
                    ContentUnavailableView("אין צמחים", systemImage: "leaf")
                }
                ForEach(groups) { group in
                    Section(group.category?.name ?? "ללא קטגוריה") {
                        ForEach(group.plants, id: \.id) { plant in
                            PlantRow(plant: plant)
                        }
                    }
                }
            }
            .navigationTitle("צמחים")
        }
    }
}

private struct MiscListView: View {
    let items: [PlantRecord]

    var body: some View {
        NavigationStack {
            List {
                if items.isEmpty {
                    ContentUnavailableView("אין פריטי שונות", systemImage: "shippingbox")
                }
                ForEach(items, id: \.id) { item in
                    PlantRow(plant: item)
                }
            }
            .navigationTitle("שונות")
        }
    }
}

private struct CategoriesListView: View {
    let categories: [PlantCategory]

    var body: some View {
        NavigationStack {
            List {
                if categories.isEmpty {
                    ContentUnavailableView("אין קטגוריות", systemImage: "list.bullet")
                }
                ForEach(categories.sorted { $0.order < $1.order }) { category in
                    HStack {
                        Text(category.name)
                        Spacer()
                        Text("סדר \(category.order)").foregroundStyle(.secondary)
                    }
                }
            }
            .navigationTitle("קטגוריות")
        }
    }
}

private struct SiteSettingsView: View {
    let settings: SiteSettingsRecord

    var body: some View {
        NavigationStack {
            Form {
                field("כותרת הקטלוג", settings.catalogTitle)
                field("מבוא לקטלוג", settings.catalogIntro)
                field("ברכה בהזמנה", settings.orderGreeting)
                field("מספר וואטסאפ", settings.whatsappPhoneNumber)
                field("ברכת וואטסאפ", settings.whatsappGreeting)
                Section(settings.pickupTitle.isEmpty ? "איסוף" : settings.pickupTitle) {
                    field("כותרת אפשרויות", settings.pickupOptionsTitle)
                    ForEach(Array(settings.pickupOptions.enumerated()), id: \.offset) { _, item in
                        itemRow(item)
                    }
                    field("כפתור התקשרות", settings.pickupCallButton)
                }
                Section(settings.goodToKnowTitle.isEmpty ? "חשוב לדעת" : settings.goodToKnowTitle) {
                    ForEach(Array(settings.goodToKnow.enumerated()), id: \.offset) { _, item in
                        itemRow(item)
                    }
                }
            }
            .navigationTitle("הגדרות אתר")
        }
    }

    @ViewBuilder
    private func field(_ label: String, _ value: String) -> some View {
        if !value.isEmpty {
            LabeledContent(label, value: value)
        }
    }

    private func itemRow(_ item: PickupItem) -> some View {
        VStack(alignment: .leading, spacing: Spacing.small) {
            Text(item.title).font(.headline)
            if !item.subtitle.isEmpty {
                Text(item.subtitle).font(.subheadline).foregroundStyle(.secondary)
            }
        }
    }
}

private struct PlantRow: View {
    let plant: PlantRecord

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.small) {
            Text(plant.name).font(.headline)
            HStack {
                Text(priceText).monospacedDigit()
                Spacer()
                Text(plant.available ? "זמין" : "לא זמין")
                    .foregroundStyle(plant.available ? .green : .secondary)
                Text(plant.showOnWebsite ? "מוצג באתר" : "מוסתר מהאתר")
                    .foregroundStyle(.secondary)
            }
            .font(.subheadline)
        }
        .padding(.vertical, 2)
    }

    private var priceText: String {
        if let salePrice = plant.salePrice, salePrice < plant.price {
            return "₪\(salePrice) (במקום ₪\(plant.price))"
        }
        return "₪\(plant.price)"
    }
}
