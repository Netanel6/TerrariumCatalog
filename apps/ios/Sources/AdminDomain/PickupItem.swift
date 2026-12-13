import Foundation

/// One line in the pickup options or the good-to-know list on the site.
/// The icon is a key from `PickupIcon`. The site shows no icon for an unknown key.
public struct PickupItem: Equatable, Sendable {
    public var title: String
    public var subtitle: String
    public var icon: String

    public init(title: String, subtitle: String = "", icon: String = "") {
        self.title = title
        self.subtitle = subtitle
        self.icon = icon
    }

    /// Items without a title are not saved, the same as on the site.
    public var isValid: Bool {
        !title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }
}

public enum PickupIcon {
    public struct Option: Equatable, Sendable {
        /// The key stored in Firestore. The site draws its own icon for this key.
        public let key: String
        /// The SF Symbol shown in the app's icon picker.
        public let symbol: String
    }

    /// The five keys the site already uses come first, followed by the additional keys offered in the picker.
    public static let options: [Option] = [
        Option(key: "pin", symbol: "mappin.and.ellipse"),
        Option(key: "box", symbol: "shippingbox"),
        Option(key: "calendar", symbol: "calendar"),
        Option(key: "photo", symbol: "photo"),
        Option(key: "bookmark", symbol: "bookmark"),
        Option(key: "clock", symbol: "clock"),
        Option(key: "phone", symbol: "phone"),
        Option(key: "leaf", symbol: "leaf"),
        Option(key: "drop", symbol: "drop"),
        Option(key: "sun", symbol: "sun.max"),
        Option(key: "gift", symbol: "gift"),
        Option(key: "cart", symbol: "cart"),
        Option(key: "car", symbol: "car"),
        Option(key: "star", symbol: "star"),
        Option(key: "heart", symbol: "heart"),
        Option(key: "info", symbol: "info.circle"),
        Option(key: "checkmark", symbol: "checkmark.seal"),
        Option(key: "creditcard", symbol: "creditcard"),
        Option(key: "hand", symbol: "hand.raised"),
        Option(key: "bell", symbol: "bell"),
    ]

    public static func symbol(for key: String) -> String? {
        options.first { $0.key == key }?.symbol
    }
}
