import Foundation
import Observation

/// State for one site section being edited (WhatsApp, catalog, about or pickup). No Firebase import.
/// Saves only this section's fields. The about gallery uploads its new photos first, as plants do.
@MainActor
@Observable
public final class SiteSectionEditorModel {
    public let section: SiteSection
    public var draft: SiteSettingsRecord
    public private(set) var saved: SiteSettingsRecord
    public private(set) var isSaving = false
    public private(set) var errorMessage: String?
    /// Technical detail of the last failed save, for Debug builds.
    public private(set) var errorDetail: String?
    public private(set) var pendingPhotos: [String: Data] = [:]

    /// The about gallery as the photos sheet edits it. Labels are not used (the site has none for about photos).
    public private(set) var photos: [PlantImageDraft]

    /// One stable id per pickup option, in the same order, so rows keep their identity when options move or go.
    public private(set) var pickupRowIDs: [UUID]

    private let writer: any SiteSettingsWriting
    private let uploader: (any ImageUploading)?
    private let imageDeleter: (any ImageDeleting)?
    private let protectedImagePaths: Set<String>
    private let photoFileId: () -> String
    /// Files that could not be deleted from Storage after the last save. Harmless leftovers.
    public private(set) var leftoverFileCount = 0

    public init(
        section: SiteSection,
        settings: SiteSettingsRecord,
        uploader: (any ImageUploading)? = nil,
        imageDeleter: (any ImageDeleting)? = nil,
        protectedImagePaths: Set<String> = [],
        photoFileId: @escaping () -> String = { UUID().uuidString.lowercased() },
        writer: any SiteSettingsWriting
    ) {
        self.section = section
        self.draft = settings
        self.saved = settings
        self.photos = settings.aboutPhotoPaths.map { PlantImageDraft(storagePath: $0, alt: "") }
        self.pickupRowIDs = settings.pickupOptions.map { _ in UUID() }
        self.writer = writer
        self.uploader = uploader
        self.imageDeleter = imageDeleter
        self.protectedImagePaths = protectedImagePaths
        self.photoFileId = photoFileId
    }

    public var changeCount: Int { section.changeCount(from: saved, to: draft) }
    public var hasChanges: Bool { changeCount > 0 }
    public var canSave: Bool { hasChanges && !isSaving }

    // MARK: About gallery

    public var canAddPhoto: Bool { PhotoList.canAdd(to: photos) }

    @discardableResult
    public func addPhoto(jpegData: Data) -> Bool {
        guard canAddPhoto else { return false }
        let path = PhotoPath.makeAbout(fileId: photoFileId())
        pendingPhotos[path] = jpegData
        photos.append(PlantImageDraft(storagePath: path, alt: ""))
        syncPhotos()
        return true
    }

    public func removePhoto(at index: Int) {
        guard photos.indices.contains(index) else { return }
        pendingPhotos[photos[index].storagePath] = nil
        photos = PhotoList.removing(photos, at: index)
        syncPhotos()
    }

    /// The star sets the center card: the site starts the gallery on the first photo.
    public func makePrimaryPhoto(at index: Int) {
        photos = PhotoList.makePrimary(photos, at: index)
        syncPhotos()
    }

    private func syncPhotos() {
        draft.aboutPhotoPaths = photos.map(\.storagePath)
    }

    // MARK: Pickup options

    public func addPickupOption() {
        draft.pickupOptions.append(PickupItem(title: ""))
        pickupRowIDs.append(UUID())
    }

    public func removePickupOption(at index: Int) {
        guard draft.pickupOptions.indices.contains(index) else { return }
        draft.pickupOptions.remove(at: index)
        pickupRowIDs.remove(at: index)
    }

    /// The up arrow in the design.
    public func movePickupOptionUp(at index: Int) {
        guard index > 0, draft.pickupOptions.indices.contains(index) else { return }
        draft.pickupOptions.swapAt(index, index - 1)
        pickupRowIDs.swapAt(index, index - 1)
    }

    // MARK: Save

    /// Returns true when the write succeeded. On failure the draft stays on screen.
    public func save() async -> Bool {
        guard canSave else { return false }
        isSaving = true
        errorMessage = nil
        errorDetail = nil
        defer { isSaving = false }
        let toUpload = photos.compactMap { photo in
            pendingPhotos[photo.storagePath].map { (path: photo.storagePath, data: $0) }
        }
        do {
            if !toUpload.isEmpty {
                guard let uploader else { throw SaveUnavailable() }
                for item in toUpload { try await uploader.upload(jpegData: item.data, to: item.path) }
            }
            try await writer.write(draft, section: section)
            let removed = ImageCleanup.removable(
                old: saved.aboutPhotoPaths, kept: draft.aboutPhotoPaths, protected: protectedImagePaths
            )
            saved = draft
            pendingPhotos = [:]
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

private struct SaveUnavailable: Error {}
