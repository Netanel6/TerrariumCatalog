import Foundation

public enum AppearanceMode: String, CaseIterable, Sendable {
    case system
    case light
    case dark
}

/// Stores the appearance choice. Implementations are used from the main actor only.
public protocol AppearanceRepository {
    func load() -> AppearanceMode
    func save(_ mode: AppearanceMode)
}

/// Keeps the existing "appearance" key, so values saved by earlier builds still load.
/// Unknown stored values fall back to the system setting.
public final class UserDefaultsAppearanceRepository: AppearanceRepository {
    private static let key = "appearance"
    private let defaults: UserDefaults

    public init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
    }

    public func load() -> AppearanceMode {
        defaults.string(forKey: Self.key).flatMap(AppearanceMode.init(rawValue:)) ?? .system
    }

    public func save(_ mode: AppearanceMode) {
        defaults.set(mode.rawValue, forKey: Self.key)
    }
}
