import Foundation
import Observation

/// State for one plant (or misc item) being edited. No Firebase import; the writer is injected.
@MainActor
@Observable
public final class PlantEditorModel {
    public var draft: PlantDraft
    public private(set) var isSaving = false
    public private(set) var errorMessage: String?
    /// The last saved (or loaded) values. Unsaved changes are counted against it.
    public private(set) var savedDraft: PlantDraft

    public let plantId: String
    public let kind: CatalogItemKind
    private let originalSlug: String?
    private let takenSlugs: Set<String>
    private let knownCategoryIds: Set<String>
    private let slugSuffix: String
    private let writer: any PlantWriting

    /// - Parameters:
    ///   - originalSlug: nil for a new item. An existing item keeps its slug when renamed.
    ///   - takenSlugs: every slug in use, so a new item gets a free one.
    ///   - slugSuffix: used when the name has no ASCII letters or digits. Fixed per editor, so the slug
    ///     shown while typing is the slug that gets saved.
    public init(
        plantId: String,
        kind: CatalogItemKind = .plant,
        draft: PlantDraft,
        originalSlug: String?,
        takenSlugs: Set<String>,
        knownCategoryIds: Set<String>,
        slugSuffix: String = SlugGenerator.defaultSuffix(),
        writer: any PlantWriting
    ) {
        self.plantId = plantId
        self.kind = kind
        self.draft = draft
        self.savedDraft = draft
        self.originalSlug = originalSlug
        self.takenSlugs = takenSlugs
        self.knownCategoryIds = knownCategoryIds
        self.slugSuffix = slugSuffix
        self.writer = writer
    }

    public var isNew: Bool { originalSlug == nil }

    /// The slug comes from the name, or from the existing item.
    public var slug: String {
        if let originalSlug { return originalSlug }
        let base = SlugGenerator.baseSlug(for: draft.name) { slugSuffix }
        return SlugGenerator.unique(base, taken: takenSlugs)
    }

    public var issues: [PlantValidationIssue] {
        draft.validate(knownCategoryIds: knownCategoryIds, kind: kind)
    }

    /// Number of edited fields, as the save bar shows it. Each field counts once; the photo list counts once.
    public var changeCount: Int {
        let old = savedDraft, new = draft
        let fields: [Bool] = [
            old.name != new.name,
            old.price != new.price,
            old.salePrice != new.salePrice,
            old.available != new.available,
            old.showOnWebsite != new.showOnWebsite,
            old.description != new.description,
            old.size != new.size,
            old.shareUrl != new.shareUrl,
            old.categoryIds != new.categoryIds,
            old.images != new.images,
        ]
        return fields.filter { $0 }.count
    }

    public var hasChanges: Bool { changeCount > 0 }

    /// A new item can be saved once it is valid. An existing item also needs a change.
    public var canSave: Bool {
        issues.isEmpty && !isSaving && (isNew || hasChanges)
    }

    /// Returns true when the write succeeded. On failure the draft stays on screen.
    public func save() async -> Bool {
        guard canSave else { return false }
        isSaving = true
        errorMessage = nil
        defer { isSaving = false }
        let toWrite = draft.withGeneratedAlts()
        do {
            try await writer.write(PlantWrite(id: plantId, kind: kind, slug: slug, previousSlug: originalSlug, draft: toWrite))
            draft = toWrite
            savedDraft = toWrite
            return true
        } catch is CancellationError {
            return false
        } catch {
            errorMessage = "השמירה לא הצליחה. הטיוטה נשארה על המסך, נסה שוב כשיש חיבור."
            return false
        }
    }
}
