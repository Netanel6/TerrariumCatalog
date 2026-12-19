import SwiftUI
import AdminDomain

/// Plants list and misc list: same screen, misc has no category chips.
/// Swipe actions and drag-to-reorder are not here yet: they need writers that do not exist
/// (design/HANDOFF.md, gaps 3 to 5).
struct ItemListView: View {
    let kind: CatalogItemKind
    let snapshot: CatalogSnapshot
    let services: CatalogServices
    let reload: () async -> Void

    @State private var query = ""
    @State private var categoryFilter: String?
    @State private var path: [EditorRoute] = []

    private var items: [PlantRecord] { kind == .plant ? snapshot.plants : snapshot.misc }
    private var title: String { kind == .plant ? "צמחים" : "שונות" }
    private var categoryNames: [String: String] {
        Dictionary(snapshot.categories.map { ($0.id, $0.name) }, uniquingKeysWith: { first, _ in first })
    }

    var body: some View {
        NavigationStack(path: $path) {
            let visible = CatalogListing.visible(items, categoryId: categoryFilter, query: query)
            List {
                Section {
                    ForEach(visible, id: \.id) { item in
                        row(item)
                    }
                    if visible.isEmpty {
                        Text(items.isEmpty ? emptyText : "לא נמצאו פריטים. נסו חיפוש אחר.")
                            .font(AdminFont.regular(15))
                            .foregroundStyle(AdminColor.moss)
                            .multilineTextAlignment(.center)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 40)
                            .listRowBackground(AdminColor.card)
                    }
                } header: {
                    header
                }
            }
            .listStyle(.insetGrouped)
            .scrollContentBackground(.hidden)
            .background(AdminColor.paper)
            .navigationTitle(title)
            .searchable(text: $query, prompt: "חיפוש לפי שם")
            .toolbar {
                if services.canEdit {
                    ToolbarItem(placement: .topBarTrailing) {
                        Button {
                            path.append(.new(kind))
                        } label: {
                            Image(systemName: "plus")
                        }
                        .accessibilityLabel(kind == .plant ? "הוספת צמח" : "הוספת פריט")
                    }
                }
            }
            .navigationDestination(for: EditorRoute.self) { route in
                ItemEditorScreen(route: route, snapshot: snapshot, services: services, onSaved: reload)
            }
            .onChange(of: snapshot.categories) {
                // A category that lost its last plant disappears from the chips; fall back to "all".
                if let id = categoryFilter, !CatalogListing.chips(plants: snapshot.plants, categories: snapshot.categories).contains(where: { $0.categoryId == id }) {
                    categoryFilter = nil
                }
            }
        }
    }

    private var emptyText: String {
        kind == .plant ? "אין עדיין צמחים בקטלוג." : "אין עדיין פריטי שונות."
    }

    @ViewBuilder
    private var header: some View {
        VStack(alignment: .leading, spacing: 12) {
            if kind == .plant {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(CatalogListing.chips(plants: snapshot.plants, categories: snapshot.categories)) { chip in
                            ChipButton(title: chip.label, isOn: chip.categoryId == categoryFilter) {
                                categoryFilter = chip.categoryId
                            }
                        }
                    }
                    .padding(.horizontal, 2)
                }
            }
            Text(CatalogListing.summary(items))
                .font(AdminFont.regular(13, relativeTo: .footnote))
                .foregroundStyle(AdminColor.moss)
        }
        .textCase(nil)
        .padding(.bottom, 4)
        .listRowInsets(EdgeInsets())
    }

    @ViewBuilder
    private func row(_ item: PlantRecord) -> some View {
        let content = ItemRow(
            item: item,
            summary: ItemRowSummary(record: item, kind: kind, categoryNames: categoryNames),
            imageURL: item.images.first.flatMap { services.imageURL($0.storagePath) }
        )
        Group {
            if services.canEdit {
                NavigationLink(value: EditorRoute.existing(kind, id: item.id)) { content }
            } else {
                content
            }
        }
        .listRowBackground(AdminColor.card)
        .listRowSeparatorTint(AdminColor.separator)
        .listRowInsets(EdgeInsets(top: 0, leading: 14, bottom: 0, trailing: 14))
    }
}

/// One row: 64 pt photo, name, price with status tag, meta line.
private struct ItemRow: View {
    let item: PlantRecord
    let summary: ItemRowSummary
    let imageURL: URL?

    var body: some View {
        HStack(spacing: 14) {
            ItemThumbnail(url: imageURL, size: 64, cornerRadius: 16, dimmed: !item.available)
            VStack(alignment: .leading, spacing: 4) {
                Text(item.name.isEmpty ? "ללא שם" : item.name)
                    .font(AdminFont.bold(17, relativeTo: .headline))
                    .foregroundStyle(item.available ? AdminColor.ink : AdminColor.unavailableText)
                    .lineLimit(1)
                HStack(spacing: 8) {
                    Text(summary.shownPrice.map { "₪\($0)" } ?? "—")
                        .font(AdminFont.bold(15, relativeTo: .subheadline))
                        .foregroundStyle(priceColor)
                        .monospacedDigit()
                    if let old = summary.previousPrice {
                        Text("₪\(old)")
                            .font(AdminFont.regular(13, relativeTo: .footnote))
                            .strikethrough()
                            .foregroundStyle(AdminColor.moss)
                            .accessibilityLabel("במקום ₪\(old)")
                    }
                    StatusTag(text: summary.status.label, style: tagStyle)
                }
                Text(summary.meta)
                    .font(AdminFont.regular(13, relativeTo: .footnote))
                    .foregroundStyle(summary.hasMissing ? AdminColor.warningText : AdminColor.moss)
                    .lineLimit(1)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .frame(minHeight: 88)
        .accessibilityElement(children: .combine)
    }

    private var priceColor: Color {
        switch summary.status {
        case .unavailable: AdminColor.unavailableText
        case .onSale: AdminColor.sale
        case .available: AdminColor.ink
        }
    }

    private var tagStyle: StatusTag.Style {
        switch summary.status {
        case .available: .positive
        case .unavailable: .unavailable
        case .onSale: .sale
        }
    }
}

/// Square photo from Storage, with the prototype's placeholder when there is none.
struct ItemThumbnail: View {
    let url: URL?
    let size: CGFloat
    let cornerRadius: CGFloat
    var dimmed = false

    var body: some View {
        ZStack {
            AdminColor.warningBackground
            if let url {
                AsyncImage(url: url) { phase in
                    if let image = phase.image {
                        image.resizable().scaledToFill()
                    } else {
                        AdminColor.track
                    }
                }
            } else {
                Image(systemName: "photo.badge.plus")
                    .font(.system(size: size * 0.36))
                    .foregroundStyle(AdminColor.sale)
            }
            if dimmed {
                AdminColor.unavailableBackground.opacity(0.6)
            }
        }
        .frame(width: size, height: size)
        .clipShape(RoundedRectangle(cornerRadius: cornerRadius, style: .continuous))
        .accessibilityHidden(true)
    }
}
