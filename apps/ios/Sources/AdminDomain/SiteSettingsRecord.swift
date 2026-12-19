import Foundation

/// The fields of `siteSettings/landingPage` that the admin shows. Missing or wrong-typed text reads as "",
/// the same as the website's decoder. The website reads the pickup lists from this document, not from `pickup`.
public struct SiteSettingsRecord: Equatable, Sendable {
    public var catalogTitle: String
    public var catalogIntro: String
    public var orderGreeting: String
    public var whatsappPhoneNumber: String
    public var whatsappGreeting: String
    public var pickupTitle: String
    public var pickupOptionsTitle: String
    public var pickupOptions: [PickupItem]
    public var goodToKnowTitle: String
    public var goodToKnow: [PickupItem]
    public var pickupCallButton: String
    /// About page. An empty text hides that part on the website.
    public var aboutText: String
    public var aboutCallText: String
    public var aboutCallButton: String
    public var aboutCatalogButton: String
    /// Storage paths of the about gallery, stored as `heroImagePaths` (same as the website reads them).
    public var aboutPhotoPaths: [String]

    public static let empty = SiteSettingsRecord(
        catalogTitle: "", catalogIntro: "", orderGreeting: "",
        whatsappPhoneNumber: "", whatsappGreeting: "",
        pickupTitle: "", pickupOptionsTitle: "", pickupOptions: [],
        goodToKnowTitle: "", goodToKnow: [], pickupCallButton: ""
    )

    public init(
        catalogTitle: String, catalogIntro: String, orderGreeting: String,
        whatsappPhoneNumber: String, whatsappGreeting: String,
        pickupTitle: String, pickupOptionsTitle: String, pickupOptions: [PickupItem],
        goodToKnowTitle: String, goodToKnow: [PickupItem], pickupCallButton: String,
        aboutText: String = "", aboutCallText: String = "", aboutCallButton: String = "",
        aboutCatalogButton: String = "", aboutPhotoPaths: [String] = []
    ) {
        self.catalogTitle = catalogTitle
        self.catalogIntro = catalogIntro
        self.orderGreeting = orderGreeting
        self.whatsappPhoneNumber = whatsappPhoneNumber
        self.whatsappGreeting = whatsappGreeting
        self.pickupTitle = pickupTitle
        self.pickupOptionsTitle = pickupOptionsTitle
        self.pickupOptions = pickupOptions
        self.goodToKnowTitle = goodToKnowTitle
        self.goodToKnow = goodToKnow
        self.pickupCallButton = pickupCallButton
        self.aboutText = aboutText
        self.aboutCallText = aboutCallText
        self.aboutCallButton = aboutCallButton
        self.aboutCatalogButton = aboutCatalogButton
        self.aboutPhotoPaths = aboutPhotoPaths
    }
}

/// Converts the Firestore field dictionary of `siteSettings/landingPage` into `SiteSettingsRecord`.
/// No Firebase import here, so it can be unit-tested.
public enum SiteSettingsMapper {
    public static func record(data: [String: Any]) -> SiteSettingsRecord {
        SiteSettingsRecord(
            catalogTitle: text(data, "catalogTitle"),
            catalogIntro: text(data, "catalogIntro"),
            orderGreeting: text(data, "orderGreeting"),
            whatsappPhoneNumber: text(data, "whatsappPhoneNumber"),
            whatsappGreeting: text(data, "whatsappGreeting"),
            pickupTitle: text(data, "pickupTitle"),
            pickupOptionsTitle: text(data, "pickupOptionsTitle"),
            pickupOptions: items(data["pickupOptions"]),
            goodToKnowTitle: text(data, "goodToKnowTitle"),
            goodToKnow: items(data["goodToKnow"]),
            pickupCallButton: text(data, "pickupCallButton"),
            aboutText: text(data, "aboutText"),
            aboutCallText: text(data, "aboutCallText"),
            aboutCallButton: text(data, "aboutCallButton"),
            aboutCatalogButton: text(data, "aboutCatalogButton"),
            aboutPhotoPaths: paths(data["heroImagePaths"])
        )
    }

    /// The fields one section writes. Only these keys are written, merged into the document.
    /// Text is trimmed, and pickup options without a title are dropped, as the site does on read.
    public static func fields(for settings: SiteSettingsRecord, section: SiteSection) -> [String: Any] {
        func clean(_ value: String) -> String { value.trimmingCharacters(in: .whitespacesAndNewlines) }
        switch section {
        case .whatsapp:
            return [
                "whatsappPhoneNumber": clean(settings.whatsappPhoneNumber),
                "whatsappGreeting": clean(settings.whatsappGreeting),
                "orderGreeting": clean(settings.orderGreeting),
            ]
        case .catalog:
            return [
                "catalogTitle": clean(settings.catalogTitle),
                "catalogIntro": clean(settings.catalogIntro),
            ]
        case .about:
            return [
                "aboutText": clean(settings.aboutText),
                "aboutCallText": clean(settings.aboutCallText),
                "aboutCallButton": clean(settings.aboutCallButton),
                "aboutCatalogButton": clean(settings.aboutCatalogButton),
                "heroImagePaths": settings.aboutPhotoPaths,
            ]
        case .pickup:
            return [
                "pickupTitle": clean(settings.pickupTitle),
                "pickupOptions": settings.pickupOptions
                    .map { PickupItem(title: clean($0.title), subtitle: clean($0.subtitle), icon: $0.icon) }
                    .filter(\.isValid)
                    .map { ["title": $0.title, "subtitle": $0.subtitle, "icon": $0.icon] as [String: Any] },
            ]
        }
    }

    private static func text(_ data: [String: Any], _ field: String) -> String {
        (data[field] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
    }

    /// Non-string and empty entries are dropped, as on the site.
    private static func paths(_ value: Any?) -> [String] {
        guard let list = value as? [Any] else { return [] }
        return list.compactMap { ($0 as? String).flatMap { $0.isEmpty ? nil : $0 } }
    }

    /// Entries without a title are dropped, as on the site.
    private static func items(_ value: Any?) -> [PickupItem] {
        guard let list = value as? [[String: Any]] else { return [] }
        return list.compactMap { entry in
            let item = PickupItem(
                title: text(entry, "title"),
                subtitle: text(entry, "subtitle"),
                icon: text(entry, "icon")
            )
            return item.isValid ? item : nil
        }
    }
}

/// The four rows of the site tab, with the status tag each one shows.
public enum SiteSection: CaseIterable, Equatable, Sendable {
    case whatsapp
    case catalog
    case about
    case pickup

    public var title: String {
        switch self {
        case .whatsapp: "וואטסאפ"
        case .catalog: "הקטלוג"
        case .about: "אודות"
        case .pickup: "איסוף"
        }
    }

    public struct Status: Equatable, Sendable {
        public let label: String
        /// True for the orange tag: something is off or missing.
        public let needsAttention: Bool
        public let meta: String
    }

    public func status(for settings: SiteSettingsRecord) -> Status {
        switch self {
        case .whatsapp:
            let phone = settings.whatsappPhoneNumber
            return phone.isEmpty
                ? Status(label: "כבוי", needsAttention: true, meta: "בלי מספר, כפתורי וואטסאפ מוסתרים")
                : Status(label: "פעיל", needsAttention: false, meta: phone)
        case .catalog:
            return Self.filled([settings.catalogTitle, settings.catalogIntro], meta: "כותרת · טקסט פתיחה")
        case .about:
            let texts = [settings.aboutText, settings.aboutCallText, settings.aboutCallButton, settings.aboutCatalogButton]
            return Self.filled(texts, meta: "\(settings.aboutPhotoPaths.count) תמונות · טקסט · 2 כפתורים")
        case .pickup:
            let options = settings.pickupOptions
            return Status(
                label: "\(options.count) אפשרויות",
                needsAttention: options.isEmpty,
                meta: options.map(\.title).joined(separator: " · ")
            )
        }
    }

    private static func filled(_ values: [String], meta: String) -> Status {
        let missing = values.filter(\.isEmpty).count
        return Status(label: missing == 0 ? "מלא" : "חסר \(missing)", needsAttention: missing > 0, meta: meta)
    }
}

extension SiteSection {
    /// How many fields of this section differ, as the save bar counts them.
    public func changeCount(from old: SiteSettingsRecord, to new: SiteSettingsRecord) -> Int {
        let checks: [Bool]
        switch self {
        case .whatsapp:
            checks = [old.whatsappPhoneNumber != new.whatsappPhoneNumber, old.whatsappGreeting != new.whatsappGreeting, old.orderGreeting != new.orderGreeting]
        case .catalog:
            checks = [old.catalogTitle != new.catalogTitle, old.catalogIntro != new.catalogIntro]
        case .about:
            checks = [
                old.aboutText != new.aboutText, old.aboutCallText != new.aboutCallText,
                old.aboutCallButton != new.aboutCallButton, old.aboutCatalogButton != new.aboutCatalogButton,
                old.aboutPhotoPaths != new.aboutPhotoPaths,
            ]
        case .pickup:
            checks = [old.pickupTitle != new.pickupTitle, old.pickupOptions != new.pickupOptions]
        }
        return checks.filter { $0 }.count
    }
}

/// What the WhatsApp editor previews. The site builds the same wa.me link (SiteContent.ts).
public enum WhatsAppPreview {
    /// Digits only, with Israel's 972 prefix for a number that starts with 0. Empty when there are no digits.
    public static func internationalDigits(_ phone: String) -> String {
        let digits = phone.filter { $0.isASCII && $0.isNumber }
        guard !digits.isEmpty else { return "" }
        return digits.hasPrefix("0") ? "972" + digits.dropFirst() : digits
    }

    /// "wa.me/972…", or nil when there is no number (the site then hides the WhatsApp buttons).
    public static func link(phone: String) -> String? {
        let digits = internationalDigits(phone)
        return digits.isEmpty ? nil : "wa.me/" + digits
    }

    public static func orderMessage(greeting: String) -> String {
        let trimmed = greeting.trimmingCharacters(in: .whitespacesAndNewlines)
        return (trimmed.isEmpty ? "" : trimmed + "\n") + "• Labisia sp riau\n• Cadetia funiformis"
    }
}
