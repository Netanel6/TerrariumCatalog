import Foundation

/// One photo of a plant. The label is per photo and shows on the plant card while this photo is on show.
public struct PlantImageDraft: Equatable, Sendable {
    public var storagePath: String
    public var alt: String
    public var label: String

    public init(storagePath: String, alt: String, label: String = "") {
        self.storagePath = storagePath
        self.alt = alt
        self.label = label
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
    public func validate(knownCategoryIds: Set<String>) -> [PlantValidationIssue] {
        var issues: [PlantValidationIssue] = []
        if name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            issues.append(.emptyName)
        }
        if categoryIds.isEmpty {
            issues.append(.noCategory)
        }
        for id in categoryIds where !knownCategoryIds.contains(id) {
            issues.append(.unknownCategory(id))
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
}

public enum PlantValidationIssue: Equatable, Sendable {
    case emptyName
    case noCategory
    case unknownCategory(String)
    case priceNotPositive
    case salePriceNotPositive
    case salePriceNotBelowPrice
    case imageWithoutPath
}
