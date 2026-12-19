import Foundation

/// Everything the read-only admin screens show, loaded in one step.
public struct CatalogSnapshot: Equatable, Sendable {
    public let categories: [PlantCategory]
    public let plants: [PlantRecord]
    public let misc: [PlantRecord]
    public let settings: SiteSettingsRecord

    public init(categories: [PlantCategory], plants: [PlantRecord], misc: [PlantRecord], settings: SiteSettingsRecord) {
        self.categories = categories
        self.plants = plants
        self.misc = misc
        self.settings = settings
    }

    /// True when there are no plants, misc items or categories. Site settings alone do not count as catalog content.
    public var isEmpty: Bool {
        categories.isEmpty && plants.isEmpty && misc.isEmpty
    }

    /// Storage paths used by plants and misc items, except the item with `excludedItemId`, plus the about gallery.
    /// A file in this set must not be deleted from Storage.
    public func imagePathsInUse(excludingItemId excludedItemId: String?) -> Set<String> {
        var paths = Set(settings.aboutPhotoPaths)
        for item in plants + misc where item.id != excludedItemId {
            paths.formUnion(item.images.map(\.storagePath))
        }
        return paths
    }

    /// Storage paths used by plants and misc items only. Protects them when the about gallery removes a photo.
    public var itemImagePaths: Set<String> {
        var paths = Set<String>()
        for item in plants + misc { paths.formUnion(item.images.map(\.storagePath)) }
        return paths
    }

    /// Reads all four sources in parallel. Any failure throws, so the screen never shows a partial catalog.
    public static func load(from reader: any AdminCatalogReading) async throws -> CatalogSnapshot {
        async let categories = reader.categories()
        async let plants = reader.plants()
        async let misc = reader.misc()
        async let settings = reader.siteSettings()
        return try await CatalogSnapshot(
            categories: categories,
            plants: plants,
            misc: misc,
            settings: settings
        )
    }
}

/// One section of the plants list. A plant in two categories appears in both sections.
public struct PlantGroup: Equatable, Sendable, Identifiable {
    /// `nil` for plants whose categories are all unknown or missing.
    public let category: PlantCategory?
    public let plants: [PlantRecord]

    public var id: String { category?.id ?? "" }

    public init(category: PlantCategory?, plants: [PlantRecord]) {
        self.category = category
        self.plants = plants
    }
}

public enum PlantGrouping {
    /// Sections follow the category order. Plants inside a section are sorted by name.
    /// Empty sections are left out. Plants with no known category come last.
    public static func groups(plants: [PlantRecord], categories: [PlantCategory]) -> [PlantGroup] {
        let known = Set(categories.map(\.id))
        let sorted = categories.sorted { $0.order < $1.order }

        func byName(_ a: PlantRecord, _ b: PlantRecord) -> Bool {
            a.name.localizedStandardCompare(b.name) == .orderedAscending
        }

        var result: [PlantGroup] = []
        for category in sorted {
            let members = plants.filter { $0.categoryIds.contains(category.id) }.sorted(by: byName)
            if !members.isEmpty {
                result.append(PlantGroup(category: category, plants: members))
            }
        }
        let uncategorized = plants
            .filter { plant in !plant.categoryIds.contains { known.contains($0) } }
            .sorted(by: byName)
        if !uncategorized.isEmpty {
            result.append(PlantGroup(category: nil, plants: uncategorized))
        }
        return result
    }
}
