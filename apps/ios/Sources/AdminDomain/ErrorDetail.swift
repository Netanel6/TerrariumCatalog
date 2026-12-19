import Foundation

/// A short technical description of an error (domain, code, text), for diagnosing a failed write.
/// Contains no document data. The app shows it only in Debug builds.
public enum ErrorDetail {
    public static func text(_ error: Error) -> String {
        let ns = error as NSError
        return "\(ns.domain) \(ns.code): \(ns.localizedDescription)"
    }
}
