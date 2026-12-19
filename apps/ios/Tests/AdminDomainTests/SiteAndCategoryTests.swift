import XCTest
@testable import AdminDomain

private struct Failure: Error {}

private actor RecordingSiteWriter: SiteSettingsWriting {
    private(set) var writes: [(SiteSettingsRecord, SiteSection)] = []
    var shouldFail = false
    func setShouldFail(_ value: Bool) { shouldFail = value }
    func write(_ settings: SiteSettingsRecord, section: SiteSection) async throws {
        if shouldFail { throw Failure() }
        writes.append((settings, section))
    }
}

private actor SiteUploader: ImageUploading {
    private(set) var paths: [String] = []
    func upload(jpegData: Data, to path: String) async throws { paths.append(path) }
}

@MainActor
final class SiteSectionEditorModelTests: XCTestCase {
    private func model(_ section: SiteSection, settings: SiteSettingsRecord = .empty, writer: RecordingSiteWriter = RecordingSiteWriter(), uploader: SiteUploader? = nil, ids: [String] = []) -> SiteEditorFixture {
        SiteEditorFixture(model: SiteSectionEditorModel(section: section, settings: settings, uploader: uploader, photoFileId: { ids.first ?? "f" }, writer: writer), writer: writer)
    }

    func testChangesAreCountedPerSectionOnly() {
        let m = model(.catalog).model
        XCTAssertFalse(m.canSave)
        m.draft.catalogTitle = "כותרת"
        m.draft.whatsappPhoneNumber = "050"
        XCTAssertEqual(m.changeCount, 1)
        XCTAssertTrue(m.canSave)
    }

    func testSaveWritesTheSectionAndClearsChanges() async {
        let pair = model(.whatsapp)
        pair.model.draft.whatsappPhoneNumber = "050-0000000"
        let saved = await pair.model.save()
        XCTAssertTrue(saved)
        let writes = await pair.writer.writes
        XCTAssertEqual(writes.first?.1, .whatsapp)
        XCTAssertEqual(pair.model.changeCount, 0)
    }

    func testFailedSaveKeepsDraft() async {
        let pair = model(.catalog)
        await pair.writer.setShouldFail(true)
        pair.model.draft.catalogTitle = "x"
        let saved = await pair.model.save()
        XCTAssertFalse(saved)
        XCTAssertNotNil(pair.model.errorMessage)
        XCTAssertEqual(pair.model.draft.catalogTitle, "x")
    }

    func testPickupOptionsAddMoveAndRemove() {
        let m = model(.pickup, settings: SiteSettingsRecord(
            catalogTitle: "", catalogIntro: "", orderGreeting: "", whatsappPhoneNumber: "", whatsappGreeting: "",
            pickupTitle: "", pickupOptionsTitle: "", pickupOptions: [PickupItem(title: "א", icon: "pin"), PickupItem(title: "ב")],
            goodToKnowTitle: "", goodToKnow: [], pickupCallButton: ""
        )).model
        m.movePickupOptionUp(at: 1)
        XCTAssertEqual(m.draft.pickupOptions.map(\.title), ["ב", "א"])
        XCTAssertEqual(m.draft.pickupOptions[1].icon, "pin")
        m.addPickupOption()
        XCTAssertEqual(m.draft.pickupOptions.count, 3)
        XCTAssertEqual(m.pickupRowIDs.count, 3)
        let firstId = m.pickupRowIDs[0]
        m.removePickupOption(at: 2)
        XCTAssertEqual(m.pickupRowIDs.count, 2)
        XCTAssertEqual(m.pickupRowIDs[0], firstId)
        m.movePickupOptionUp(at: 0)
        XCTAssertEqual(m.draft.pickupOptions.map(\.title), ["ב", "א"])
    }

    func testAboutPhotosUploadBeforeWriteAndUpdatePaths() async {
        let uploader = SiteUploader()
        let pair = model(.about, uploader: uploader, ids: ["f1"])
        XCTAssertTrue(pair.model.addPhoto(jpegData: Data([1])))
        XCTAssertEqual(pair.model.draft.aboutPhotoPaths, ["about/f1.jpg"])
        let saved = await pair.model.save()
        XCTAssertTrue(saved)
        let paths = await uploader.paths
        XCTAssertEqual(paths, ["about/f1.jpg"])
        let writes = await pair.writer.writes
        XCTAssertEqual(writes.first?.0.aboutPhotoPaths, ["about/f1.jpg"])
    }

    func testFieldsWriteOnlyTheSectionKeysTrimmedAndDropUntitledOptions() {
        var settings = SiteSettingsRecord.empty
        settings.pickupTitle = "  איסוף "
        settings.pickupOptions = [PickupItem(title: " א ", subtitle: " ב ", icon: "pin"), PickupItem(title: "  ")]
        let fields = SiteSettingsMapper.fields(for: settings, section: .pickup)
        XCTAssertEqual(Set(fields.keys), ["pickupTitle", "pickupOptions"])
        XCTAssertEqual(fields["pickupTitle"] as? String, "איסוף")
        let options = fields["pickupOptions"] as? [[String: Any]]
        XCTAssertEqual(options?.count, 1)
        XCTAssertEqual(options?.first?["title"] as? String, "א")
        XCTAssertEqual(Set(SiteSettingsMapper.fields(for: settings, section: .about).keys),
                       ["aboutText", "aboutCallText", "aboutCallButton", "aboutCatalogButton", "heroImagePaths"])
    }

    func testWhatsAppLinkMatchesTheSite() {
        XCTAssertEqual(WhatsAppPreview.link(phone: "050-1234567"), "wa.me/972501234567")
        XCTAssertEqual(WhatsAppPreview.link(phone: "+972 50 123 4567"), "wa.me/972501234567")
        XCTAssertNil(WhatsAppPreview.link(phone: "  "))
        XCTAssertTrue(WhatsAppPreview.orderMessage(greeting: "שלום").hasPrefix("שלום\n•"))
    }
}

/// A model plus the writer it records into, so tests can read the writes.
@MainActor
private struct SiteEditorFixture {
    let model: SiteSectionEditorModel
    let writer: RecordingSiteWriter
}

final class CategoryEditingTests: XCTestCase {
    func testNextOrderGoesLast() {
        XCTAssertEqual(CategoryEditing.nextOrder([]), 1)
        XCTAssertEqual(CategoryEditing.nextOrder([PlantCategory(id: "a", name: "A", order: 4), PlantCategory(id: "b", name: "B", order: 2)]), 5)
    }

    func testMovingFollowsOnMoveSemantics() {
        let ids = ["a", "b", "c", "d"]
        XCTAssertEqual(CategoryEditing.moving(ids, fromOffsets: [0], toOffset: 3), ["b", "c", "a", "d"])
        XCTAssertEqual(CategoryEditing.moving(ids, fromOffsets: [3], toOffset: 0), ["d", "a", "b", "c"])
        XCTAssertEqual(CategoryEditing.moving(ids, fromOffsets: [1], toOffset: 4), ["a", "c", "d", "b"])
        XCTAssertEqual(CategoryEditing.moving(ids, fromOffsets: [1], toOffset: 1), ids)
    }

    func testTexts() {
        XCTAssertEqual(CategoryEditing.deleteWarning(plantCount: 3), "הקטגוריה תוסר מ-3 צמחים. הצמחים עצמם לא יימחקו.")
        XCTAssertEqual(CategoryEditing.deleteWarning(plantCount: 0), "למחוק את הקטגוריה?")
        XCTAssertEqual(CategoryEditing.cleanName("  סחלבים "), "סחלבים")
    }
}

@MainActor
final class DeletionQueueTests: XCTestCase {
    private let entry = DeletionQueue.Entry(id: "p1", name: "A", kind: .plant, slug: "a")

    private final class Log { var performed: [String] = []; var committed = 0; var fail = false }

    private func queue(_ log: Log, window: @escaping @Sendable () async throws -> Void) -> DeletionQueue {
        DeletionQueue(
            sleep: window,
            perform: { entry in
                if log.fail { throw Failure() }
                log.performed.append(entry.id)
            },
            onCommitted: { log.committed += 1 }
        )
    }

    func testItemIsHiddenAtOnceAndDeletedAfterTheWindow() async {
        let log = Log()
        let q = queue(log) { }
        q.request(entry)
        XCTAssertTrue(q.hiddenIds.contains("p1"))
        XCTAssertEqual(q.toast, entry)
        XCTAssertTrue(log.performed.isEmpty)
        await q.settled()
        XCTAssertEqual(log.performed, ["p1"])
        XCTAssertEqual(log.committed, 1)
        XCTAssertTrue(q.hiddenIds.isEmpty)
        XCTAssertNil(q.toast)
    }

    func testUndoInsideTheWindowDeletesNothing() async {
        let log = Log()
        let q = queue(log) { try await Task.sleep(for: .seconds(60)) }
        q.request(entry)
        q.undo()
        await q.settled()
        XCTAssertTrue(q.hiddenIds.isEmpty)
        XCTAssertNil(q.toast)
        XCTAssertTrue(log.performed.isEmpty)
    }

    func testFailedDeleteShowsTheItemAgainWithAnError() async {
        let log = Log()
        log.fail = true
        let q = queue(log) { }
        q.request(entry)
        await q.settled()
        XCTAssertTrue(q.hiddenIds.isEmpty)
        XCTAssertNotNil(q.errorMessage)
        XCTAssertEqual(log.committed, 0)
    }
}
