import Foundation

/// Rules for the photo list of a plant, misc item or the about gallery.
public enum PhotoList {
    public static let maxPhotos = 8
    public static let maxLabelLength = 30

    public static func canAdd(to images: [PlantImageDraft]) -> Bool {
        images.count < maxPhotos
    }

    /// The star: moves a photo to the front. The first photo is the one on the row, the card and the page.
    public static func makePrimary(_ images: [PlantImageDraft], at index: Int) -> [PlantImageDraft] {
        guard images.indices.contains(index), index != 0 else { return images }
        var result = images
        result.insert(result.remove(at: index), at: 0)
        return result
    }

    public static func removing(_ images: [PlantImageDraft], at index: Int) -> [PlantImageDraft] {
        guard images.indices.contains(index) else { return images }
        var result = images
        result.remove(at: index)
        return result
    }

    /// Labels are short: the website shows them on the card.
    public static func clampedLabel(_ label: String) -> String {
        String(label.prefix(maxLabelLength))
    }
}

/// How a picked photo is scaled before upload (owner's decision: about 1600 px and 5 MB).
public enum ImageSizing {
    public static let maxSide = 1600
    public static let maxBytes = 5 * 1024 * 1024

    /// Pixel size that fits `maxSide` on the longer side. Never enlarges a smaller image.
    public static func fittedSize(width: Int, height: Int, maxSide: Int = ImageSizing.maxSide) -> (width: Int, height: Int) {
        guard width > 0, height > 0 else { return (0, 0) }
        let longest = max(width, height)
        guard longest > maxSide else { return (width, height) }
        let scale = Double(maxSide) / Double(longest)
        return (max(1, Int((Double(width) * scale).rounded())), max(1, Int((Double(height) * scale).rounded())))
    }
}

/// Storage path of a new photo. One folder per item, a random file name.
public enum PhotoPath {
    public static func make(kind: CatalogItemKind, itemId: String, fileId: String) -> String {
        let folder = kind == .plant ? "plants" : "misc"
        return "\(folder)/\(itemId)/\(fileId).jpg"
    }

    /// The about gallery is one list for the whole site, so no item folder.
    public static func makeAbout(fileId: String) -> String {
        "about/\(fileId).jpg"
    }
}

/// Deletes one file from Firebase Storage. A file that is already gone counts as deleted.
public protocol ImageDeleting: Sendable {
    func delete(path: String) async throws
}

/// Removing a photo or an item also removes its file from Storage, but only after the database write
/// succeeded, and never a file another item or the about gallery still uses.
public enum ImageCleanup {
    /// Paths in `old` that are no longer `kept` and not `protected`. Empty paths and repeats are dropped.
    public static func removable(old: [String], kept: [String], protected: Set<String>) -> [String] {
        let keep = Set(kept).union(protected)
        var seen = Set<String>()
        return old.filter { path in
            !path.trimmingCharacters(in: .whitespaces).isEmpty && !keep.contains(path) && seen.insert(path).inserted
        }
    }

    /// Deletes each path and returns how many failed. Never throws: a leftover file is harmless, and the
    /// database change it follows has already succeeded.
    public static func delete(_ paths: [String], using deleter: any ImageDeleting) async -> Int {
        var failed = 0
        for path in paths {
            do { try await deleter.delete(path: path) } catch { failed += 1 }
        }
        return failed
    }
}

/// Uploads one JPEG to Firebase Storage. The adapter lives in the app target.
/// Called only on save, never while a photo is picked.
public protocol ImageUploading: Sendable {
    func upload(jpegData: Data, to path: String) async throws
}
