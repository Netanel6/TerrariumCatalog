// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "StarterCore",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [
        .library(name: "CatalogFeature", targets: ["CatalogFeature"]),
        .library(name: "SettingsFeature", targets: ["SettingsFeature"]),
        .library(name: "DesignSystem", targets: ["DesignSystem"]),
    ],
    targets: [
        .target(name: "CatalogFeature"),
        .testTarget(name: "CatalogFeatureTests", dependencies: ["CatalogFeature"]),
        .target(name: "SettingsFeature"),
        .testTarget(name: "SettingsFeatureTests", dependencies: ["SettingsFeature"]),
        .target(name: "DesignSystem"),
    ]
)
