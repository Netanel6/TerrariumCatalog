import SwiftUI
import AdminDomain

/// The site tab: four rows with a status tag. Each row opens a read-only page for now;
/// the editors come with their writers (HANDOFF step 4). The Facebook export card is step 5.
struct SiteTabView: View {
    let settings: SiteSettingsRecord
    var onSignOut: (() -> Void)?

    var body: some View {
        NavigationStack {
            List {
                Section {
                    ForEach(SiteSection.allCases, id: \.self) { section in
                        NavigationLink(value: section) {
                            SiteRow(section: section, status: section.status(for: settings))
                        }
                        .listRowBackground(AdminColor.card)
                        .listRowSeparatorTint(AdminColor.separator)
                    }
                } header: {
                    Text("שדה ריק לא מוצג באתר.")
                        .font(AdminFont.regular(13, relativeTo: .footnote))
                        .foregroundStyle(AdminColor.moss)
                        .textCase(nil)
                }
                if let onSignOut {
                    Section {
                        Button("התנתקות", role: .destructive, action: onSignOut)
                            .font(AdminFont.regular(17))
                            .frame(maxWidth: .infinity)
                            .listRowBackground(AdminColor.card)
                    }
                }
            }
            .listStyle(.insetGrouped)
            .scrollContentBackground(.hidden)
            .background(AdminColor.paper)
            .navigationTitle("האתר")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Link(destination: URL(string: "https://orstinyverse.web.app")!) {
                        Image(systemName: "arrow.up.forward.square")
                    }
                    .accessibilityLabel("פתיחת האתר")
                }
            }
            .navigationDestination(for: SiteSection.self) { section in
                SiteSectionDetailView(section: section, settings: settings)
            }
        }
    }
}

private struct SiteRow: View {
    let section: SiteSection
    let status: SiteSection.Status

    var body: some View {
        HStack(spacing: 14) {
            Image(systemName: symbol)
                .font(.system(size: 26))
                .foregroundStyle(iconColors.fg)
                .frame(width: 64, height: 64)
                .background(iconColors.bg, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 4) {
                Text(section.title)
                    .font(AdminFont.bold(17, relativeTo: .headline))
                    .foregroundStyle(AdminColor.ink)
                StatusTag(text: status.label, style: status.needsAttention ? .warning : .positive)
                if !status.meta.isEmpty {
                    Text(status.meta)
                        .font(AdminFont.regular(13, relativeTo: .footnote))
                        .foregroundStyle(AdminColor.moss)
                        .lineLimit(1)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(.vertical, 12)
        .frame(minHeight: 88)
        .accessibilityElement(children: .combine)
    }

    private var symbol: String {
        switch section {
        case .whatsapp: "bubble.left"
        case .catalog: "leaf"
        case .about: "photo"
        case .pickup: "mappin.and.ellipse"
        }
    }

    /// Icon tile colors per row, from the prototype.
    private var iconColors: (bg: Color, fg: Color) {
        switch section {
        case .whatsapp: (AdminColor.primary, AdminColor.paper)
        case .catalog: (AdminColor.sage, AdminColor.primary)
        case .about: (Color(red: 0xC9 / 255, green: 0xDB / 255, blue: 0xBD / 255), AdminColor.ink)
        case .pickup: (AdminColor.warningBackground, AdminColor.warningText)
        }
    }
}

/// Read-only fields of one site section. Empty fields are left out, as on the website.
private struct SiteSectionDetailView: View {
    let section: SiteSection
    let settings: SiteSettingsRecord

    var body: some View {
        Form {
            switch section {
            case .whatsapp:
                Section {
                    field("מספר וואטסאפ", settings.whatsappPhoneNumber)
                    field("ברכת פתיחה (כפתורי וואטסאפ באתר)", settings.whatsappGreeting)
                    field("ברכה בהודעת ההזמנה", settings.orderGreeting)
                }
            case .catalog:
                Section {
                    field("כותרת", settings.catalogTitle)
                    field("טקסט פתיחה", settings.catalogIntro)
                }
            case .about:
                Section {
                    field("טקסט אודות", settings.aboutText)
                    field("קריאה לפעולה", settings.aboutCallText)
                    field("כפתור וואטסאפ", settings.aboutCallButton)
                    field("כפתור קטלוג", settings.aboutCatalogButton)
                    LabeledContent("תמונות בגלריה", value: "\(settings.aboutPhotoPaths.count)")
                }
            case .pickup:
                Section {
                    field("כותרת העמוד", settings.pickupTitle)
                    field("כותרת אפשרויות", settings.pickupOptionsTitle)
                }
                Section("אפשרויות איסוף") {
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
        }
        .font(AdminFont.regular(16))
        .scrollContentBackground(.hidden)
        .background(AdminColor.paper)
        .navigationTitle(section.title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar(.hidden, for: .tabBar)
    }

    @ViewBuilder
    private func field(_ label: String, _ value: String) -> some View {
        if !value.isEmpty {
            LabeledContent(label, value: value)
        }
    }

    private func itemRow(_ item: PickupItem) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(item.title).font(AdminFont.bold(16, relativeTo: .headline))
            if !item.subtitle.isEmpty {
                Text(item.subtitle)
                    .font(AdminFont.regular(14, relativeTo: .subheadline))
                    .foregroundStyle(AdminColor.moss)
            }
        }
    }
}
