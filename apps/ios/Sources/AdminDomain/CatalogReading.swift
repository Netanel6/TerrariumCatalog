import Foundation

/// A category as the admin edits it. Lower `order` comes first, as on the site.
public struct PlantCategory: Equatable, Sendable, Identifiable {
    public let id: String
    public var name: String
    public var order: Int

    public init(id: String, name: String, order: Int) {
        self.id = id
        self.name = name
        self.order = order
    }
}

/// Reads the catalog for the admin app. Read-only. The Firestore adapter lives in the app target, not here.
public protocol AdminCatalogReading: Sendable {
    func categories() async throws -> [PlantCategory]
    func plants() async throws -> [PlantRecord]
    func misc() async throws -> [PlantRecord]
    func siteSettings() async throws -> SiteSettingsRecord
}
