import SwiftUI
import PhotosUI
import AdminDomain

/// Photos of one plant, misc item or the about gallery: label (not for about), star (primary / center),
/// delete, add. Up to 8 photos. Picked photos are resized right away and kept on the device; the owner
/// of the sheet uploads them on save. The sheet holds no model: the editor passes its photos and actions.
struct PhotosSheet: View {
    let images: [PlantImageDraft]
    let showLabels: Bool
    let canAdd: Bool
    let hint: String
    @Binding var localImages: [String: UIImage]
    let imageURL: (String) -> URL?
    let setLabel: (Int, String) -> Void
    let makePrimary: (Int) -> Void
    let remove: (Int) -> Void
    /// Adds a resized JPEG. Returns false when the photo could not be added.
    let add: (Data) -> Bool
    /// The newest photo's path, to key its preview.
    let lastPath: () -> String?

    @Environment(\.dismiss) private var dismiss
    @State private var pickerItems: [PhotosPickerItem] = []
    @State private var isLoading = false
    @State private var failedCount = 0

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Text("תמונות").font(AdminFont.bold(22, relativeTo: .title2))
                Spacer()
                Button("סיום") { dismiss() }
                    .font(AdminFont.bold(17))
                    .foregroundStyle(AdminColor.primary)
                    .frame(minWidth: 44, minHeight: 44)
            }
            .padding(.horizontal, 20)
            .padding(.top, 12)

            ScrollView {
                VStack(spacing: 0) {
                    ForEach(Array(images.enumerated()), id: \.element.storagePath) { index, image in
                        PhotoRow(
                            image: image, isPrimary: index == 0, showLabel: showLabels,
                            imageURL: imageURL, local: localImages[image.storagePath],
                            setLabel: { setLabel(index, $0) },
                            makePrimary: { withAnimation { makePrimary(index) } },
                            remove: {
                                localImages[image.storagePath] = nil
                                withAnimation { remove(index) }
                            }
                        )
                        Divider().overlay(AdminColor.separator)
                    }
                    addButton.padding(.top, 10)
                    if failedCount > 0 {
                        Text(failedCount == 1 ? "לא הצלחנו לקרוא תמונה אחת." : "לא הצלחנו לקרוא \(failedCount) תמונות.")
                            .font(AdminFont.bold(13, relativeTo: .footnote))
                            .foregroundStyle(AdminColor.destructive)
                            .padding(.top, 8)
                    }
                    Text(hint)
                        .font(AdminFont.regular(13, relativeTo: .footnote))
                        .foregroundStyle(AdminColor.moss)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(.top, 14)
                }
                .padding(.horizontal, 20)
                .padding(.bottom, 24)
            }
        }
        .environment(\.font, AdminFont.regular(16))
        .onChange(of: pickerItems) {
            let items = pickerItems
            guard !items.isEmpty else { return }
            pickerItems = []
            Task { await addPicked(items) }
        }
    }

    private var addButton: some View {
        PhotosPicker(
            selection: $pickerItems,
            maxSelectionCount: max(PhotoList.maxPhotos - images.count, 1),
            matching: .images
        ) {
            HStack(spacing: 8) {
                if isLoading { ProgressView() } else { Image(systemName: "plus") }
                Text("הוספת תמונה").font(AdminFont.bold(16))
            }
            .foregroundStyle(AdminColor.primary)
            .frame(maxWidth: .infinity, minHeight: 52)
            .overlay {
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .strokeBorder(AdminColor.moss, style: StrokeStyle(lineWidth: 1.5, dash: [6, 4]))
            }
            .contentShape(Rectangle())
        }
        .disabled(!canAdd || isLoading)
        .opacity(canAdd ? 1 : 0.4)
    }

    private func addPicked(_ items: [PhotosPickerItem]) async {
        isLoading = true
        failedCount = 0
        defer { isLoading = false }
        for item in items {
            guard canAdd else { break }
            guard let data = try? await item.loadTransferable(type: Data.self),
                  let jpeg = await Task.detached(priority: .userInitiated, operation: { ImageResizer.jpegForUpload(from: data) }).value,
                  let preview = UIImage(data: jpeg),
                  add(jpeg),
                  let path = lastPath() else {
                failedCount += 1
                continue
            }
            localImages[path] = preview
        }
    }
}

private struct PhotoRow: View {
    let image: PlantImageDraft
    let isPrimary: Bool
    let showLabel: Bool
    let imageURL: (String) -> URL?
    let local: UIImage?
    let setLabel: (String) -> Void
    let makePrimary: () -> Void
    let remove: () -> Void

    @State private var label: String

    init(
        image: PlantImageDraft, isPrimary: Bool, showLabel: Bool, imageURL: @escaping (String) -> URL?, local: UIImage?,
        setLabel: @escaping (String) -> Void, makePrimary: @escaping () -> Void, remove: @escaping () -> Void
    ) {
        self.image = image
        self.isPrimary = isPrimary
        self.showLabel = showLabel
        self.imageURL = imageURL
        self.local = local
        self.setLabel = setLabel
        self.makePrimary = makePrimary
        self.remove = remove
        _label = State(initialValue: image.label)
    }

    var body: some View {
        HStack(spacing: 8) {
            ItemThumbnailFill(url: imageURL(image.storagePath), local: local)
                .frame(width: 60, height: 60)
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                .accessibilityHidden(true)

            if showLabel {
                VStack(alignment: .leading, spacing: 2) {
                    Text("תווית")
                        .font(AdminFont.regular(11, relativeTo: .caption2))
                        .foregroundStyle(AdminColor.moss)
                    TextField("למשל: פרח, עלה", text: $label)
                        .font(AdminFont.regular(16))
                        .onChange(of: label) {
                            let clamped = PhotoList.clampedLabel(label)
                            if clamped != label { label = clamped }
                            setLabel(clamped)
                        }
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 6)
                .adminCard(radius: 12)
            } else {
                Text(isPrimary ? "במרכז הגלריה" : "")
                    .font(AdminFont.regular(14, relativeTo: .subheadline))
                    .foregroundStyle(AdminColor.moss)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }

            Button(action: makePrimary) {
                Image(systemName: isPrimary ? "star.fill" : "star")
                    .font(.system(size: 22))
                    .foregroundStyle(isPrimary ? Color(red: 0xC2 / 255, green: 0x8A / 255, blue: 0x1D / 255) : Color(red: 0x8A / 255, green: 0x96 / 255, blue: 0x80 / 255))
                    .frame(width: 44, height: 44)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(isPrimary ? "תמונה ראשית" : "הגדרה כתמונה ראשית")
            .accessibilityAddTraits(isPrimary ? .isSelected : [])

            Button(action: remove) {
                Image(systemName: "trash")
                    .font(.system(size: 18))
                    .foregroundStyle(AdminColor.destructive)
                    .frame(width: 44, height: 44)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("מחיקת תמונה")
        }
        .padding(.vertical, 8)
    }
}
