import XCTest
@testable import AdminDomain

final class SlugGeneratorTests: XCTestCase {
    func testLatinNameBecomesLowercaseHyphenated() {
        XCTAssertEqual(SlugGenerator.baseSlug(for: "Labisia sp riau"), "labisia-sp-riau")
    }

    func testPunctuationAndRepeatedSpacesCollapse() {
        XCTAssertEqual(SlugGenerator.baseSlug(for: "  Ludisia   Spiderman!! "), "ludisia-spiderman")
    }

    func testHebrewOnlyNameUsesPlantPrefixAndSuffix() {
        XCTAssertEqual(SlugGenerator.baseSlug(for: "סחלב", suffix: { "abc12345" }), "plant-abc12345")
    }

    func testEmptyNameUsesPlantPrefix() {
        XCTAssertEqual(SlugGenerator.baseSlug(for: "   ", suffix: { "00000001" }), "plant-00000001")
    }

    func testMixedNameKeepsOnlyAsciiParts() {
        XCTAssertEqual(SlugGenerator.baseSlug(for: "סחלב Ludisia 2", suffix: { "x" }), "ludisia-2")
    }

    func testCollisionAddsNumber() {
        XCTAssertEqual(SlugGenerator.unique("macodes-petola", taken: []), "macodes-petola")
        XCTAssertEqual(SlugGenerator.unique("macodes-petola", taken: ["macodes-petola"]), "macodes-petola-2")
        XCTAssertEqual(
            SlugGenerator.unique("macodes-petola", taken: ["macodes-petola", "macodes-petola-2"]),
            "macodes-petola-3"
        )
    }
}
