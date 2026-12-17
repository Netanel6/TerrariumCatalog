import XCTest
@testable import AdminDomain

final class AdminAccessTests: XCTestCase {
    func testTrueAdminClaimGrantsAccess() {
        XCTAssertTrue(AdminAccess.isAdmin(claims: ["admin": true]))
    }

    func testMissingClaimDeniesAccess() {
        XCTAssertFalse(AdminAccess.isAdmin(claims: [:]))
    }

    func testFalseClaimDeniesAccess() {
        XCTAssertFalse(AdminAccess.isAdmin(claims: ["admin": false]))
    }

    func testNonBooleanClaimDeniesAccess() {
        XCTAssertFalse(AdminAccess.isAdmin(claims: ["admin": "true"]))
        XCTAssertFalse(AdminAccess.isAdmin(claims: ["admin": 1]))
    }
}
