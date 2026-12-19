import Foundation
import Observation

/// State for one plant (or misc item) being edited. No Firebase import; the writer is injected.
@MainActor
@Observable
public final class PlantEditorModel {
    public var draft: PlantDraft
    public private(set) var isSaving = false
    public private(set) var errorMessage: String?
    /// Technical detail of the last failed save, for Debug builds.
    public private(set) var errorDetail: String?
    /// The last saved (or loaded) values. Unsaved changes are counted against it.
    public private(set) var savedDraft: PlantDraft
    /// Resized JPEGs picked in this session, by their future Storage path. Uploaded on save only,
    /// so leaving without saving uploads nothing.
    public private(set) var pendingPhotos: [String: Data] = [:]

    public let plantId: String
    public let kind: CatalogItemKind
    private let originalSlug: String?
    private let takenSlugs: Set<String>
    private let knownCategoryIds: Set<String>
    private let slugSuffix: String
    private let writer: any PlantWriting
    private let uploader: (any ImageUploading)?
    private let imageDeleter: (any ImageDeleting)?
    private let protectedImagePaths: Set<String>
    private let photoFileId: () -> String
    /// Files that could not be deleted from Storage after the last save or delete. They are harmless leftovers.
    public private(set) var leftoverFileCount = 0

    /// - Parameters:
    ///   - originalSlug: nil for a new item. An existing item keeps its slug when renamed.
    ///   - takenSlugs: every slug in use, so a new item gets a free one.
    ///   - slugSuffix: used when the name has no ASCII letters or digits. Fixed per editor, so the slug
    ///     shown while typing is the slug that gets saved.
    ///   - uploader: nil while saving is off; picked photos then stay local.
    ///   - imageDeleter: nil while saving is off. Removes the files of photos taken out of the item.
    ///   - protectedImagePaths: files other items or the about gallery still use; never deleted.
    public init(
        plantId: String,
        kind: CatalogItemKind = .plant,
        draft: PlantDraft,
        originalSlug: String?,
        takenSlugs: Set<String>,
        knownCategoryIds: Set<String>,
        slugSuffix: String = SlugGenerator.defaultSuffix(),
        uploader: (any ImageUploading)? = nil,
        imageDeleter: (any ImageDeleting)? = nil,
        protectedImagePaths: Set<String> = [],
        photoFileId: @escaping () -> String = { UUID().uuidString.lowercased() },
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
        self.uploader = uploader
        self.imageDeleter = imageDeleter
        self.protectedImagePaths = protectedImagePaths
        self.photoFileId = photoFileId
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

    // MARK: Photos

    public var canAddPhoto: Bool { PhotoList.canAdd(to: draft.images) }

    /// Adds a resized JPEG as the last photo. Returns false at the limit.
    @discardableResult
    public func addPhoto(jpegData: Data) -> Bool {
        guard canAddPhoto else { return false }
        let path = PhotoPath.make(kind: kind, itemId: plantId, fileId: photoFileId())
        pendingPhotos[path] = jpegData
        draft.images.append(PlantImageDraft(storagePath: path, alt: "", label: ""))
        return true
    }

    public func removePhoto(at index: Int) {
        guard draft.images.indices.contains(index) else { return }
        pendingPhotos[draft.images[index].storagePath] = nil
        draft.images = PhotoList.removing(draft.images, at: index)
    }

    public func makePrimaryPhoto(at index: Int) {
        draft.images = PhotoList.makePrimary(draft.images, at: index)
    }

    public func setLabel(_ label: String, at index: Int) {
        guard draft.images.indices.contains(index) else { return }
        draft.images[index].label = PhotoList.clampedLabel(label)
    }

    /// Storage files of this item that go away with it (none that another item uses).
    public var storedImagePaths: [String] {
        ImageCleanup.removable(old: savedDraft.images.map(\.storagePath), kept: [], protected: protectedImagePaths)
    }

    /// Call after the item was deleted from the database. Returns how many files could not be deleted.
    @discardableResult
    public func deleteStoredImages() async -> Int {
        guard let imageDeleter else { return 0 }
        leftoverFileCount = await ImageCleanup.delete(storedImagePaths, using: imageDeleter)
        return leftoverFileCount
    }

    // MARK: Save

    /// Returns true when the write succeeded. On failure the draft stays on screen.
    /// New photos are uploaded first; the document is written only after every upload succeeded.
    public func save() async -> Bool {
        guard canSave else { return false }
        isSaving = true
        errorMessage = nil
        errorDetail = nil
        defer { isSaving = false }
        let toWrite = draft.withGeneratedAlts()
        let toUpload = toWrite.images.compactMap { image in
            pendingPhotos[image.storagePath].map { (path: image.storagePath, data: $0) }
        }
        do {
            if !toUpload.isEmpty {
                guard let uploader else { throw PhotoUploadUnavailable() }
                for item in toUpload {
                    try await uploader.upload(jpegData: item.data, to: item.path)
                }
            }
            try await writer.write(PlantWrite(id: plantId, kind: kind, slug: slug, previousSlug: originalSlug, draft: toWrite))
            let removed = ImageCleanup.removable(
                old: savedDraft.images.map(\.storagePath),
                kept: toWrite.images.map(\.storagePath),
                protected: protectedImagePaths
            )
            draft = toWrite
            savedDraft = toWrite
            pendingPhotos = [:]
            // After the document write, so a failed save never loses a photo.
            if let imageDeleter, !removed.isEmpty {
                leftoverFileCount = await ImageCleanup.delete(removed, using: imageDeleter)
            }
            return true
        } catch is CancellationError {
            return false
        } catch {
            errorMessage = "השמירה לא הצליחה. הטיוטה נשארה על המסך, נסה שוב כשיש חיבור."
            errorDetail = ErrorDetail.text(error)
            return false
        }
    }
}

private struct PhotoUploadUnavailable: Error {}
