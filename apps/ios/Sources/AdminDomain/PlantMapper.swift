import Foundation

/// A plant as stored in Firestore `plants/{id}` (or `misc/{id}` with no categories).
public struct PlantRecord: Equatable, Sendable {
    public let id: String
    public let slug: String
    public let name: String
    public let categoryIds: [String]
    public let price: Int
    public let salePrice: Int?
    public let available: Bool
    public let showOnWebsite: Bool
    public let description: String
    public let size: String
    public let shareUrl: String
    public let images: [PlantImageDraft]

    public init(
        id: String, slug: String, name: String, categoryIds: [String], price: Int, salePrice: Int?,
        available: Bool, showOnWebsite: Bool, description: String, size: String, shareUrl: String,
        images: [PlantImageDraft]
    ) {
        self.id = id
        self.slug = slug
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

    /// The editable copy of this stored item.
    public var draft: PlantDraft {
        PlantDraft(
            name: name, categoryIds: categoryIds, price: price, salePrice: salePrice,
            available: available, showOnWebsite: showOnWebsite, description: description,
            size: size, shareUrl: shareUrl, images: images
        )
    }
}

/// Converts between Firestore field dictionaries and the domain. No Firebase import here, so it can be unit-tested.
public enum PlantMapper {
    public enum MappingError: Error, Equatable {
        case missingField(String)
        case wrongType(String)
    }

    /// Reads a plant document. Falls back to the legacy single `categoryId` when `categoryIds` is absent.
    public static func record(id: String, data: [String: Any]) throws -> PlantRecord {
        let categoryIds: [String]
        if let list = data["categoryIds"] as? [String] {
            categoryIds = list
        } else if let legacy = data["categoryId"] as? String {
            categoryIds = [legacy]
        } else {
            categoryIds = []
        }
        return PlantRecord(
            id: id,
            slug: try text(data, "slug"),
            name: try text(data, "name"),
            categoryIds: categoryIds,
            price: try whole(data, "price"),
            salePrice: try optionalWhole(data, "salePrice"),
            available: (data["available"] as? Bool) ?? false,
            // A missing value means shown, the same as the website (isShownOnWebsite).
            showOnWebsite: (data["showOnWebsite"] as? Bool) ?? true,
            description: (data["description"] as? String) ?? "",
            size: (data["size"] as? String) ?? "",
            shareUrl: (data["shareUrl"] as? String) ?? "",
            images: try images(data["images"])
        )
    }

    /// Fields to write for a validated draft. Optional text is written as "", and a missing sale price as null.
    /// Misc items get no `categoryIds`. The legacy `categoryId` is never written, so a merge keeps it.
    public static func fields(for draft: PlantDraft, slug: String, kind: CatalogItemKind = .plant) -> [String: Any] {
        var data: [String: Any] = [
            "slug": slug,
            "name": draft.name.trimmingCharacters(in: .whitespacesAndNewlines),
            "price": draft.price,
            "available": draft.available,
            "showOnWebsite": draft.showOnWebsite,
            "description": draft.description,
            "size": draft.size,
            "shareUrl": draft.shareUrl,
            "images": draft.images.map { image in
                var entry: [String: Any] = ["storagePath": image.storagePath, "alt": image.alt, "label": image.label]
                // The website treats a missing caption and an empty one the same, so none is written when empty.
                if !image.caption.isEmpty { entry["caption"] = image.caption }
                return entry
            },
        ]
        if kind == .plant {
            data["categoryIds"] = draft.categoryIds
        }
        if let salePrice = draft.salePrice {
            data["salePrice"] = salePrice
        } else {
            data["salePrice"] = NSNull()
        }
        return data
    }

    private static func text(_ data: [String: Any], _ field: String) throws -> String {
        guard let value = data[field] else { throw MappingError.missingField(field) }
        guard let string = value as? String else { throw MappingError.wrongType(field) }
        return string
    }

    private static func whole(_ data: [String: Any], _ field: String) throws -> Int {
        guard let value = data[field] else { throw MappingError.missingField(field) }
        return try number(value, field)
    }

    private static func optionalWhole(_ data: [String: Any], _ field: String) throws -> Int? {
        guard let value = data[field], !(value is NSNull) else { return nil }
        return try number(value, field)
    }

    private static func number(_ value: Any, _ field: String) throws -> Int {
        if let int = value as? Int { return int }
        if let double = value as? Double, double.rounded() == double { return Int(double) }
        throw MappingError.wrongType(field)
    }

    private static func images(_ value: Any?) throws -> [PlantImageDraft] {
        guard let value else { return [] }
        guard let list = value as? [[String: Any]] else { throw MappingError.wrongType("images") }
        return try list.map { item in
            PlantImageDraft(
                storagePath: try text(item, "storagePath"),
                alt: (item["alt"] as? String) ?? "",
                label: (item["label"] as? String) ?? "",
                caption: (item["caption"] as? String) ?? ""
            )
        }
    }
}
