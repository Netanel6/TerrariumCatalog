import SwiftUI
import AdminDomain

/// Categories in their site order. Tap a row to rename or delete it, "+" adds one, and "סידור" turns on
/// drag handles (SwiftUI's list reorder needs edit mode; the design's long press is not available here).
struct CategoriesTabView: View {
    let snapshot: CatalogSnapshot
    let services: CatalogServices
    let reload: () async -> Void

    @State private var editing: CategoryEdit?
    @State private var localOrder: [String]?
    @State private var editMode: EditMode = .inactive
    @State private var notice: String?

    private var sorted: [PlantCategory] {
        let byOrder = snapshot.categories.sorted { $0.order < $1.order }
        guard let localOrder else { return byOrder }
        let lookup = Dictionary(byOrder.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        return localOrder.compactMap { lookup[$0] }
    }

    var body: some View {
        let counts = CatalogListing.plantCounts(snapshot.plants)
        NavigationStack {
            List {
                Section {
                    ForEach(Array(sorted.enumerated()), id: \.element.id) { index, category in
                        Button {
                            editing = CategoryEdit(category: category, plantCount: counts[category.id] ?? 0)
                        } label: {
                            CategoryRow(position: index + 1, name: category.name, plantCount: counts[category.id] ?? 0)
                        }
                        .buttonStyle(.plain)
                        .listRowBackground(AdminColor.card)
                        .listRowSeparatorTint(AdminColor.separator)
                    }
                    .onMove(perform: move)
                    if sorted.isEmpty {
                        Text("אין עדיין קטגוריות.")
                            .font(AdminFont.regular(15))
                            .foregroundStyle(AdminColor.moss)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 40)
                            .listRowBackground(AdminColor.card)
                    }
                } header: {
                    Text("הסדר הוא סדר הסינון בראש הקטלוג. קטגוריה בלי צמחים מוסתרת באתר, אבל אפשר לערוך או למחוק אותה.")
                        .font(AdminFont.regular(13, relativeTo: .footnote))
                        .foregroundStyle(AdminColor.moss)
                        .textCase(nil)
                }
            }
            .listStyle(.insetGrouped)
            .scrollContentBackground(.hidden)
            .background(AdminColor.paper)
            .navigationTitle("קטגוריות")
            .environmentBadge()
            .environment(\.editMode, $editMode)
            .toolbar {
                if services.canEdit {
                    ToolbarItem(placement: .topBarLeading) {
                        Button(editMode.isEditing ? "סיום" : "סידור") {
                            withAnimation { editMode = editMode.isEditing ? .inactive : .active }
                        }
                        .disabled(sorted.count < 2)
                    }
                    ToolbarItem(placement: .topBarTrailing) {
                        Button {
                            editing = CategoryEdit(newAt: CategoryEditing.nextOrder(snapshot.categories), id: services.newCategoryID())
                        } label: {
                            Image(systemName: "plus")
                        }
                        .accessibilityLabel("הוספת קטגוריה")
                    }
                }
            }
            .sheet(item: $editing) { edit in
                CategorySheet(edit: edit, services: services) { message in
                    notice = message
                    await reload()
                }
            }
            .toast(notice.map { ToastBar(text: $0) })
            .task(id: notice) {
                guard notice != nil else { return }
                try? await Task.sleep(for: .seconds(3))
                notice = nil
            }
        }
    }

    private func move(from source: IndexSet, to destination: Int) {
        guard let writer = services.categoryWriter else {
            notice = AdminNotice.savingOff
            return
        }
        let ids = CategoryEditing.moving(sorted.map(\.id), fromOffsets: source, toOffset: destination)
        localOrder = ids
        Task {
            do {
                try await writer.reorder(ids)
                notice = "סדר הקטגוריות עודכן"
                await reload()
            } catch {
                notice = AdminNotice.withDetail("הסדר לא נשמר. נסה שוב כשיש חיבור.", ErrorDetail.text(error))
            }
            localOrder = nil
        }
    }
}

/// What the category sheet edits: a new category or an existing one.
struct CategoryEdit: Identifiable {
    let id: String
    let originalName: String
    let order: Int
    let plantCount: Int
    let isNew: Bool

    init(category: PlantCategory, plantCount: Int) {
        id = category.id
        originalName = category.name
        order = category.order
        self.plantCount = plantCount
        isNew = false
    }

    init(newAt order: Int, id: String) {
        self.id = id
        originalName = ""
        self.order = order
        plantCount = 0
        isNew = true
    }
}

private struct CategoryRow: View {
    let position: Int
    let name: String
    let plantCount: Int

    var body: some View {
        HStack(spacing: 12) {
            Text("\(position)")
                .font(AdminFont.bold(13, relativeTo: .footnote))
                .foregroundStyle(AdminColor.primary)
                .frame(width: 28, height: 28)
                .background(AdminColor.sage, in: Circle())
                .accessibilityLabel("מקום \(position)")
            VStack(alignment: .leading, spacing: 2) {
                Text(name)
                    .font(AdminFont.bold(17, relativeTo: .headline))
                    .foregroundStyle(AdminColor.ink)
                    .lineLimit(1)
                Text(plantCount > 0 ? "\(plantCount) צמחים" : "אין צמחים · מוסתרת באתר")
                    .font(AdminFont.regular(13, relativeTo: .footnote))
                    .foregroundStyle(plantCount > 0 ? AdminColor.moss : AdminColor.warningText)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .frame(minHeight: 64)
        .contentShape(Rectangle())
        .accessibilityElement(children: .combine)
    }
}

/// Rename or delete a category, or add a new one. Leaving with an edited name asks first.
private struct CategorySheet: View {
    /// Off for now (owner's decision): deleting a category does not yet handle plants that only have the
    /// legacy `categoryId`. The writer and the confirmation stay in place for when it is turned on.
    private static let deletionEnabled = false

    let edit: CategoryEdit
    let services: CatalogServices
    /// Called after a successful write with the message to show, then reloads the catalog.
    let onDone: (String) async -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var name: String
    @State private var confirmingDelete = false
    @State private var showLeave = false
    @State private var isWorking = false
    @State private var errorText: String?

    init(edit: CategoryEdit, services: CatalogServices, onDone: @escaping (String) async -> Void) {
        self.edit = edit
        self.services = services
        self.onDone = onDone
        _name = State(initialValue: edit.originalName)
    }

    private var cleanName: String { CategoryEditing.cleanName(name) }
    private var hasChanges: Bool { cleanName != edit.originalName }
    private var canSave: Bool { !cleanName.isEmpty && (edit.isNew || hasChanges) && !isWorking }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                Text(edit.isNew ? "קטגוריה חדשה" : "עריכת קטגוריה")
                    .font(AdminFont.bold(22, relativeTo: .title2))
                Spacer()
                Button("ביטול") { hasChanges ? (showLeave = true) : dismiss() }
                    .font(AdminFont.regular(17))
                    .foregroundStyle(AdminColor.primary)
                    .frame(minHeight: 44)
            }
            VStack(alignment: .leading, spacing: 4) {
                Text("שם הקטגוריה")
                    .font(AdminFont.regular(13, relativeTo: .footnote))
                    .foregroundStyle(AdminColor.moss)
                TextField("למשל: סחלבים", text: $name)
                    .font(AdminFont.bold(20, relativeTo: .title3))
                    .foregroundStyle(AdminColor.ink)
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 12)
            .adminCard()
            .padding(.top, 10)

            Text(infoText)
                .font(AdminFont.regular(13, relativeTo: .footnote))
                .foregroundStyle(infoIsWarning ? AdminColor.warningText : AdminColor.moss)
                .padding(.top, 10)
                .padding(.horizontal, 4)

            if let errorText {
                Text(errorText)
                    .font(AdminFont.bold(13, relativeTo: .footnote))
                    .foregroundStyle(AdminColor.destructive)
                    .padding(.top, 6)
                    .padding(.horizontal, 4)
            }

            if confirmingDelete {
                deleteConfirmation.padding(.top, 14)
            } else {
                Button {
                    Task { await save() }
                } label: {
                    Text("שמירה")
                        .font(AdminFont.bold(18))
                        .foregroundStyle(canSave && writerAvailable ? AdminColor.paper : AdminColor.unavailableText)
                        .frame(maxWidth: .infinity, minHeight: 54)
                        .background(canSave && writerAvailable ? AdminColor.primary : AdminColor.sage, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
                .buttonStyle(.plain)
                .disabled(!canSave || !writerAvailable)
                .padding(.top, 16)
                if !edit.isNew {
                    Button("מחיקת הקטגוריה") { confirmingDelete = true }
                        .font(AdminFont.regular(16))
                        .foregroundStyle(Self.deletionEnabled ? AdminColor.destructive : AdminColor.unavailableText.opacity(0.6))
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .padding(.top, 8)
                        .disabled(!Self.deletionEnabled)
                    if !Self.deletionEnabled {
                        Text("מחיקת קטגוריה כבויה בינתיים.")
                            .font(AdminFont.regular(12, relativeTo: .caption))
                            .foregroundStyle(AdminColor.unavailableText)
                            .frame(maxWidth: .infinity)
                    }
                }
            }
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 20)
        .padding(.top, 12)
        .padding(.bottom, 24)
        .presentationDetents([.medium])
        .presentationBackground(AdminColor.paper)
        .interactiveDismissDisabled(hasChanges)
        .leaveDialog(isPresented: $showLeave) { dismiss() }
        .environment(\.font, AdminFont.regular(16))
    }

    private var writerAvailable: Bool { services.categoryWriter != nil }

    private var infoText: String {
        if !writerAvailable { return AdminNotice.savingOff }
        return CategoryEditing.info(plantCount: edit.plantCount, isNew: edit.isNew)
    }

    private var infoIsWarning: Bool { !writerAvailable || (edit.plantCount == 0) }

    private var deleteConfirmation: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(CategoryEditing.deleteWarning(plantCount: edit.plantCount))
                .font(AdminFont.bold(15))
                .foregroundStyle(Color(red: 0x7A / 255, green: 0x35 / 255, blue: 0x19 / 255))
            HStack(spacing: 10) {
                Button {
                    Task { await delete() }
                } label: {
                    Text("מחיקה")
                        .font(AdminFont.bold(17))
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity, minHeight: 48)
                        .background(AdminColor.destructive, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
                .disabled(isWorking || !writerAvailable)
                Button {
                    confirmingDelete = false
                } label: {
                    Text("ביטול")
                        .font(AdminFont.regular(17))
                        .foregroundStyle(AdminColor.ink)
                        .frame(maxWidth: .infinity, minHeight: 48)
                        .background(AdminColor.card, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
            }
            .buttonStyle(.plain)
        }
        .padding(14)
        .background(AdminColor.warningBackground, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }

    private func save() async {
        guard let writer = services.categoryWriter, canSave else { return }
        isWorking = true
        errorText = nil
        defer { isWorking = false }
        do {
            try await writer.save(PlantCategory(id: edit.id, name: cleanName, order: edit.order))
            dismiss()
            await onDone(edit.isNew ? "נוספה קטגוריה" : "הקטגוריה עודכנה · האתר עודכן")
        } catch {
            errorText = AdminNotice.withDetail("השמירה לא הצליחה. נסה שוב כשיש חיבור.", ErrorDetail.text(error))
        }
    }

    private func delete() async {
        guard let writer = services.categoryWriter else { return }
        isWorking = true
        errorText = nil
        defer { isWorking = false }
        do {
            try await writer.delete(categoryId: edit.id)
            dismiss()
            await onDone("הקטגוריה \"\(edit.originalName)\" נמחקה")
        } catch {
            confirmingDelete = false
            errorText = AdminNotice.withDetail("המחיקה לא הצליחה. נסה שוב כשיש חיבור.", ErrorDetail.text(error))
        }
    }
}
