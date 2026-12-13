import Foundation

/// Builds a plant's URL slug from its name. The slug is never shown in the UI.
public enum SlugGenerator {
    /// ASCII letters and digits are kept, lowercased. Every other run of characters becomes one hyphen.
    /// A name with no ASCII letters or digits (for example Hebrew only, or empty) gets "plant-" plus a short suffix.
    public static func baseSlug(for name: String, suffix: () -> String = defaultSuffix) -> String {
        var result = ""
        var needsHyphen = false
        for scalar in name.lowercased().unicodeScalars {
            let value = scalar.value
            let isLetter = value >= 97 && value <= 122
            let isDigit = value >= 48 && value <= 57
            if isLetter || isDigit {
                if needsHyphen && !result.isEmpty { result.append("-") }
                needsHyphen = false
                result.unicodeScalars.append(scalar)
            } else {
                needsHyphen = true
            }
        }
        return result.isEmpty ? "plant-" + suffix() : result
    }

    /// Adds -2, -3 and so on when the base slug is already used.
    public static func unique(_ base: String, taken: Set<String>) -> String {
        guard taken.contains(base) else { return base }
        var number = 2
        while taken.contains("\(base)-\(number)") { number += 1 }
        return "\(base)-\(number)"
    }

    public static func defaultSuffix() -> String {
        String(UUID().uuidString.lowercased().prefix(8))
    }
}
