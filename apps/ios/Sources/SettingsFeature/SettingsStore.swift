import Observation

/// Settings state for the app. Views read `appearance` and call `setAppearance`.
/// The choice is saved through the repository on every change.
@MainActor @Observable
public final class SettingsStore {
    public private(set) var appearance: AppearanceMode
    private let repository: any AppearanceRepository

    public init(repository: any AppearanceRepository) {
        self.repository = repository
        self.appearance = repository.load()
    }

    public func setAppearance(_ mode: AppearanceMode) {
        appearance = mode
        repository.save(mode)
    }
}
