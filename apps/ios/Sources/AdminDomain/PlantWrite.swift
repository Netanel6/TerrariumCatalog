import Foundation

/// Everything one save needs. `previousSlug` is nil for a new plant.
public struct PlantWrite: Equatable, Sendable {
    public let id: String
    public let slug: String
    public let previousSlug: String?
    public let draft: PlantDraft

    public init(id: String, slug: String, previousSlug: String?, draft: PlantDraft) {
        self.id = id
        self.slug = slug
        self.previousSlug = previousSlug
        self.draft = draft
    }
}

/// Saves one plant and its slug reservation together. The adapter must do both in one transaction,
/// and must fail when another plant already holds the slug.
public protocol PlantWriting: Sendable {
    func write(_ write: PlantWrite) async throws
}
