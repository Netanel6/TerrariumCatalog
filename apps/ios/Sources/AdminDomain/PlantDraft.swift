import Foundation

/// Which collection an item lives in. Misc items (pots, tools, ...) have no categories and no page of their own.
public enum CatalogItemKind: String, Equatable, Sendable {
    case plant
    case misc
}

/// One photo of a plant. The label is per photo and shows on the plant card while this photo is on show.
public struct PlantImageDraft: Equatable, Sendable {
    public var storagePath: String
    public var alt: String
    public var label: String
    /// Shown under the photo in the website lightbox. Not edited in the app yet, but kept so a save
    /// never erases a caption that was written elsewhere.
    public var caption: String

    public init(storagePath: String, alt: String, label: String = "", caption: String = "") {
        self.storagePath = storagePath
        self.alt = alt
        self.label = label
        self.caption = caption
    }
}

/// What the admin edits for a plant or a misc item. Prices are whole shekels.
public struct PlantDraft: Equatable, Sendable {
    public var name: String
    public var categoryIds: [String]
    public var price: Int
    public var salePrice: Int?
    public var available: Bool
    public var showOnWebsite: Bool
    public var description: String
    public var size: String
    public var shareUrl: String
    public var images: [PlantImageDraft]

    public init(
        name: String,
        categoryIds: [String],
        price: Int,
        salePrice: Int? = nil,
        available: Bool = true,
        showOnWebsite: Bool = true,
        description: String = "",
        size: String = "",
        shareUrl: String = "",
        images: [PlantImageDraft] = []
    ) {
        self.name = name
        self.categoryIds = categoryIds
        self.price = price
        self.salePrice = salePrice
        self.available = available
        self.showOnWebsite = showOnWebsite
        self.description = description
        self.size = size
        self.shareUrl = shareUrl
        self.images = images
    }

    /// The price the customer pays. A sale price counts only when it is lower than the price.
    public var effectivePrice: Int {
        if let salePrice, salePrice < price { return salePrice }
        return price
    }

    /// Same checks as the website (plant-invariants.ts). An empty list means the draft can be saved.
    /// Misc items have no categories, so the category checks apply to plants only.
    public func validate(knownCategoryIds: Set<String>, kind: CatalogItemKind = .plant) -> [PlantValidationIssue] {
        var issues: [PlantValidationIssue] = []
        if name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            issues.append(.emptyName)
        }
        if kind == .plant {
            if categoryIds.isEmpty {
                issues.append(.noCategory)
            }
            for id in categoryIds where !knownCategoryIds.contains(id) {
                issues.append(.unknownCategory(id))
            }
        }
        if price <= 0 {
            issues.append(.priceNotPositive)
        }
        if let salePrice {
            if salePrice <= 0 {
                issues.append(.salePriceNotPositive)
            } else if salePrice >= price {
                issues.append(.salePriceNotBelowPrice)
            }
        }
        if images.contains(where: { $0.storagePath.trimmingCharacters(in: .whitespaces).isEmpty }) {
            issues.append(.imageWithoutPath)
        }
        return issues
    }

    /// The draft with every photo's alt text built from the name and the photo's label (owner's decision:
    /// the design has no alt field). Called on save, so the alt follows a renamed item.
    public func withGeneratedAlts() -> PlantDraft {
        var copy = self
        let trimmedName = name.trimmingCharacters(in: .whitespacesAndNewlines)
        copy.images = images.map { image in
            var updated = image
            updated.alt = PlantImageDraft.alt(name: trimmedName, label: image.label)
            return updated
        }
        return copy
    }
}

extension PlantImageDraft {
    /// "Name – label", or just the name when the photo has no label.
    public static func alt(name: String, label: String) -> String {
        let trimmedLabel = label.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmedLabel.isEmpty ? name : "\(name) – \(trimmedLabel)"
    }
}

public enum PlantValidationIssue: Equatable, Sendable {
    case emptyName
    case noCategory
    case unknownCategory(String)
    case priceNotPositive
    case salePriceNotPositive
    case salePriceNotBelowPrice
    case imageWithoutPath

    /// Short Hebrew text for the save bar. The first three follow the design; the rest are app copy.
    public var message: String {
        switch self {
        case .emptyName: "צריך שם"
        case .priceNotPositive: "צריך מחיר"
        case .salePriceNotBelowPrice: "המבצע חייב להיות נמוך מהמחיר"
        case .salePriceNotPositive: "מחיר המבצע חייב להיות גדול מאפס"
        case .noCategory: "צריך לבחור קטגוריה"
        case .unknownCategory: "אחת הקטגוריות כבר לא קיימת"
        case .imageWithoutPath: "יש תמונה שלא הועלתה"
        }
    }
}
