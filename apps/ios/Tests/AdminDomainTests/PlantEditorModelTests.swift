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
