import Foundation

/// Everything one save needs. `previousSlug` is nil for a new item.
/// `kind` picks the collection: `plants` or `misc`.
public struct PlantWrite: Equatable, Sendable {
    public let id: String
    public let kind: CatalogItemKind
    public let slug: String
    public let previousSlug: String?
    public let draft: PlantDraft

    public init(id: String, kind: CatalogItemKind = .plant, slug: String, previousSlug: String?, draft: PlantDraft) {
        self.id = id
        self.kind = kind
        self.slug = slug
        self.previousSlug = previousSlug
        self.draft = draft
    }
}

/// Saves one plant or misc item and its slug reservation together. The adapter must do both in one
/// transaction, must fail when another item already holds the slug, and must keep fields it does not
/// manage (for example the legacy `categoryId`).
public protocol PlantWriting: Sendable {
    func write(_ write: PlantWrite) async throws
}
