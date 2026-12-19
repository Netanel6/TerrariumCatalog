import Foundation

/// Which Firebase project this build is meant for. Set per build configuration through the
/// Info.plist key `APP_ENV` (`dev` or `prod`). Anything else is "not configured" (fail closed).
public enum AppEnvironment: String, Sendable, CaseIterable {
    case dev
    case prod

    /// Info.plist key that carries the value.
    public static let infoKey = "APP_ENV"

    /// Reads the raw Info.plist value. Nil for a missing, empty or unknown value, including a wrong
    /// case: `Prod` is not `prod`.
    public init?(infoValue: Any?) {
        guard let raw = infoValue as? String, let value = AppEnvironment(rawValue: raw) else { return nil }
        self = value
    }

    /// The Firebase project id this environment must talk to.
    public var expectedProjectID: String {
        switch self {
        case .dev: "orstinyverse-dev"
        case .prod: "orstinyverse"
        }
    }

    /// Public website of the same project.
    public var siteURL: URL {
        switch self {
        case .dev: URL(string: "https://orstinyverse-dev.web.app")!
        case .prod: URL(string: "https://orstinyverse.web.app")!
        }
    }

    /// Site address without the scheme, for display (for example the slug preview).
    public var siteHost: String {
        siteURL.host() ?? ""
    }

    /// Dev saves without a launch flag. Prod needs `-AdminWritesEnabled YES`.
    public var writesEnabledByDefault: Bool {
        self == .dev
    }

    /// Basename of the Firebase plist for this environment (without `.plist`).
    public var plistResourceName: String {
        switch self {
        case .dev: "GoogleService-Info-Dev"
        case .prod: "GoogleService-Info-Prod"
        }
    }

    /// Saving is allowed when the environment opens it by default, or the launch argument says YES.
    public func writesEnabled(launchArgument: Bool) -> Bool {
        writesEnabledByDefault || launchArgument
    }

    /// Compares the plist's project id with the one this environment expects.
    public func checkProjectID(_ projectID: String?) -> ProjectIDCheck {
        guard let projectID, !projectID.isEmpty else { return .missing(expected: expectedProjectID) }
        return projectID == expectedProjectID
            ? .match
            : .mismatch(expected: expectedProjectID, found: projectID)
    }
}

/// Result of the plist check. Only `.match` allows configuring Firebase.
public enum ProjectIDCheck: Equatable, Sendable {
    case match
    case missing(expected: String)
    case mismatch(expected: String, found: String)

    public var isMatch: Bool { self == .match }

    /// Reason for the "not configured" state. Shown in Debug builds only.
    public var reason: String? {
        switch self {
        case .match: nil
        case .missing(let expected): "plist has no PROJECT_ID (expected \(expected))"
        case .mismatch(let expected, let found): "plist project \(found) does not match \(expected)"
        }
    }
}
