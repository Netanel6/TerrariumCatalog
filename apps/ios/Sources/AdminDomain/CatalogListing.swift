import Foundation

/// The status tag on a list row.
public enum ItemStatus: Equatable, Sendable {
    case available
    case unavailable
    case onSale

    public var label: String {
        switch self {
        case .available: "זמין"
        case .unavailable: "לא זמין"
        case .onSale: "מבצע"
        }
    }
}

/// Something the website needs that the item does not have yet.
public enum MissingField: Equatable, Sendable {
    case photo
    case price
    case category

    public var label: String {
        switch self {
        case .photo: "תמונה"
        case .price: "מחיר"
        case .category: "קטגוריה"
        }
    }
}

/// What one list row shows. Pure, so the rules are unit-tested.
public struct ItemRowSummary: Equatable, Sendable {
    public let status: ItemStatus
    /// The price the customer pays, or nil when the item has no usable price.
    public let shownPrice: Int?
    /// The struck-through old price, only while on sale.
    public let previousPrice: Int?
    public let missing: [MissingField]
    /// Orange "חסר: …" text when something is missing; otherwise category names, size or "פריט שונות".
    public let meta: String

    public var hasMissing: Bool { !missing.isEmpty }

    public init(record: PlantRecord, kind: CatalogItemKind, categoryNames: [String: String]) {
        let onSale = record.salePrice.map { $0 > 0 && $0 < record.price } ?? false
        status = !record.available ? .unavailable : onSale ? .onSale : .available
        shownPrice = record.price > 0 ? (onSale ? record.salePrice : record.price) : nil
        previousPrice = onSale ? record.price : nil

        var missing: [MissingField] = []
        if record.images.isEmpty { missing.append(.photo) }
        if record.price <= 0 { missing.append(.price) }
        let names = record.categoryIds.compactMap { categoryNames[$0] }
        if kind == .plant && names.isEmpty { missing.append(.category) }
        self.missing = missing

        if !missing.isEmpty {
            meta = "חסר: " + missing.map(\.label).joined(separator: ", ")
        } else if kind == .plant {
            meta = names.joined(separator: " · ")
        } else {
            let size = record.size.trimmingCharacters(in: .whitespacesAndNewlines)
            meta = size.isEmpty ? "פריט שונות" : size
        }
    }
}

/// One filter chip above the plants list.
public struct CategoryChip: Equatable, Sendable, Identifiable {
    /// nil is the "all" chip.
    public let categoryId: String?
    public let name: String
    public let count: Int

    public var id: String { categoryId ?? "" }
    public var label: String { "\(name) \(count)" }
}

/// Filtering, counting and ordering for the plants and misc lists.
public enum CatalogListing {
    /// "All" first, then categories in their order. Categories without plants are left out, as on the site.
    public static func chips(plants: [PlantRecord], categories: [PlantCategory]) -> [CategoryChip] {
        var result = [CategoryChip(categoryId: nil, name: "הכל", count: plants.count)]
        for category in categories.sorted(by: { $0.order < $1.order }) {
            let count = plants.filter { $0.categoryIds.contains(category.id) }.count
            if count > 0 {
                result.append(CategoryChip(categoryId: category.id, name: category.name, count: count))
            }
        }
        return result
    }

    /// Items sorted by name, narrowed by category (nil = all) and by a case-insensitive name search.
    public static func visible(_ items: [PlantRecord], categoryId: String?, query: String) -> [PlantRecord] {
        let trimmed = query.trimmingCharacters(in: .whitespacesAndNewlines)
        return items
            .filter { item in categoryId.map { item.categoryIds.contains($0) } ?? true }
            .filter { item in trimmed.isEmpty || item.name.localizedStandardContains(trimmed) }
            .sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
    }

    /// "N פריטים · N לא זמינים · N במבצע" for the whole list, not the filtered part.
    public static func summary(_ items: [PlantRecord]) -> String {
        let unavailable = items.filter { !$0.available }.count
        let onSale = items.filter { item in item.salePrice.map { $0 > 0 && $0 < item.price } ?? false }.count
        return "\(items.count) פריטים · \(unavailable) לא זמינים · \(onSale) במבצע"
    }

    /// Number of plants in each category, keyed by category id.
    public static func plantCounts(_ plants: [PlantRecord]) -> [String: Int] {
        var counts: [String: Int] = [:]
        for plant in plants {
            for id in Set(plant.categoryIds) { counts[id, default: 0] += 1 }
        }
        return counts
    }
}
