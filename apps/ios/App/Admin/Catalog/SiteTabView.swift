import SwiftUI
import AdminDomain

/// The site tab: four rows with a status tag, each opening its editor. The Facebook export card is step 5.
struct SiteTabView: View {
    let settings: SiteSettingsRecord
    /// Photos of plants and misc items, which the about gallery must never delete from Storage.
    let protectedImagePaths: Set<String>
    let services: CatalogServices
    let reload: () async -> Void
    var onSignOut: (() -> Void)?

    var body: some View {
        NavigationStack {
            List {
                Section {
                    ForEach(SiteSection.allCases, id: \.self) { section in
                        // Signed-out browsing is read only: no editor behind the row.
                        Group {
                            if services.canEdit {
                                NavigationLink(value: section) {
                                    SiteRow(section: section, status: section.status(for: settings))
                                }
                            } else {
                                SiteRow(section: section, status: section.status(for: settings))
                            }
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
            .environmentBadge()
            .toolbar {
                if let siteURL = FirebaseBootstrap.environment?.siteURL {
                    ToolbarItem(placement: .topBarTrailing) {
                        Link(destination: siteURL) {
                            Image(systemName: "arrow.up.forward.square")
                        }
                        .accessibilityLabel("פתיחת האתר")
                    }
                }
            }
            .navigationDestination(for: SiteSection.self) { section in
                SiteSectionEditorScreen(
                    section: section, settings: settings, protectedImagePaths: protectedImagePaths,
                    services: services, onSaved: reload
                )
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
