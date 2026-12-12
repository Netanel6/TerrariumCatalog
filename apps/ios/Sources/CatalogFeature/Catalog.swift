import Foundation

public struct CatalogItem: Identifiable, Codable, Hashable, Sendable {
    public let id: String
    public let title: String
    public let summary: String
    public init(id: String, title: String, summary: String) {
        self.id = id; self.title = title; self.summary = summary
    }
}

public protocol CatalogRepository: Sendable {
    func items() async throws -> [CatalogItem]
}

public struct DemoCatalogRepository: CatalogRepository {
    public init() {}
    public func items() async throws -> [CatalogItem] {
        [CatalogItem(id: "1", title: "Notebook", summary: "An offline sample item."),
         CatalogItem(id: "2", title: "Camera", summary: "Replace this feature with your product.")]
    }
}

/// Configuration error for a remote endpoint. Never produced by loading items.
public enum APIError: Error, Equatable { case insecureURL }

/// Actionable load failures. Presentation decides the wording; raw transport
/// details and decoding errors stay inside the repository.
public enum CatalogError: Error, Equatable, Sendable {
    case network
    case unauthorized
    case notFound
    case rejected
    case server
    case invalidData
    case unknown
}

public struct RemoteCatalogRepository: CatalogRepository {
    private let endpoint: URL
    private let session: URLSession
    public init(endpoint: URL, session: URLSession = .shared) throws {
        guard endpoint.scheme == "https", endpoint.host != nil,
              endpoint.user == nil, endpoint.password == nil else { throw APIError.insecureURL }
        self.endpoint = endpoint; self.session = session
    }
    public func items() async throws -> [CatalogItem] {
        var request = URLRequest(url: endpoint)
        request.timeoutInterval = 30
        request.setValue("application/json", forHTTPHeaderField: "Accept")

        let result: (Data, URLResponse)
        do {
            result = try await session.data(for: request)
        } catch is CancellationError {
            throw CancellationError()
        } catch let error as URLError where error.code == .cancelled {
            throw CancellationError()
        } catch {
            throw CatalogError.network
        }
        let (data, response) = result

        guard let http = response as? HTTPURLResponse else { throw CatalogError.server }
        switch http.statusCode {
        case 200..<300: break
        case 401, 403: throw CatalogError.unauthorized
        case 404: throw CatalogError.notFound
        case 400..<500: throw CatalogError.rejected
        default: throw CatalogError.server
        }

        do {
            return try JSONDecoder().decode([CatalogItem].self, from: data)
        } catch {
            throw CatalogError.invalidData
        }
    }
}
