import UIKit
import AdminDomain

/// Scales a picked photo to about 1600 px on the longer side and at most 5 MB, as a JPEG
/// (owner's decision). Runs off the main thread; the sizing rule itself is `ImageSizing`.
enum ImageResizer {
    /// Nil when the data is not an image or cannot be brought under the size limit.
    nonisolated static func jpegForUpload(from data: Data) -> Data? {
        guard let image = UIImage(data: data) else { return nil }
        let pixelWidth = Int((image.size.width * image.scale).rounded())
        let pixelHeight = Int((image.size.height * image.scale).rounded())
        let fitted = ImageSizing.fittedSize(width: pixelWidth, height: pixelHeight)
        guard fitted.width > 0, fitted.height > 0 else { return nil }

        let size = CGSize(width: fitted.width, height: fitted.height)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        let scaled = UIGraphicsImageRenderer(size: size, format: format).image { context in
            // JPEG has no transparency: a transparent PNG would turn black.
            UIColor.white.setFill()
            context.fill(CGRect(origin: .zero, size: size))
            image.draw(in: CGRect(origin: .zero, size: size))
        }

        var quality: CGFloat = 0.85
        while quality >= 0.3 {
            if let jpeg = scaled.jpegData(compressionQuality: quality), jpeg.count <= ImageSizing.maxBytes {
                return jpeg
            }
            quality -= 0.1
        }
        return nil
    }
}
