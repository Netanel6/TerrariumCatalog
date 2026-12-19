import Foundation

/// Writes for categories. Adapters live in the app target and run each call as one batch.
public protocol CategoryWriting: Sendable {
    /// Creates or renames a category (name and order).
    func save(_ category: PlantCategory) async throws
    /// Deletes the category and removes its id from every plant that has it. Plants are not deleted.
    func delete(categoryId: String) async throws
    /// Writes `order` 1...n in the given sequence.
    func reorder(_ orderedIds: [String]) async throws
}

/// Deletes a plant or misc item together with its slug reservation.
public protocol ItemDeleting: Sendable {
    func delete(id: String, kind: CatalogItemKind, slug: String) async throws
}

/// Writes only the fields of one site section (`SiteSettingsMapper.fields`), merged into the settings document,
/// so editing one section never overwrites the others with stale values.
public protocol SiteSettingsWriting: Sendable {
    func write(_ settings: SiteSettingsRecord, section: SiteSection) async throws
}

public enum CategoryEditing {
    /// A new category goes last.
    public static func nextOrder(_ categories: [PlantCategory]) -> Int {
        (categories.map(\.order).max() ?? 0) + 1
    }

    public static func cleanName(_ name: String) -> String {
        name.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    /// Same semantics as SwiftUI's `onMove`: the destination is an index in the list before the move.
    public static func moving(_ ids: [String], fromOffsets source: IndexSet, toOffset destination: Int) -> [String] {
        let moved = source.sorted().compactMap { ids.indices.contains($0) ? ids[$0] : nil }
        var rest = ids.enumerated().filter { !source.contains($0.offset) }.map(\.element)
        let removedBefore = source.filter { $0 < destination }.count
        let insertAt = max(0, min(rest.count, destination - removedBefore))
        rest.insert(contentsOf: moved, at: insertAt)
        return rest
    }

    /// Text of the delete confirmation. `plantCount` is how many plants lose the category.
    public static func deleteWarning(plantCount: Int) -> String {
        plantCount > 0 ? "הקטגוריה תוסר מ-\(plantCount) צמחים. הצמחים עצמם לא יימחקו." : "למחוק את הקטגוריה?"
    }

    public static func info(plantCount: Int, isNew: Bool) -> String {
        if isNew { return "קטגוריה בלי צמחים מוסתרת באתר עד שיוסיפו אליה צמח." }
        if plantCount > 0 { return "\(plantCount) צמחים בקטגוריה. שינוי השם יתעדכן בכולם ובאתר." }
        return "אין צמחים בקטגוריה, לכן היא מוסתרת באתר."
    }
}
