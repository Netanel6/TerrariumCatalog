import SwiftUI
import UIKit

/// Colors from the website's tokens.css, as named in design/HANDOFF.md. Light theme only.
enum AdminColor {
    static let paper = Color(red: 0xF4 / 255, green: 0xF1 / 255, blue: 0xE6 / 255)
    static let card = Color(red: 0xFB / 255, green: 0xFA / 255, blue: 0xF4 / 255)
    static let ink = Color(red: 0x1F / 255, green: 0x33 / 255, blue: 0x27 / 255)
    static let moss = Color(red: 0x3E / 255, green: 0x5C / 255, blue: 0x45 / 255)
    static let sage = Color(red: 0xDF / 255, green: 0xE7 / 255, blue: 0xD4 / 255)
    static let line = Color(red: 0xCF / 255, green: 0xD8 / 255, blue: 0xC1 / 255)
    static let primary = Color(red: 0x2D / 255, green: 0x4A / 255, blue: 0x35 / 255)
    static let sale = Color(red: 0xB5 / 255, green: 0x56 / 255, blue: 0x2F / 255)
    static let warningBackground = Color(red: 0xF6 / 255, green: 0xE4 / 255, blue: 0xDC / 255)
    static let warningText = Color(red: 0x9A / 255, green: 0x45 / 255, blue: 0x26 / 255)
    static let unavailableBackground = Color(red: 0xEC / 255, green: 0xE8 / 255, blue: 0xDC / 255)
    static let unavailableText = Color(red: 0x6B / 255, green: 0x61 / 255, blue: 0x50 / 255)
    static let destructive = Color(red: 0xB3 / 255, green: 0x26 / 255, blue: 0x1E / 255)
    static let separator = Color(red: 0xDD / 255, green: 0xE3 / 255, blue: 0xD0 / 255)
    /// Field backgrounds (search, segmented control track) in the prototype.
    static let track = Color(red: 0xE9 / 255, green: 0xE6 / 255, blue: 0xD9 / 255)
    /// Hairline around cards in the prototype.
    static let cardBorder = Color(red: 0xD9 / 255, green: 0xDF / 255, blue: 0xCD / 255)
}

/// Arial, as the owner asked (matches the website). `relativeTo` keeps Dynamic Type working.
enum AdminFont {
    private static let regularName = "ArialMT"
    private static let boldName = "Arial-BoldMT"

    static func regular(_ size: CGFloat, relativeTo style: Font.TextStyle = .body) -> Font {
        .custom(regularName, size: size, relativeTo: style)
    }

    static func bold(_ size: CGFloat, relativeTo style: Font.TextStyle = .body) -> Font {
        .custom(boldName, size: size, relativeTo: style)
    }

    /// Navigation bar titles are UIKit, so they get Arial through the appearance proxy.
    @MainActor
    static func configureNavigationBar() {
        let ink = UIColor(AdminColor.ink)
        func scaled(_ name: String, _ size: CGFloat, _ style: UIFont.TextStyle) -> UIFont {
            let base = UIFont(name: name, size: size) ?? .systemFont(ofSize: size, weight: .bold)
            return UIFontMetrics(forTextStyle: style).scaledFont(for: base)
        }
        let large: [NSAttributedString.Key: Any] = [.font: scaled(boldName, 34, .largeTitle), .foregroundColor: ink]
        let inline: [NSAttributedString.Key: Any] = [.font: scaled(boldName, 17, .headline), .foregroundColor: ink]

        let scrollEdge = UINavigationBarAppearance()
        scrollEdge.configureWithTransparentBackground()
        scrollEdge.largeTitleTextAttributes = large
        scrollEdge.titleTextAttributes = inline

        let standard = UINavigationBarAppearance()
        standard.configureWithDefaultBackground()
        standard.largeTitleTextAttributes = large
        standard.titleTextAttributes = inline

        let proxy = UINavigationBar.appearance()
        proxy.standardAppearance = standard
        proxy.scrollEdgeAppearance = scrollEdge
        proxy.compactAppearance = standard
    }
}

/// Small rounded tag: זמין / לא זמין / מבצע, and the site-row statuses.
struct StatusTag: View {
    enum Style {
        case positive, unavailable, sale, warning
    }

    let text: String
    let style: Style

    var body: some View {
        Text(text)
            .font(AdminFont.bold(12, relativeTo: .caption))
            .foregroundStyle(foreground)
            .padding(.horizontal, 9)
            .padding(.vertical, 2)
            .background(background, in: Capsule())
            .overlay {
                if style == .sale { Capsule().strokeBorder(AdminColor.sale, lineWidth: 1) }
            }
    }

    private var foreground: Color {
        switch style {
        case .positive: AdminColor.primary
        case .unavailable: AdminColor.unavailableText
        case .sale: AdminColor.sale
        case .warning: AdminColor.warningText
        }
    }

    private var background: Color {
        switch style {
        case .positive: AdminColor.sage
        case .unavailable: AdminColor.unavailableBackground
        case .sale: AdminColor.card
        case .warning: AdminColor.warningBackground
        }
    }
}

/// Toggle chip used for the category filter and for picking categories in the editor.
struct ChipButton: View {
    let title: String
    let isOn: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(title)
                .font(isOn ? AdminFont.bold(15) : AdminFont.regular(15))
                .foregroundStyle(isOn ? AdminColor.paper : AdminColor.ink)
                .padding(.horizontal, 16)
                .frame(minHeight: 44)
                .background(isOn ? AdminColor.primary : AdminColor.card, in: Capsule())
                .overlay {
                    if !isOn { Capsule().strokeBorder(AdminColor.line, lineWidth: 1.5) }
                }
                .contentShape(Capsule())
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(isOn ? .isSelected : [])
    }
}

/// Lays children out in rows, wrapping to the next line. Follows the layout direction (RTL).
struct FlowLayout: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let rows = arrange(width: proposal.width ?? .infinity, subviews: subviews)
        let height = rows.map(\.height).reduce(0, +) + spacing * CGFloat(max(rows.count - 1, 0))
        let width = rows.map(\.width).max() ?? 0
        return CGSize(width: proposal.width ?? width, height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var y = bounds.minY
        for row in arrange(width: bounds.width, subviews: subviews) {
            var x = bounds.minX
            for index in row.indices {
                let size = subviews[index].sizeThatFits(.unspecified)
                subviews[index].place(at: CGPoint(x: x, y: y), proposal: ProposedViewSize(size))
                x += size.width + spacing
            }
            y += row.height + spacing
        }
    }

    private struct Row {
        var indices: [Int] = []
        var width: CGFloat = 0
        var height: CGFloat = 0
    }

    private func arrange(width: CGFloat, subviews: Subviews) -> [Row] {
        var rows: [Row] = []
        var current = Row()
        for index in subviews.indices {
            let size = subviews[index].sizeThatFits(.unspecified)
            let needed = current.indices.isEmpty ? size.width : current.width + spacing + size.width
            if needed > width, !current.indices.isEmpty {
                rows.append(current)
                current = Row()
            }
            current.width = current.indices.isEmpty ? size.width : current.width + spacing + size.width
            current.height = max(current.height, size.height)
            current.indices.append(index)
        }
        if !current.indices.isEmpty { rows.append(current) }
        return rows
    }
}

/// Card background with the prototype's hairline border.
struct CardBackground: ViewModifier {
    var radius: CGFloat = 18

    func body(content: Content) -> some View {
        content
            .background(AdminColor.card, in: RoundedRectangle(cornerRadius: radius, style: .continuous))
            .overlay {
                RoundedRectangle(cornerRadius: radius, style: .continuous)
                    .strokeBorder(AdminColor.cardBorder, lineWidth: 0.5)
            }
    }
}

extension View {
    func adminCard(radius: CGFloat = 18) -> some View {
        modifier(CardBackground(radius: radius))
    }

    /// Small bold section heading above a card, as in the prototype ("פרטים", "קטגוריות").
    func adminSectionHeading() -> some View {
        font(AdminFont.bold(13, relativeTo: .footnote))
            .foregroundStyle(AdminColor.moss)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 4)
    }
}
