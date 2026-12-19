import SwiftUI
import AdminDomain

/// Builds the editor model for one site section from the loaded settings.
struct SiteSectionEditorScreen: View {
    @State private var model: SiteSectionEditorModel
    let savingEnabled: Bool
    let imageURL: (String) -> URL?
    let onSaved: () async -> Void

    init(
        section: SiteSection, settings: SiteSettingsRecord, protectedImagePaths: Set<String>,
        services: CatalogServices, onSaved: @escaping () async -> Void
    ) {
        savingEnabled = services.siteWriter != nil
        imageURL = services.imageURL
        self.onSaved = onSaved
        let writer: any SiteSettingsWriting = services.siteWriter ?? SiteSavingDisabledWriter()
        _model = State(initialValue: SiteSectionEditorModel(
            section: section, settings: settings, uploader: services.uploader,
            imageDeleter: services.imageDeleter, protectedImagePaths: protectedImagePaths, writer: writer
        ))
    }

    var body: some View {
        SiteSectionEditorView(model: model, savingEnabled: savingEnabled, imageURL: imageURL, onSaved: onSaved)
    }
}

/// Stands in when saving is off. Never called: the editor disables save first.
struct SiteSavingDisabledWriter: SiteSettingsWriting {
    struct Disabled: Error {}
    func write(_ settings: SiteSettingsRecord, section: SiteSection) async throws { throw Disabled() }
}

/// One editor for the four site sections, with the same save bar and leave dialog as the item editor.
struct SiteSectionEditorView: View {
    @Bindable var model: SiteSectionEditorModel
    let savingEnabled: Bool
    let imageURL: (String) -> URL?
    let onSaved: () async -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var showLeave = false
    @State private var showPhotos = false
    @State private var localImages: [String: UIImage] = [:]

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                if model.section == .about {
                    PhotoHero(
                        images: model.photos, localImages: localImages, imageURL: imageURL,
                        showLabels: false, onOpenPhotos: { showPhotos = true }
                    )
                    sectionContent
                        .padding(.horizontal, 16)
                        .padding(.top, 22)
                        .padding(.bottom, 24)
                        .background(AdminColor.paper, in: UnevenRoundedRectangle(topLeadingRadius: 28, topTrailingRadius: 28, style: .continuous))
                        .offset(y: -28)
                        .padding(.bottom, -28)
                } else {
                    sectionContent
                        .padding(.horizontal, 16)
                        .padding(.bottom, 24)
                }
            }
        }
        .scrollDismissesKeyboard(.interactively)
        .background(AdminColor.paper)
        .ignoresSafeArea(edges: model.section == .about ? .top : [])
        .safeAreaInset(edge: .bottom) {
            EditorSaveBar(label: saveLabel, isEnabled: saveEnabled, isSaving: model.isSaving) {
                Task { await save() }
            }
        }
        .navigationBarBackButtonHidden(true)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar(.hidden, for: .tabBar)
        .toolbarBackground(model.section == .about ? .hidden : .automatic, for: .navigationBar)
        .environmentBadge()
        .toolbar {
            ToolbarItem(placement: .topBarLeading) {
                Button(action: close) {
                    Image(systemName: model.section == .about ? "xmark" : "chevron.backward")
                }
                .accessibilityLabel(model.hasChanges ? "חזרה בלי לשמור" : "חזרה")
            }
        }
        .leaveDialog(isPresented: $showLeave) { dismiss() }
        .sheet(isPresented: $showPhotos) {
            PhotosSheet(
                images: model.photos, showLabels: false, canAdd: model.canAddPhoto,
                hint: "הגלריה בעמוד האודות מציגה 3 כרטיסים בכל פעם. התמונה עם הכוכב במרכז. עד \(PhotoList.maxPhotos) תמונות.",
                localImages: $localImages, imageURL: imageURL,
                setLabel: { _, _ in },
                makePrimary: { model.makePrimaryPhoto(at: $0) },
                remove: { model.removePhoto(at: $0) },
                add: { model.addPhoto(jpegData: $0) },
                lastPath: { model.photos.last?.storagePath }
            )
            .presentationDetents([.medium, .large])
            .presentationBackground(AdminColor.paper)
        }
        .environment(\.font, AdminFont.regular(16))
    }

    private func close() {
        if model.hasChanges { showLeave = true } else { dismiss() }
    }

    private var saveEnabled: Bool { savingEnabled && model.canSave }

    private var saveLabel: String {
        if let error = model.errorMessage { return AdminNotice.withDetail(error, model.errorDetail) }
        if !savingEnabled && model.hasChanges { return AdminNotice.savingOff }
        return model.hasChanges ? "\(model.changeCount) שינויים לא שמורים" : "אין שינויים"
    }

    private func save() async {
        guard saveEnabled else { return }
        if await model.save() {
            await onSaved()
            dismiss()
        }
    }

    // MARK: Content

    @ViewBuilder
    private var sectionContent: some View {
        switch model.section {
        case .whatsapp: whatsapp
        case .catalog: catalog
        case .about: about
        case .pickup: pickup
        }
    }

    private func header(_ title: String, _ hint: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title)
                .font(AdminFont.bold(34, relativeTo: .largeTitle))
                .foregroundStyle(AdminColor.ink)
            if !hint.isEmpty {
                Text(hint)
                    .font(AdminFont.regular(13, relativeTo: .footnote))
                    .foregroundStyle(AdminColor.moss)
            }
        }
        .padding(.horizontal, 4)
        .padding(.bottom, 16)
    }

    // MARK: WhatsApp

    private var whatsapp: some View {
        VStack(alignment: .leading, spacing: 0) {
            header("וואטסאפ", "המספר משמש את כל כפתורי הוואטסאפ ואת שליחת ההזמנה.")
            FieldCard {
                LabeledField("מספר וואטסאפ", text: $model.draft.whatsappPhoneNumber, prompt: "05X-XXXXXXX", leftToRight: true)
                    .keyboardType(.phonePad)
                LabeledField("ברכת פתיחה (כפתורי וואטסאפ באתר)", text: $model.draft.whatsappGreeting)
                LabeledField("ברכה בהודעת ההזמנה", text: $model.draft.orderGreeting, isLast: true)
            }
            Text("תצוגה מקדימה").adminSectionHeading().padding(.top, 20).padding(.bottom, 8)
            VStack(alignment: .leading, spacing: 8) {
                Text(WhatsAppPreview.orderMessage(greeting: model.draft.orderGreeting))
                    .font(AdminFont.regular(15))
                    .foregroundStyle(AdminColor.ink)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 10)
                    .background(Color(red: 0xDC / 255, green: 0xF2 / 255, blue: 0xD1 / 255), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                    .frame(maxWidth: 320, alignment: .leading)
                Text(verbatim: WhatsAppPreview.link(phone: model.draft.whatsappPhoneNumber) ?? "אין מספר: הכפתורים מוסתרים")
                    .font(AdminFont.regular(12, relativeTo: .caption))
                    .foregroundStyle(AdminColor.moss)
            }
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(AdminColor.track, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
        }
    }

    // MARK: Catalog

    private var catalog: some View {
        VStack(alignment: .leading, spacing: 0) {
            header("הקטלוג", "מוצג בראש עמוד הקטלוג.")
            FieldCard {
                LabeledField("כותרת", text: $model.draft.catalogTitle)
                LabeledField("טקסט פתיחה", text: $model.draft.catalogIntro, multiline: true, isLast: true)
            }
            Text("כך זה ייראה באתר").adminSectionHeading().padding(.top, 20).padding(.bottom, 8)
            VStack(alignment: .leading, spacing: 6) {
                Text(model.draft.catalogTitle).font(AdminFont.bold(28, relativeTo: .title))
                Text(model.draft.catalogIntro).font(AdminFont.regular(15))
            }
            .foregroundStyle(AdminColor.ink)
            .padding(18)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(AdminColor.track, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
        }
    }

    // MARK: About

    private var about: some View {
        VStack(alignment: .leading, spacing: 0) {
            VStack(alignment: .leading, spacing: 4) {
                Text("אודות").font(AdminFont.bold(28, relativeTo: .title))
                Text("הגלריה מוצגת כקרוסלה של 3 כרטיסים בעמוד האודות")
                    .font(AdminFont.regular(13, relativeTo: .footnote))
                    .foregroundStyle(AdminColor.moss)
            }
            .padding(.horizontal, 4)
            Text("טקסט").adminSectionHeading().padding(.top, 20).padding(.bottom, 8)
            FieldCard {
                LabeledField("טקסט אודות", text: $model.draft.aboutText, multiline: true)
                LabeledField("קריאה לפעולה", text: $model.draft.aboutCallText, isLast: true)
            }
            Text("כפתורים").adminSectionHeading().padding(.top, 20).padding(.bottom, 8)
            FieldCard {
                InlineField("וואטסאפ", text: $model.draft.aboutCallButton, prompt: "ריק = מוסתר")
                InlineField(
                    model.draft.aboutCatalogButton.isEmpty ? "לקטלוג · ריק" : "לקטלוג",
                    text: $model.draft.aboutCatalogButton, prompt: "ריק = מוסתר",
                    warn: model.draft.aboutCatalogButton.isEmpty, isLast: true
                )
            }
        }
    }

    // MARK: Pickup

    private var pickup: some View {
        VStack(alignment: .leading, spacing: 0) {
            header("איסוף", "אפשרות בלי כותרת לא תוצג באתר.")
            FieldCard {
                LabeledField("כותרת העמוד", text: $model.draft.pickupTitle, isLast: true)
            }
            HStack {
                Text("אפשרויות איסוף").adminSectionHeading()
                Button {
                    withAnimation { model.addPickupOption() }
                } label: {
                    Text("+ הוספה")
                        .font(AdminFont.bold(14))
                        .foregroundStyle(AdminColor.paper)
                        .padding(.horizontal, 14)
                        .frame(minHeight: 44)
                        .background(AdminColor.primary, in: Capsule())
                }
                .buttonStyle(.plain)
            }
            .padding(.top, 20)
            .padding(.bottom, 8)
            VStack(spacing: 0) {
                ForEach(model.pickupRowIDs, id: \.self) { rowID in
                    if let index = model.pickupRowIDs.firstIndex(of: rowID), model.draft.pickupOptions.indices.contains(index) {
                        optionRow(index: index, isLast: index == model.pickupRowIDs.count - 1)
                    }
                }
            }
            .adminCard()
        }
    }

    private func optionRow(index: Int, isLast: Bool) -> some View {
        HStack(spacing: 10) {
            Text("\(index + 1)")
                .font(AdminFont.bold(14))
                .foregroundStyle(AdminColor.paper)
                .frame(width: 36, height: 36)
                .background(AdminColor.primary, in: Circle())
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 2) {
                TextField("כותרת", text: $model.draft.pickupOptions[index].title)
                    .font(AdminFont.bold(16))
                    .accessibilityLabel("כותרת אפשרות \(index + 1)")
                TextField("פרטים", text: $model.draft.pickupOptions[index].subtitle)
                    .font(AdminFont.regular(14))
                    .foregroundStyle(AdminColor.moss)
                    .accessibilityLabel("פרטי אפשרות \(index + 1)")
            }
            Button {
                withAnimation { model.movePickupOptionUp(at: index) }
            } label: {
                Image(systemName: "chevron.up")
                    .frame(width: 40, height: 44)
            }
            .disabled(index == 0)
            .opacity(index == 0 ? 0.3 : 1)
            .foregroundStyle(AdminColor.primary)
            .accessibilityLabel("הזזה למעלה")
            Button {
                withAnimation { model.removePickupOption(at: index) }
            } label: {
                Image(systemName: "trash")
                    .frame(width: 40, height: 44)
            }
            .foregroundStyle(AdminColor.destructive)
            .accessibilityLabel("מחיקת אפשרות")
        }
        .buttonStyle(.plain)
        .padding(.vertical, 10)
        .padding(.horizontal, 14)
        .overlay(alignment: .bottom) {
            if !isLast { Divider().overlay(AdminColor.cardBorder) }
        }
    }
}

// MARK: Shared field components

/// White card that holds labeled fields, as in the design.
private struct FieldCard<Content: View>: View {
    @ViewBuilder let content: Content

    var body: some View {
        VStack(spacing: 0) { content }.adminCard()
    }
}

/// Small label above the field, one field per row.
private struct LabeledField: View {
    let label: String
    @Binding var text: String
    var prompt = ""
    var leftToRight = false
    var multiline = false
    var isLast = false

    init(_ label: String, text: Binding<String>, prompt: String = "", leftToRight: Bool = false, multiline: Bool = false, isLast: Bool = false) {
        self.label = label
        _text = text
        self.prompt = prompt
        self.leftToRight = leftToRight
        self.multiline = multiline
        self.isLast = isLast
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(label)
                .font(AdminFont.regular(13, relativeTo: .footnote))
                .foregroundStyle(AdminColor.moss)
            Group {
                if multiline {
                    TextField(prompt, text: $text, axis: .vertical).lineLimit(3...)
                } else {
                    TextField(prompt, text: $text)
                }
            }
            .font(AdminFont.regular(16))
            .foregroundStyle(AdminColor.ink)
            .environment(\.layoutDirection, leftToRight ? .leftToRight : .rightToLeft)
            .multilineTextAlignment(leftToRight ? .trailing : .leading)
            .accessibilityLabel(label)
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .overlay(alignment: .bottom) {
            if !isLast { Divider().overlay(AdminColor.cardBorder) }
        }
    }
}

/// Label and field on one line, for short values.
private struct InlineField: View {
    let label: String
    @Binding var text: String
    let prompt: String
    var warn = false
    var isLast = false

    init(_ label: String, text: Binding<String>, prompt: String, warn: Bool = false, isLast: Bool = false) {
        self.label = label
        _text = text
        self.prompt = prompt
        self.warn = warn
        self.isLast = isLast
    }

    var body: some View {
        HStack(spacing: 12) {
            Text(label)
                .font(AdminFont.regular(16))
                .foregroundStyle(warn ? AdminColor.warningText : AdminColor.ink)
            Spacer(minLength: 8)
            TextField(prompt, text: $text)
                .font(AdminFont.regular(16))
                .multilineTextAlignment(.trailing)
                .frame(maxWidth: 190)
                .accessibilityLabel(label)
        }
        .padding(.horizontal, 14)
        .frame(minHeight: 52)
        .background(warn ? Color(red: 0xFB / 255, green: 0xEF / 255, blue: 0xE9 / 255) : .clear)
        .overlay(alignment: .bottom) {
            if !isLast { Divider().overlay(AdminColor.cardBorder) }
        }
    }
}
