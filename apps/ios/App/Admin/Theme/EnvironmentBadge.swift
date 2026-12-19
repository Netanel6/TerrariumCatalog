import SwiftUI

/// Small "DEV" capsule, shown only in the Dev app, so a Dev window is never mistaken for Prod.
/// Colours are the design system's caution pair: warningText on warningBackground (contrast 5.2:1, AA).
struct EnvironmentBadge: View {
    var body: some View {
        Text(verbatim: "DEV")
            .font(AdminFont.bold(12, relativeTo: .caption))
            .foregroundStyle(AdminColor.warningText)
            .padding(.horizontal, 9)
            .padding(.vertical, 3)
            .background(AdminColor.warningBackground, in: Capsule())
            .overlay(Capsule().strokeBorder(AdminColor.warningText.opacity(0.4), lineWidth: 1))
            // The Latin label is not localized. VoiceOver gets the Hebrew meaning instead.
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("סביבת פיתוח")
    }
}

extension View {
    /// Adds the DEV badge to the trailing side of the navigation bar. Does nothing in Prod.
    func environmentBadge() -> some View {
        toolbar {
            if FirebaseBootstrap.environment == .dev {
                ToolbarItem(placement: .topBarTrailing) {
                    EnvironmentBadge()
                }
                .sharedBackgroundVisibility(.hidden)
            }
        }
    }
}
