import XCTest
@testable import AdminDomain

private struct WriteFailure: Error {}

private actor RecordingWriter: PlantWriting {
    private(set) var writes: [PlantWrite] = []
    var shouldFail = false

    func setShouldFail(_ value: Bool) { shouldFail = value }

    func write(_ write: PlantWrite) async throws {
        if shouldFail { throw WriteFailure() }
        writes.append(write)
    }
}

@MainActor
final class PlantEditorModelTests: XCTestCase {
    private let known: Set<String> = ["orchids"]

    private func draft(_ name: String = "Labisia sp riau", price: Int = 55) -> PlantDraft {
        PlantDraft(name: name, categoryIds: ["orchids"], price: price)
    }

    func testNewPlantGetsSlugFromNameAndAvoidsTakenSlugs() async {
        let writer = RecordingWriter()
        let model = PlantEditorModel(
            plantId: "p1",
            draft: draft("Macodes Petola"),
            originalSlug: nil,
            takenSlugs: ["macodes-petola"],
            knownCategoryIds: known,
            writer: writer
        )
        XCTAssertEqual(model.slug, "macodes-petola-2")
        let saved = await model.save()
        XCTAssertTrue(saved)
        let writes = await writer.writes
        XCTAssertEqual(writes.first?.slug, "macodes-petola-2")
        XCTAssertNil(writes.first?.previousSlug)
    }

    func testRenamingExistingPlantKeepsItsSlug() async {
        let writer = RecordingWriter()
        let model = PlantEditorModel(
            plantId: "p1",
            draft: draft(),
            originalSlug: "labisia-sp-riau",
            takenSlugs: ["labisia-sp-riau"],
            knownCategoryIds: known,
            writer: writer
        )
        model.draft.name = "Completely new name"
        XCTAssertEqual(model.slug, "labisia-sp-riau")
        _ = await model.save()
        let writes = await writer.writes
        XCTAssertEqual(writes.first?.slug, "labisia-sp-riau")
        XCTAssertEqual(writes.first?.previousSlug, "labisia-sp-riau")
    }

    func testInvalidDraftIsNotWritten() async {
        let writer = RecordingWriter()
        let model = PlantEditorModel(
            plantId: "p1",
            draft: draft(price: 0),
            originalSlug: nil,
            takenSlugs: [],
            knownCategoryIds: known,
            writer: writer
        )
        XCTAssertFalse(model.canSave)
        let saved = await model.save()
        XCTAssertFalse(saved)
        let writes = await writer.writes
        XCTAssertTrue(writes.isEmpty)
    }

    func testFailedWriteKeepsDraftAndShowsMessage() async {
        let writer = RecordingWriter()
        await writer.setShouldFail(true)
        let model = PlantEditorModel(
            plantId: "p1",
            draft: draft(),
            originalSlug: nil,
            takenSlugs: [],
            knownCategoryIds: known,
            writer: writer
        )
        let saved = await model.save()
        XCTAssertFalse(saved)
        XCTAssertNotNil(model.errorMessage)
        XCTAssertEqual(model.draft.name, "Labisia sp riau")
        XCTAssertFalse(model.isSaving)
    }

    func testExistingItemNeedsAChangeBeforeSaving() {
        let model = PlantEditorModel(
            plantId: "p1", draft: draft(), originalSlug: "a", takenSlugs: ["a"],
            knownCategoryIds: known, writer: RecordingWriter()
        )
        XCTAssertEqual(model.changeCount, 0)
        XCTAssertFalse(model.canSave)
        model.draft.price = 60
        model.draft.description = "חדש"
        XCTAssertEqual(model.changeCount, 2)
        XCTAssertTrue(model.canSave)
        model.draft.price = 55
        XCTAssertEqual(model.changeCount, 1)
    }

    func testHebrewNameGetsTheSameSlugEveryTime() {
        let model = PlantEditorModel(
            plantId: "p1", draft: draft("בגוניה"), originalSlug: nil, takenSlugs: [],
            knownCategoryIds: known, slugSuffix: "abc12345", writer: RecordingWriter()
        )
        XCTAssertEqual(model.slug, "plant-abc12345")
        XCTAssertEqual(model.slug, model.slug)
    }

    func testMiscSavesWithoutCategoryAndWritesKind() async {
        let writer = RecordingWriter()
        let model = PlantEditorModel(
            plantId: "m1", kind: .misc, draft: PlantDraft(name: "Pot", categoryIds: [], price: 20),
            originalSlug: nil, takenSlugs: [], knownCategoryIds: known, writer: writer
        )
        XCTAssertTrue(model.issues.isEmpty)
        let saved = await model.save()
        XCTAssertTrue(saved)
        let writes = await writer.writes
        XCTAssertEqual(writes.first?.kind, .misc)
    }

    func testSaveWritesGeneratedAltsAndClearsChanges() async {
        let writer = RecordingWriter()
        var start = draft()
        start.images = [PlantImageDraft(storagePath: "plants/p1/a.jpg", alt: "", label: "עלה")]
        let model = PlantEditorModel(
            plantId: "p1", draft: start, originalSlug: "labisia-sp-riau", takenSlugs: [],
            knownCategoryIds: known, writer: writer
        )
        model.draft.name = "Labisia"
        let saved = await model.save()
        XCTAssertTrue(saved)
        let writes = await writer.writes
        XCTAssertEqual(writes.first?.draft.images.first?.alt, "Labisia – עלה")
        XCTAssertEqual(model.changeCount, 0)
    }
}

private actor RecordingUploader: ImageUploading {
    private(set) var uploads: [String] = []
    var shouldFail = false
    func setShouldFail(_ value: Bool) { shouldFail = value }
    func upload(jpegData: Data, to path: String) async throws {
        if shouldFail { throw WriteFailure() }
        uploads.append(path)
    }
}

@MainActor
final class PlantEditorPhotoTests: XCTestCase {
    private func model(writer: RecordingWriter, uploader: RecordingUploader?, ids: [String]) -> PlantEditorModel {
        var remaining = ids
        return PlantEditorModel(
            plantId: "p1",
            draft: PlantDraft(name: "A", categoryIds: ["orchids"], price: 10),
            originalSlug: "a", takenSlugs: [], knownCategoryIds: ["orchids"],
            uploader: uploader, photoFileId: { remaining.removeFirst() }, writer: writer
        )
    }

    func testAddedPhotoGetsPathAndCountsAsChange() {
        let m = model(writer: RecordingWriter(), uploader: nil, ids: ["f1"])
        XCTAssertTrue(m.addPhoto(jpegData: Data([1])))
        XCTAssertEqual(m.draft.images.map(\.storagePath), ["plants/p1/f1.jpg"])
        XCTAssertEqual(m.changeCount, 1)
    }

    func testPhotoLimitIsEight() {
        let m = model(writer: RecordingWriter(), uploader: nil, ids: (0..<9).map { "f\($0)" })
        for _ in 0..<8 { XCTAssertTrue(m.addPhoto(jpegData: Data([1]))) }
        XCTAssertFalse(m.addPhoto(jpegData: Data([1])))
        XCTAssertEqual(m.draft.images.count, 8)
    }

    func testSaveUploadsPendingPhotosBeforeWriting() async {
        let writer = RecordingWriter(), uploader = RecordingUploader()
        let m = model(writer: writer, uploader: uploader, ids: ["f1", "f2"])
        m.addPhoto(jpegData: Data([1]))
        m.addPhoto(jpegData: Data([2]))
        m.removePhoto(at: 1)
        let saved = await m.save()
        XCTAssertTrue(saved)
        let uploads = await uploader.uploads
        XCTAssertEqual(uploads, ["plants/p1/f1.jpg"])
        let writes = await writer.writes
        XCTAssertEqual(writes.first?.draft.images.count, 1)
        XCTAssertTrue(m.pendingPhotos.isEmpty)
    }

    func testFailedUploadWritesNothing() async {
        let writer = RecordingWriter(), uploader = RecordingUploader()
        await uploader.setShouldFail(true)
        let m = model(writer: writer, uploader: uploader, ids: ["f1"])
        m.addPhoto(jpegData: Data([1]))
        let saved = await m.save()
        XCTAssertFalse(saved)
        XCTAssertNotNil(m.errorMessage)
        let writes = await writer.writes
        XCTAssertTrue(writes.isEmpty)
        XCTAssertEqual(m.draft.images.count, 1)
    }

    func testPendingPhotoWithoutUploaderFailsInsteadOfWritingABrokenPath() async {
        let writer = RecordingWriter()
        let m = model(writer: writer, uploader: nil, ids: ["f1"])
        m.addPhoto(jpegData: Data([1]))
        let saved = await m.save()
        XCTAssertFalse(saved)
        let writes = await writer.writes
        XCTAssertTrue(writes.isEmpty)
    }

    func testStarMovesPhotoToFrontAndLabelsAreClamped() {
        let m = model(writer: RecordingWriter(), uploader: nil, ids: ["f1", "f2"])
        m.addPhoto(jpegData: Data([1]))
        m.addPhoto(jpegData: Data([2]))
        m.makePrimaryPhoto(at: 1)
        XCTAssertEqual(m.draft.images.first?.storagePath, "plants/p1/f2.jpg")
        m.setLabel(String(repeating: "א", count: 40), at: 0)
        XCTAssertEqual(m.draft.images[0].label.count, 30)
    }
}

private actor RecordingImageDeleter: ImageDeleting {
    private(set) var deleted: [String] = []
    var shouldFail = false
    func setShouldFail(_ value: Bool) { shouldFail = value }
    func delete(path: String) async throws {
        if shouldFail { throw WriteFailure() }
        deleted.append(path)
    }
}

@MainActor
final class PlantEditorStorageCleanupTests: XCTestCase {
    private func model(writer: RecordingWriter, deleter: RecordingImageDeleter, protected: Set<String> = []) -> PlantEditorModel {
        PlantEditorModel(
            plantId: "p1",
            draft: PlantDraft(
                name: "A", categoryIds: ["orchids"], price: 10,
                images: ["plants/p1/a.jpg", "plants/p1/b.jpg", "shared.jpg"].map { PlantImageDraft(storagePath: $0, alt: "") }
            ),
            originalSlug: "a", takenSlugs: [], knownCategoryIds: ["orchids"],
            imageDeleter: deleter, protectedImagePaths: protected, writer: writer
        )
    }

    func testRemovedPhotoFileIsDeletedAfterTheWrite() async {
        let writer = RecordingWriter(), deleter = RecordingImageDeleter()
        let m = model(writer: writer, deleter: deleter, protected: ["shared.jpg"])
        m.removePhoto(at: 0)
        m.removePhoto(at: 1)
        let saved = await m.save()
        XCTAssertTrue(saved)
        let deleted = await deleter.deleted
        XCTAssertEqual(deleted, ["plants/p1/a.jpg"])
    }

    func testFailedWriteDeletesNoFile() async {
        let writer = RecordingWriter(), deleter = RecordingImageDeleter()
        await writer.setShouldFail(true)
        let m = model(writer: writer, deleter: deleter)
        m.removePhoto(at: 0)
        let saved = await m.save()
        XCTAssertFalse(saved)
        let deleted = await deleter.deleted
        XCTAssertTrue(deleted.isEmpty)
    }

    func testFileDeleteFailureDoesNotFailTheSave() async {
        let writer = RecordingWriter(), deleter = RecordingImageDeleter()
        await deleter.setShouldFail(true)
        let m = model(writer: writer, deleter: deleter)
        m.removePhoto(at: 0)
        let saved = await m.save()
        XCTAssertTrue(saved)
        XCTAssertEqual(m.leftoverFileCount, 1)
        XCTAssertNil(m.errorMessage)
    }

    func testDeletingTheItemRemovesItsOwnFilesOnly() async {
        let writer = RecordingWriter(), deleter = RecordingImageDeleter()
        let m = model(writer: writer, deleter: deleter, protected: ["shared.jpg"])
        let failed = await m.deleteStoredImages()
        XCTAssertEqual(failed, 0)
        let deleted = await deleter.deleted
        XCTAssertEqual(deleted, ["plants/p1/a.jpg", "plants/p1/b.jpg"])
    }
}
