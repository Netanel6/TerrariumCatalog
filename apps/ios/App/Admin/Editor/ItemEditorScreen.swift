import SwiftUI
import AdminDomain

/// Builds the editor model once for a route, from the loaded snapshot.
struct ItemEditorScreen: View {
    @State private var model: PlantEditorModel?
    let services: CatalogServices
    let categories: [PlantCategory]
    let onSaved: () async -> Void

    init(route: EditorRoute, snapshot: CatalogSnapshot, services: CatalogServices, onSaved: @escaping () async -> Void) {
        self.services = services
        self.categories = snapshot.categories.sorted { $0.order < $1.order }
        self.onSaved = onSaved
        _model = State(initialValue: Self.makeModel(route: route, snapshot: snapshot, services: services))
    }

    var body: some View {
        if let model {
            ItemEditorView(
                model: model,
                categories: categories,
                savingEnabled: services.writer != nil,
                deleter: services.itemDeleter,
                imageURL: services.imageURL,
                onSaved: onSaved
            )
        } else {
            // The item was deleted elsewhere between loading and tapping.
            ContentUnavailableView("הפריט לא נמצא", systemImage: "questionmark.folder")
                .toolbar(.hidden, for: .tabBar)
        }
    }

    @MainActor
    private static func makeModel(route: EditorRoute, snapshot: CatalogSnapshot, services: CatalogServices) -> PlantEditorModel? {
        let taken = Set((snapshot.plants + snapshot.misc).map(\.slug))
        let known = Set(snapshot.categories.map(\.id))
        let writer: any PlantWriting = services.writer ?? SavingDisabledWriter()
        switch route {
        case let .existing(kind, id):
            let items = kind == .plant ? snapshot.plants : snapshot.misc
            guard let record = items.first(where: { $0.id == id }) else { return nil }
            return PlantEditorModel(
                plantId: record.id, kind: kind, draft: record.draft, originalSlug: record.slug,
                takenSlugs: taken, knownCategoryIds: known, uploader: services.uploader,
                imageDeleter: services.imageDeleter,
                protectedImagePaths: snapshot.imagePathsInUse(excludingItemId: record.id), writer: writer
            )
        case let .new(kind):
            return PlantEditorModel(
                plantId: services.newItemID(kind), kind: kind,
                draft: PlantDraft(name: "", categoryIds: [], price: 0),
                originalSlug: nil, takenSlugs: taken, knownCategoryIds: known, uploader: services.uploader,
                imageDeleter: services.imageDeleter,
                protectedImagePaths: snapshot.imagePathsInUse(excludingItemId: nil), writer: writer
            )
        }
    }
}

/// Plant and misc edit page (one shared screen), pushed full screen without the tab bar.
/// Delete comes in step 4.
struct ItemEditorView: View {
    @Bindable var model: PlantEditorModel
    let categories: [PlantCategory]
    let savingEnabled: Bool
    /// Nil while saving is off.
    let deleter: (any ItemDeleting)?
    let imageURL: (String) -> URL?
    let onSaved: () async -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var showLeaveDialog = false
    @State private var showPhotos = false
    @State private var showDeleteDialog = false
    @State private var isDeleting = false
    @State private var deleteError: String?
    /// Decoded previews of photos picked in this session, by their future Storage path.
    @State private var localImages: [String: UIImage] = [:]
    /// Text of the two price fields. Kept as typed; the draft gets whole shekels on every change.
    @State private var priceInput: String
    @State private var saleInput: String

    init(
        model: PlantEditorModel,
        categories: [PlantCategory],
        savingEnabled: Bool,
        deleter: (any ItemDeleting)?,
        imageURL: @escaping (String) -> URL?,
        onSaved: @escaping () async -> Void
    ) {
        _model = Bindable(model)
        self.categories = categories
        self.savingEnabled = savingEnabled
        self.deleter = deleter
        self.imageURL = imageURL
        self.onSaved = onSaved
        _priceInput = State(initialValue: model.draft.price > 0 ? String(model.draft.price) : "")
        _saleInput = State(initialValue: model.draft.salePrice.map(String.init) ?? "")
    }

    private var isPlant: Bool { model.kind == .plant }

    var body: some View {
        ScrollView {
            VStack(spacing: 0) {
                hero
                content
                    .padding(.horizontal, 16)
                    .padding(.top, 22)
                    .padding(.bottom, 24)
                    .background(
                        AdminColor.paper,
                        in: UnevenRoundedRectangle(topLeadingRadius: 28, topTrailingRadius: 28, style: .continuous)
                    )
                    .offset(y: -28)
                    .padding(.bottom, -28)
            }
        }
        .scrollDismissesKeyboard(.interactively)
        .background(AdminColor.paper)
        .ignoresSafeArea(edges: .top)
        .safeAreaInset(edge: .bottom) { saveBar }
        .navigationBarBackButtonHidden(true)
        .toolbar(.hidden, for: .tabBar)
        .toolbarBackground(.hidden, for: .navigationBar)
        .environmentBadge()
        .toolbar {
            ToolbarItem(placement: .topBarLeading) {
                Button(action: close) {
                    Image(systemName: "xmark")
                }
                .accessibilityLabel(model.hasChanges ? "סגירה בלי לשמור" : "סגירה")
            }
        }
        .leaveDialog(isPresented: $showLeaveDialog) { dismiss() }
        .confirmationDialog("מחיקת פריט", isPresented: $showDeleteDialog, titleVisibility: .hidden) {
            Button("מחיקה", role: .destructive) { Task { await deleteItem() } }
            Button("ביטול", role: .cancel) {}
        } message: {
            Text("הפריט יוסר מהקטלוג ומהאתר.")
        }
        .sheet(isPresented: $showPhotos) {
            PhotosSheet(
                images: model.draft.images, showLabels: true, canAdd: model.canAddPhoto,
                hint: "הכוכב מסמן את התמונה הראשית: היא מוצגת בשורה, בכרטיס ובראש דף הצמח. התווית מופיעה על התמונה כשהיא מוצגת. עד \(PhotoList.maxPhotos) תמונות.",
                localImages: $localImages, imageURL: imageURL,
                setLabel: { model.setLabel($1, at: $0) },
                makePrimary: { model.makePrimaryPhoto(at: $0) },
                remove: { model.removePhoto(at: $0) },
                add: { model.addPhoto(jpegData: $0) },
                lastPath: { model.draft.images.last?.storagePath }
            )
            .presentationDetents([.medium, .large])
            .presentationBackground(AdminColor.paper)
        }
        .environment(\.font, AdminFont.regular(16))
        // An empty price is 0, which validation reports as "צריך מחיר". An empty sale means no sale.
        .onChange(of: priceInput) { model.draft.price = Self.wholeNumber(priceInput) ?? 0 }
        .onChange(of: saleInput) { model.draft.salePrice = Self.wholeNumber(saleInput) }
    }

    private func close() {
        if model.hasChanges {
            showLeaveDialog = true
        } else {
            dismiss()
        }
    }

    // MARK: Hero

    private var hero: some View {
        PhotoHero(
            images: model.draft.images, localImages: localImages, imageURL: imageURL,
            showLabels: true, onOpenPhotos: { showPhotos = true }
        )
    }

    // MARK: Fields

    private var content: some View {
        VStack(alignment: .leading, spacing: 0) {
            nameBlock
            availability
                .padding(.top, 16)
            websiteToggle
                .padding(.top, 12)
            prices
                .padding(.top, 12)
            if let issue = visibleIssue {
                Text(issue.message)
                    .font(AdminFont.bold(13, relativeTo: .footnote))
                    .foregroundStyle(AdminColor.destructive)
                    .padding(.top, 8)
                    .padding(.horizontal, 4)
                    .accessibilityAddTraits(.isStaticText)
            }
            if isPlant {
                Text("קטגוריות").adminSectionHeading().padding(.top, 20)
                FlowLayout(spacing: 8) {
                    ForEach(categories) { category in
                        let isOn = model.draft.categoryIds.contains(category.id)
                        ChipButton(title: isOn ? "\(category.name) ✓" : category.name, isOn: isOn) {
                            toggleCategory(category.id)
                        }
                    }
                }
                .padding(.top, 8)
            }
            Text("פרטים").adminSectionHeading().padding(.top, 20).padding(.bottom, 8)
            details
            HStack(alignment: .firstTextBaseline) {
                Text("תצוגה מקדימה באתר")
                Spacer()
                Text("מתעדכן תוך כדי הקלדה").font(AdminFont.regular(13, relativeTo: .footnote))
            }
            .adminSectionHeading()
            .padding(.top, 18)
            .padding(.bottom, 8)
            WebsitePreviewCard(draft: model.draft)
            if !model.isNew {
                Button(role: .destructive) {
                    if deleter == nil {
                        deleteError = AdminNotice.deletingOff
                    } else {
                        showDeleteDialog = true
                    }
                } label: {
                    Text("מחיקת הפריט")
                        .font(AdminFont.regular(16))
                        .foregroundStyle(AdminColor.destructive)
                        .padding(.horizontal, 18)
                        .frame(minHeight: 44)
                }
                .disabled(isDeleting)
                .frame(maxWidth: .infinity)
                .padding(.top, 18)
                if let deleteError {
                    Text(deleteError)
                        .font(AdminFont.bold(13, relativeTo: .footnote))
                        .foregroundStyle(AdminColor.destructive)
                        .frame(maxWidth: .infinity)
                }
            }
        }
    }

    private var nameBlock: some View {
        VStack(alignment: .leading, spacing: 4) {
            TextField(isPlant ? "שם הצמח" : "שם הפריט", text: $model.draft.name)
                .font(AdminFont.bold(28, relativeTo: .title))
                .foregroundStyle(AdminColor.ink)
                .accessibilityLabel("שם")
            if isPlant {
                Text(verbatim: "\(FirebaseBootstrap.environment?.siteHost ?? "")/catalog/\(model.slug)")
                    .font(AdminFont.regular(13, relativeTo: .footnote))
                    .foregroundStyle(AdminColor.moss)
                    .lineLimit(1)
                    .truncationMode(.middle)
            } else {
                Text("מוצג בקטלוג תחת \"שונות\", בלי דף משלו")
                    .font(AdminFont.regular(13, relativeTo: .footnote))
                    .foregroundStyle(AdminColor.moss)
            }
        }
        .padding(.horizontal, 4)
    }

    private var availability: some View {
        HStack(spacing: 0) {
            segment("זמין להזמנה", selected: model.draft.available, selectedColor: AdminColor.primary, selectedText: AdminColor.paper) {
                model.draft.available = true
            }
            segment("לא זמין", selected: !model.draft.available, selectedColor: AdminColor.unavailableText, selectedText: .white) {
                model.draft.available = false
            }
        }
        .padding(4)
        .background(AdminColor.track, in: Capsule())
        .accessibilityElement(children: .contain)
        .accessibilityLabel("זמינות")
    }

    private func segment(_ title: String, selected: Bool, selectedColor: Color, selectedText: Color, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title)
                .font(selected ? AdminFont.bold(15) : AdminFont.regular(15))
                .foregroundStyle(selected ? selectedText : AdminColor.ink)
                .frame(maxWidth: .infinity, minHeight: 44)
                .background(selected ? selectedColor : .clear, in: Capsule())
                .contentShape(Capsule())
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    /// showOnWebsite: not in the design; added next to availability by the owner's decision.
    private var websiteToggle: some View {
        Toggle(isOn: $model.draft.showOnWebsite) {
            VStack(alignment: .leading, spacing: 2) {
                Text("מוצג באתר").font(AdminFont.regular(16))
                if !model.draft.showOnWebsite {
                    Text("הפריט מוסתר מהקטלוג באתר.")
                        .font(AdminFont.regular(13, relativeTo: .footnote))
                        .foregroundStyle(AdminColor.warningText)
                }
            }
        }
        .tint(AdminColor.primary)
        .padding(.horizontal, 14)
        .frame(minHeight: 52)
        .adminCard()
    }

    private var prices: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text("מחיר (₪)")
                    .font(AdminFont.regular(13, relativeTo: .footnote))
                    .foregroundStyle(AdminColor.moss)
                TextField("0", text: $priceInput)
                    .keyboardType(.numberPad)
                    .font(AdminFont.bold(26, relativeTo: .title2))
                    .foregroundStyle(AdminColor.ink)
                    .accessibilityLabel("מחיר בשקלים")
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 12)
            .adminCard()

            VStack(alignment: .leading, spacing: 2) {
                HStack {
                    Text("מבצע (₪)")
                    Spacer()
                    if let discount = discountText {
                        Text(discount).font(AdminFont.bold(13, relativeTo: .footnote))
                    }
                }
                .font(AdminFont.regular(13, relativeTo: .footnote))
                .foregroundStyle(AdminColor.warningText)
                TextField("ללא", text: $saleInput)
                    .keyboardType(.numberPad)
                    .font(AdminFont.bold(26, relativeTo: .title2))
                    .foregroundStyle(AdminColor.sale)
                    .accessibilityLabel("מחיר מבצע בשקלים")
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 12)
            .adminCard()
            .overlay {
                if model.draft.salePrice != nil {
                    RoundedRectangle(cornerRadius: 18, style: .continuous).strokeBorder(AdminColor.sale, lineWidth: 1.5)
                }
            }
        }
    }

    private var details: some View {
        VStack(spacing: 0) {
            VStack(alignment: .leading, spacing: 4) {
                Text("תיאור")
                    .font(AdminFont.regular(13, relativeTo: .footnote))
                    .foregroundStyle(AdminColor.moss)
                TextField("כמה מילים על הפריט", text: $model.draft.description, axis: .vertical)
                    .lineLimit(3...)
                    .font(AdminFont.regular(16))
                    .accessibilityLabel("תיאור")
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 12)
            Divider().overlay(AdminColor.cardBorder)
            detailRow("גודל", text: $model.draft.size, prompt: "למשל: עציץ 5 ס״מ", leftToRight: false)
            Divider().overlay(AdminColor.cardBorder)
            detailRow("קישור שיתוף", text: $model.draft.shareUrl, prompt: "ברירת מחדל: דף הפריט", leftToRight: true)
        }
        .adminCard()
    }

    private func detailRow(_ label: String, text: Binding<String>, prompt: String, leftToRight: Bool) -> some View {
        HStack(spacing: 12) {
            Text(label).font(AdminFont.regular(16))
            Spacer(minLength: 8)
            TextField(prompt, text: text)
                .font(AdminFont.regular(16))
                .multilineTextAlignment(.trailing)
                .frame(maxWidth: 190)
                .textInputAutocapitalization(leftToRight ? .never : .sentences)
                .autocorrectionDisabled(leftToRight)
                .keyboardType(leftToRight ? .URL : .default)
                .accessibilityLabel(label)
        }
        .padding(.horizontal, 14)
        .frame(minHeight: 52)
    }

    // MARK: Save bar

    private var saveBar: some View {
        EditorSaveBar(label: saveLabel, isEnabled: saveEnabled, isSaving: model.isSaving) {
            Task { await save() }
        }
    }

    private var saveEnabled: Bool { savingEnabled && model.canSave }

    /// Error after a failed save, then the first validation issue, then the change count.
    private var saveLabel: String {
        if let error = model.errorMessage { return AdminNotice.withDetail(error, model.errorDetail) }
        if let issue = visibleIssue { return issue.message }
        if !savingEnabled && model.hasChanges { return AdminNotice.savingOff }
        if model.hasChanges { return "\(model.changeCount) שינויים לא שמורים" }
        return model.isNew ? "פריט חדש · מלאו שם ומחיר" : "אין שינויים"
    }

    /// Validation shows once the admin has changed something, as in the prototype.
    private var visibleIssue: PlantValidationIssue? {
        model.hasChanges ? model.issues.first : nil
    }

    private func save() async {
        guard saveEnabled else { return }
        if await model.save() {
            await onSaved()
            dismiss()
        }
    }

    private func deleteItem() async {
        guard let deleter else { return }
        isDeleting = true
        deleteError = nil
        defer { isDeleting = false }
        do {
            try await deleter.delete(id: model.plantId, kind: model.kind, slug: model.slug)
            // After the document is gone. A file that cannot be deleted is only a leftover.
            await model.deleteStoredImages()
            await onSaved()
            dismiss()
        } catch {
            deleteError = AdminNotice.withDetail("המחיקה לא הצליחה. נסה שוב כשיש חיבור.", ErrorDetail.text(error))
        }
    }

    // MARK: Bindings

    private func toggleCategory(_ id: String) {
        if let index = model.draft.categoryIds.firstIndex(of: id) {
            model.draft.categoryIds.remove(at: index)
        } else {
            model.draft.categoryIds.append(id)
        }
    }

    private static func wholeNumber(_ text: String) -> Int? {
        let digits = text.filter(\.isASCIIDigit)
        guard !digits.isEmpty else { return nil }
        return Int(digits.prefix(7))
    }

    private var discountText: String? {
        let price = model.draft.price
        guard let sale = model.draft.salePrice, price > 0, sale > 0, sale < price else { return nil }
        let percent = Int((1 - Double(sale) / Double(price)) * 100 + 0.5)
        return "\u{200E}-\(percent)%"
    }
}

private extension Character {
    var isASCIIDigit: Bool { ("0"..."9").contains(self) }
}

/// Fills its frame with a Storage photo.
struct ItemThumbnailFill: View {
    let url: URL?
    /// A photo picked in this session, not uploaded yet.
    var local: UIImage?

    var body: some View {
        GeometryReader { proxy in
            Group {
                if let local {
                    Image(uiImage: local).resizable().scaledToFill()
                } else {
                    AsyncImage(url: url) { phase in
                        if let image = phase.image {
                            image.resizable().scaledToFill()
                        } else {
                            AdminColor.track
                        }
                    }
                }
            }
            .frame(width: proxy.size.width, height: proxy.size.height)
            .clipped()
        }
    }
}

/// Live preview of what the plant page shows: name, price, sale, size, description.
private struct WebsitePreviewCard: View {
    let draft: PlantDraft

    var body: some View {
        let name = draft.name.trimmingCharacters(in: .whitespacesAndNewlines)
        let size = draft.size.trimmingCharacters(in: .whitespacesAndNewlines)
        let description = draft.description.trimmingCharacters(in: .whitespacesAndNewlines)
        let onSale = draft.salePrice.map { $0 > 0 && $0 < draft.price } ?? false
        VStack(alignment: .leading, spacing: 0) {
            Text(name.isEmpty ? "שם הפריט" : name)
                .font(AdminFont.bold(20, relativeTo: .title3))
                .foregroundStyle(AdminColor.ink)
            if draft.effectivePrice > 0 {
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    Text("₪\(draft.effectivePrice)")
                        .font(AdminFont.bold(18, relativeTo: .headline))
                        .foregroundStyle(onSale ? AdminColor.sale : AdminColor.ink)
                    if onSale {
                        Text("₪\(draft.price)")
                            .font(AdminFont.regular(14, relativeTo: .subheadline))
                            .strikethrough()
                            .foregroundStyle(AdminColor.unavailableText)
                    }
                }
                .padding(.top, 6)
            }
            if !size.isEmpty {
                Text(size)
                    .font(AdminFont.regular(14, relativeTo: .subheadline))
                    .foregroundStyle(AdminColor.moss)
                    .padding(.top, 10)
            }
            if description.isEmpty {
                Text("אין תיאור, לכן לא יוצג תיאור בדף הצמח באתר.")
                    .font(AdminFont.regular(13, relativeTo: .footnote))
                    .foregroundStyle(AdminColor.warningText)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 10)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(AdminColor.warningBackground, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
                    .padding(.top, 12)
            } else {
                Text(description)
                    .font(AdminFont.regular(15))
                    .foregroundStyle(AdminColor.ink)
                    .lineSpacing(4)
                    .padding(.top, 12)
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .adminCard(radius: 22)
        .accessibilityElement(children: .combine)
    }
}
