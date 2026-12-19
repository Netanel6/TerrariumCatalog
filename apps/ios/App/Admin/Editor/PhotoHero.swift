import SwiftUI
import AdminDomain

/// 300 pt swipeable photo header of the plant, misc and about editors. Tapping it opens the photos sheet;
/// with no photos it shows an "add first photo" button instead.
struct PhotoHero: View {
    let images: [PlantImageDraft]
    let localImages: [String: UIImage]
    let imageURL: (String) -> URL?
    let showLabels: Bool
    let onOpenPhotos: () -> Void

    @State private var index = 0

    var body: some View {
        ZStack(alignment: .bottomTrailing) {
            AdminColor.track
            if images.isEmpty {
                Button(action: onOpenPhotos) {
                    Text("הוספת תמונה ראשונה")
                        .font(AdminFont.bold(15))
                        .foregroundStyle(AdminColor.primary)
                        .padding(.horizontal, 18)
                        .frame(minHeight: 44)
                        .background(AdminColor.card, in: Capsule())
                        .overlay { Capsule().strokeBorder(AdminColor.primary, style: StrokeStyle(lineWidth: 1.5, dash: [5, 4])) }
                }
                .buttonStyle(.plain)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            } else {
                TabView(selection: $index) {
                    ForEach(Array(images.enumerated()), id: \.offset) { position, image in
                        ItemThumbnailFill(url: imageURL(image.storagePath), local: localImages[image.storagePath])
                            .tag(position)
                            .accessibilityLabel("תמונה \(position + 1) מתוך \(images.count)")
                    }
                }
                .tabViewStyle(.page(indexDisplayMode: images.count > 1 ? .always : .never))
                if showLabels, images.indices.contains(index), !images[index].label.isEmpty {
                    Text(images[index].label)
                        .font(AdminFont.bold(13, relativeTo: .footnote))
                        .foregroundStyle(AdminColor.ink)
                        .padding(.horizontal, 12)
                        .padding(.vertical, 6)
                        .background(AdminColor.card.opacity(0.94), in: Capsule())
                        .padding(.trailing, 14)
                        .padding(.bottom, 42)
                }
            }
        }
        .frame(height: 300)
        .clipped()
        // Tapping the photo opens the photos sheet (no separate button, per the design).
        .onTapGesture { if !images.isEmpty { onOpenPhotos() } }
        .accessibilityElement(children: .contain)
        .accessibilityAction(named: "עריכת תמונות", onOpenPhotos)
        .onChange(of: images.count) {
            if index >= images.count { index = max(images.count - 1, 0) }
        }
    }
}
