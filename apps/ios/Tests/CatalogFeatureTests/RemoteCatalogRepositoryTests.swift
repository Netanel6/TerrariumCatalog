import XCTest
@testable import CatalogFeature

/// Intercepts requests made by a URLSession configured with this protocol.
/// Tests set `handler` before each request; tests in this class run serially.
final class StubURLProtocol: URLProtocol {
    nonisolated(unsafe) static var handler: ((URLRequest) throws -> (HTTPURLResponse, Data))?
    nonisolated(unsafe) static var lastRequest: URLRequest?

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

    override func startLoading() {
        Self.lastRequest = request
        guard let handler = Self.handler else {
            client?.urlProtocol(self, didFailWithError: URLError(.unsupportedURL))
            return
        }
        do {
            let (response, data) = try handler(request)
            client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
            client?.urlProtocol(self, didLoad: data)
            client?.urlProtocolDidFinishLoading(self)
        } catch {
            client?.urlProtocol(self, didFailWithError: error)
        }
    }

    override func stopLoading() {}
}

final class RemoteCatalogRepositoryTests: XCTestCase {
    private let endpoint = URL(string: "https://example.com/items")!

    override func setUp() {
        super.setUp()
        StubURLProtocol.handler = nil
        StubURLProtocol.lastRequest = nil
    }

    private func makeSession() -> URLSession {
        let configuration = URLSessionConfiguration.ephemeral
        configuration.protocolClasses = [StubURLProtocol.self]
        return URLSession(configuration: configuration)
    }

    private func response(status: Int) -> HTTPURLResponse {
        HTTPURLResponse(url: endpoint, statusCode: status, httpVersion: "HTTP/1.1", headerFields: nil)!
    }

    func testDecodesItemsOnSuccess() async throws {
        let body = Data(#"[{"id":"1","title":"Item","summary":"Details"},{"id":"2","title":"Two","summary":"More"}]"#.utf8)
        StubURLProtocol.handler = { [self] _ in (response(status: 200), body) }
        let repository = try RemoteCatalogRepository(endpoint: endpoint, session: makeSession())

        let items = try await repository.items()

        XCTAssertEqual(items.map(\.id), ["1", "2"])
        XCTAssertEqual(items.first?.title, "Item")
    }

    func testSendsJSONAcceptHeaderAndTimeout() async throws {
        StubURLProtocol.handler = { [self] _ in (response(status: 200), Data("[]".utf8)) }
        let repository = try RemoteCatalogRepository(endpoint: endpoint, session: makeSession())

        _ = try await repository.items()

        let request = try XCTUnwrap(StubURLProtocol.lastRequest)
        XCTAssertEqual(request.url, endpoint)
        XCTAssertEqual(request.value(forHTTPHeaderField: "Accept"), "application/json")
        XCTAssertEqual(request.timeoutInterval, 30)
    }

    func testStatusCodesMapToActionableErrors() async throws {
        let cases: [(Int, CatalogError)] = [
            (401, .unauthorized),
            (403, .unauthorized),
            (404, .notFound),
            (400, .rejected),
            (422, .rejected),
            (500, .server),
            (503, .server),
        ]
        for (status, expected) in cases {
            StubURLProtocol.handler = { [self] _ in (response(status: status), Data()) }
            let repository = try RemoteCatalogRepository(endpoint: endpoint, session: makeSession())

            await assertThrows(expected, status: status) { try await repository.items() }
        }
    }

    func testMalformedJSONMapsToInvalidData() async throws {
        StubURLProtocol.handler = { [self] _ in (response(status: 200), Data("not json".utf8)) }
        let repository = try RemoteCatalogRepository(endpoint: endpoint, session: makeSession())

        await assertThrows(.invalidData) { try await repository.items() }
    }

    func testTransportErrorMapsToNetwork() async throws {
        StubURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let repository = try RemoteCatalogRepository(endpoint: endpoint, session: makeSession())

        await assertThrows(.network) { try await repository.items() }
    }

    func testCancelledRequestPropagatesCancellationNotAnError() async throws {
        StubURLProtocol.handler = { _ in throw URLError(.cancelled) }
        let repository = try RemoteCatalogRepository(endpoint: endpoint, session: makeSession())

        do {
            _ = try await repository.items()
            XCTFail("Expected cancellation to throw")
        } catch is CancellationError {
            // Expected: cancellation is not a user-facing failure.
        } catch {
            XCTFail("Expected CancellationError, got \(error)")
        }
    }

    private func assertThrows(
        _ expected: CatalogError,
        status: Int? = nil,
        file: StaticString = #filePath,
        line: UInt = #line,
        _ operation: () async throws -> [CatalogItem]
    ) async {
        do {
            _ = try await operation()
            XCTFail("Expected \(expected) to be thrown", file: file, line: line)
        } catch let error as CatalogError {
            XCTAssertEqual(error, expected, "status \(status.map(String.init) ?? "-")", file: file, line: line)
        } catch {
            XCTFail("Expected CatalogError.\(expected), got \(error)", file: file, line: line)
        }
    }
}
