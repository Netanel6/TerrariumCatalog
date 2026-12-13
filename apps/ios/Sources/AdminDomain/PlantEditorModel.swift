import Foundation
import Observation

/// State for one plant (or misc item) being edited. No Firebase import; the writer is injected.
@MainActor
@Observable
public final class PlantEditorModel {
    public var draft: PlantDraft
    public private(set) var isSaving = false
    public private(set) var errorMessage: String?

    public let plantId: String
    private let originalSlug: String?
    private let takenSlugs: Set<String>
    private let knownCategoryIds: Set<String>
    private let writer: any PlantWriting

    /// - Parameters:
    ///   - originalSlug: nil for a new plant. An existing plant keeps its slug when renamed.
    ///   - takenSlugs: every slug in use, so a new plant gets a free one.
    public init(
        plantId: String,
        draft: PlantDraft,
        originalSlug: String?,
        takenSlugs: Set<String>,
        knownCategoryIds: Set<String>,
        writer: any PlantWriting
    ) {
        self.plantId = plantId
        self.draft = draft
        self.originalSlug = originalSlug
        self.takenSlugs = takenSlugs
        self.knownCategoryIds = knownCategoryIds
        self.writer = writer
    }

    /// The slug is never shown. It comes from the name, or from the existing plant.
    public var slug: String {
        if let originalSlug { return originalSlug }
        let base = SlugGenerator.baseSlug(for: draft.name)
        return SlugGenerator.unique(base, taken: takenSlugs)
    }

    public var issues: [PlantValidationIssue] {
        draft.validate(knownCategoryIds: knownCategoryIds)
    }

    public var canSave: Bool {
        issues.isEmpty && !isSaving
    }

    /// Returns true when the write succeeded. On failure the draft stays on screen.
    public func save() async -> Bool {
        guard canSave else { return false }
        isSaving = true
        errorMessage = nil
        defer { isSaving = false }
        do {
            try await writer.write(PlantWrite(id: plantId, slug: slug, previousSlug: originalSlug, draft: draft))
            return true
        } catch {
            errorMessage = "השמירה לא הצליחה. הטיוטה נשארה על המסך, נסה שוב כשיש חיבור."
            return false
        }
    }
}
