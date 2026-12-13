// swift-tools-version: 6.2
import PackageDescription

let package = Package(
    name: "StarterCore",
    platforms: [.iOS(.v26), .macOS(.v26)],
    products: [
        .library(name: "CatalogFeature", targets: ["CatalogFeature"]),
        .library(name: "SettingsFeature", targets: ["SettingsFeature"]),
        .library(name: "DesignSystem", targets: ["DesignSystem"]),
        .library(name: "AdminDomain", targets: ["AdminDomain"]),
    ],
    targets: [
        .target(name: "CatalogFeature"),
        .testTarget(name: "CatalogFeatureTests", dependencies: ["CatalogFeature"]),
        .target(name: "SettingsFeature"),
        .testTarget(name: "SettingsFeatureTests", dependencies: ["SettingsFeature"]),
        .target(name: "DesignSystem"),
        .target(name: "AdminDomain"),
        .testTarget(name: "AdminDomainTests", dependencies: ["AdminDomain"]),
    ]
)
