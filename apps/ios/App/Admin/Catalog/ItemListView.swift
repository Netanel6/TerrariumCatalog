import SwiftUI
import AdminDomain

/// Plants list and misc list: same screen, misc has no category chips.
/// Swipe actions: availability and delete (with undo). Drag-to-reorder is not built: items sort by name
/// (owner's decision, HANDOFF gap 3).
struct ItemListView: View {
    let kind: CatalogItemKind
    let snapshot: CatalogSnapshot
    let services: CatalogServices
    let reload: () async -> Void

    @State private var query = ""
    @State private var categoryFilter: String?
    @State private var path: [EditorRoute] = []
    @State private var queue: DeletionQueue
    @State private var notice: String?

    init(kind: CatalogItemKind, snapshot: CatalogSnapshot, services: CatalogServices, reload: @escaping () async -> Void) {
        self.kind = kind
        self.snapshot = snapshot
        self.services = services
        self.reload = reload
        _queue = State(initialValue: DeletionQueue(
            perform: { entry in
                guard let deleter = services.itemDeleter else { throw ItemListError.savingOff }
                try await deleter.delete(id: entry.id, kind: entry.kind, slug: entry.slug)
                // After the document is gone. A file that cannot be deleted is only a leftover.
                if let imageDeleter = services.imageDeleter, !entry.imagePaths.isEmpty {
                    _ = await ImageCleanup.delete(entry.imagePaths, using: imageDeleter)
                }
            },
            onCommitted: { await reload() }
        ))
    }

    private var items: [PlantRecord] { kind == .plant ? snapshot.plants : snapshot.misc }
    private var title: String { kind == .plant ? "צמחים" : "שונות" }
    private var categoryNames: [String: String] {
        Dictionary(snapshot.categories.map { ($0.id, $0.name) }, uniquingKeysWith: { first, _ in first })
    }

    var body: some View {
        NavigationStack(path: $path) {
            let visible = CatalogListing.visible(items, categoryId: categoryFilter, query: query)
                .filter { !queue.hiddenIds.contains($0.id) }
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
            .environmentBadge()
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
            .toast(toastView)
            .task(id: notice) {
                guard notice != nil else { return }
                try? await Task.sleep(for: .seconds(3))
                notice = nil
            }
        }
    }

    /// The undo toast of a pending delete wins; otherwise a short notice or the last delete error.
    private var toastView: ToastBar? {
        if let entry = queue.toast {
            return ToastBar(text: "\"\(entry.name)\" נמחק", actionTitle: "ביטול") { queue.undo() }
        }
        if let message = notice ?? queue.errorMessage.map({ AdminNotice.withDetail($0, queue.errorDetail) }) {
            return ToastBar(text: message)
        }
        return nil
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
                    .swipeActions(edge: .trailing, allowsFullSwipe: false) {
                        Button(role: .destructive) {
                            requestDelete(item)
                        } label: {
                            Label("מחיקה", systemImage: "trash")
                        }
                        .tint(AdminColor.destructive)
                        Button {
                            toggleAvailability(item)
                        } label: {
                            Label(item.available ? "לא זמין" : "זמין", systemImage: item.available ? "nosign" : "checkmark.circle")
                        }
                        .tint(AdminColor.unavailableText)
                    }
            } else {
                content
            }
        }
        .listRowBackground(AdminColor.card)
        .listRowSeparatorTint(AdminColor.separator)
        .listRowInsets(EdgeInsets(top: 0, leading: 14, bottom: 0, trailing: 14))
    }

    // MARK: Actions

    private func requestDelete(_ item: PlantRecord) {
        guard services.itemDeleter != nil else {
            notice = AdminNotice.deletingOff
            return
        }
        let files = ImageCleanup.removable(
            old: item.images.map(\.storagePath), kept: [],
            protected: snapshot.imagePathsInUse(excludingItemId: item.id)
        )
        queue.request(DeletionQueue.Entry(id: item.id, name: item.name, kind: kind, slug: item.slug, imagePaths: files))
    }

    /// Rewrites the item with the opposite availability, through the same writer as the editor.
    private func toggleAvailability(_ item: PlantRecord) {
        guard let writer = services.writer else {
            notice = AdminNotice.savingOff
            return
        }
        var draft = item.draft
        draft.available.toggle()
        let write = PlantWrite(id: item.id, kind: kind, slug: item.slug, previousSlug: item.slug, draft: draft)
        let message = draft.available ? "סומן כזמין · האתר עודכן" : "סומן כלא זמין · האתר עודכן"
        Task {
            do {
                try await writer.write(write)
                notice = message
                await reload()
            } catch {
                notice = AdminNotice.withDetail("השינוי לא נשמר. נסה שוב כשיש חיבור.", ErrorDetail.text(error))
            }
        }
    }
}

private enum ItemListError: Error {
    case savingOff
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
