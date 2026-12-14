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
        goodToKnowTitle: String, goodToKnow: [PickupItem], pickupCallButton: String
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
            pickupCallButton: text(data, "pickupCallButton")
        )
    }

    private static func text(_ data: [String: Any], _ field: String) -> String {
        (data[field] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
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
