import Foundation
import FirebaseFirestore
import AdminDomain

/// Read-only catalog source for the admin app. Firebase stays in App/Firebase.
/// `Firestore` is documented as thread-safe but is not marked Sendable in the SDK, hence `@unchecked`.
struct FirestoreCatalogReader: AdminCatalogReading, @unchecked Sendable {
    let db: Firestore

    enum ReadError: Error, Equatable {
        case invalidCategory(String)
    }

    func categories() async throws -> [PlantCategory] {
        let snapshot = try await db.collection("categories").order(by: "order").getDocuments()
        return try snapshot.documents.map { document in
            let data = document.data()
            guard let name = data["name"] as? String,
                  let order = (data["order"] as? NSNumber)?.intValue else {
                throw ReadError.invalidCategory(document.documentID)
            }
            return PlantCategory(id: document.documentID, name: name, order: order)
        }
    }

    func plants() async throws -> [PlantRecord] {
        let snapshot = try await db.collection("plants").getDocuments()
        return try snapshot.documents.map { document in
            try PlantMapper.record(id: document.documentID, data: document.data())
        }
    }

    /// Non-plant items. Same field rules as plants.
    func misc() async throws -> [PlantRecord] {
        let snapshot = try await db.collection("misc").getDocuments()
        return try snapshot.documents.map { document in
            try PlantMapper.record(id: document.documentID, data: document.data())
        }
    }

    /// A missing settings document reads as empty settings, as on the website.
    func siteSettings() async throws -> SiteSettingsRecord {
        let snapshot = try await db.collection("siteSettings").document("landingPage").getDocument()
        guard let data = snapshot.data() else { return .empty }
        return SiteSettingsMapper.record(data: data)
    }
}

/// Saves a plant or misc item and its slug reservation in one transaction.
struct FirestorePlantWriter: PlantWriting, @unchecked Sendable {
    let db: Firestore

    static func collection(for kind: CatalogItemKind) -> String {
        switch kind {
        case .plant: "plants"
        case .misc: "misc"
        }
    }

    /// Thrown when another plant already holds the slug.
    enum WriteError: Error, Equatable {
        case slugTaken(String)
    }

    private static let slugTakenDomain = "FirestorePlantWriter.slugTaken"

    func write(_ write: PlantWrite) async throws {
        let plantRef = db.collection(Self.collection(for: write.kind)).document(write.id)
        let slugRef = db.collection("slugIndex").document(write.slug)
        let previousRef = write.previousSlug
            .flatMap { $0 == write.slug ? nil : db.collection("slugIndex").document($0) }
        let fields = PlantMapper.fields(for: write.draft, slug: write.slug, kind: write.kind)

        do {
            _ = try await db.runTransaction { transaction, errorPointer -> Any? in
                do {
                    // Reads come before writes, as Firestore transactions require.
                    let slugSnapshot = try transaction.getDocument(slugRef)
                    if slugSnapshot.exists, slugSnapshot.data()?["plantId"] as? String != write.id {
                        errorPointer?.pointee = NSError(domain: Self.slugTakenDomain, code: 1)
                        return nil
                    }
                    var previousOwned = false
                    if let previousRef {
                        let previousSnapshot = try transaction.getDocument(previousRef)
                        previousOwned = previousSnapshot.exists && previousSnapshot.data()?["plantId"] as? String == write.id
                    }

                    // Merge keeps fields this app does not manage, such as the legacy `categoryId`.
                    transaction.setData(fields, forDocument: plantRef, merge: true)
                    transaction.setData(["plantId": write.id], forDocument: slugRef)
                    if let previousRef, previousOwned {
                        transaction.deleteDocument(previousRef)
                    }
                    return nil
                } catch {
                    errorPointer?.pointee = error as NSError
                    return nil
                }
            }
        } catch let error as NSError where error.domain == Self.slugTakenDomain {
            throw WriteError.slugTaken(write.slug)
        }
    }
}

/// Category writes. Each call is one batch, so a delete never leaves a plant pointing at a missing category.
struct FirestoreCategoryWriter: CategoryWriting, @unchecked Sendable {
    let db: Firestore

    func save(_ category: PlantCategory) async throws {
        // Merge keeps any field this app does not manage.
        try await db.collection("categories").document(category.id)
            .setData(["name": CategoryEditing.cleanName(category.name), "order": category.order], merge: true)
    }

    func delete(categoryId: String) async throws {
        let plants = try await db.collection("plants").whereField("categoryIds", arrayContains: categoryId).getDocuments()
        let batch = db.batch()
        for document in plants.documents {
            batch.updateData(["categoryIds": FieldValue.arrayRemove([categoryId])], forDocument: document.reference)
        }
        batch.deleteDocument(db.collection("categories").document(categoryId))
        try await batch.commit()
    }

    func reorder(_ orderedIds: [String]) async throws {
        let batch = db.batch()
        for (index, id) in orderedIds.enumerated() {
            batch.updateData(["order": index + 1], forDocument: db.collection("categories").document(id))
        }
        try await batch.commit()
    }
}

/// Deletes an item and its slug reservation in one transaction. Storage files are not deleted.
struct FirestoreItemDeleter: ItemDeleting, @unchecked Sendable {
    let db: Firestore

    func delete(id: String, kind: CatalogItemKind, slug: String) async throws {
        let itemRef = db.collection(FirestorePlantWriter.collection(for: kind)).document(id)
        let slugRef = db.collection("slugIndex").document(slug)
        _ = try await db.runTransaction { transaction, errorPointer -> Any? in
            do {
                let slugSnapshot = try transaction.getDocument(slugRef)
                // Only release a slug this item owns.
                if slugSnapshot.exists, slugSnapshot.data()?["plantId"] as? String == id {
                    transaction.deleteDocument(slugRef)
                }
                transaction.deleteDocument(itemRef)
                return nil
            } catch {
                errorPointer?.pointee = error as NSError
                return nil
            }
        }
    }
}

/// Writes one section of `siteSettings/landingPage`, merged, so the other sections stay as they are.
struct FirestoreSiteSettingsWriter: SiteSettingsWriting, @unchecked Sendable {
    let db: Firestore

    func write(_ settings: SiteSettingsRecord, section: SiteSection) async throws {
        let fields = SiteSettingsMapper.fields(for: settings, section: section)
        try await db.collection("siteSettings").document("landingPage").setData(fields, merge: true)
    }
}
