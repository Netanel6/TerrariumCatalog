import SwiftUI

/// Floating save bar at the bottom of every editor: change count or error on the left, save button on the right.
struct EditorSaveBar: View {
    let label: String
    let isEnabled: Bool
    let isSaving: Bool
    let action: () -> Void

    var body: some View {
        HStack(spacing: 10) {
            Text(label)
                .font(AdminFont.regular(15))
                .foregroundStyle(AdminColor.sage)
                .lineLimit(3)
                .minimumScaleFactor(0.7)
                .frame(maxWidth: .infinity, alignment: .leading)
            Button(action: action) {
                Group {
                    if isSaving {
                        ProgressView().tint(AdminColor.ink)
                    } else {
                        Text("שמירה").font(AdminFont.bold(16))
                    }
                }
                .foregroundStyle(isEnabled ? AdminColor.ink : AdminColor.sage.opacity(0.6))
                .padding(.horizontal, 22)
                .frame(minHeight: 44)
                .background(isEnabled ? AdminColor.sage : AdminColor.moss, in: Capsule())
            }
            .buttonStyle(.plain)
            .disabled(!isEnabled)
        }
        .padding(.leading, 20)
        .padding(.trailing, 8)
        .frame(minHeight: 60)
        .background(AdminColor.ink, in: RoundedRectangle(cornerRadius: 30, style: .continuous))
        .shadow(color: AdminColor.ink.opacity(0.3), radius: 15, y: 10)
        .padding(.horizontal, 16)
        .padding(.bottom, 8)
        .accessibilityElement(children: .contain)
    }
}

/// Dark pill at the top of the screen: a short message, with an optional action such as undo.
struct ToastBar: View {
    let text: String
    var actionTitle: String?
    var action: (() -> Void)?

    var body: some View {
        HStack(spacing: 10) {
            Image(systemName: "checkmark")
                .font(.system(size: 13, weight: .heavy))
                .foregroundStyle(Color(red: 0xB9 / 255, green: 0xD2 / 255, blue: 0xAD / 255))
            Text(text)
                .font(AdminFont.bold(14, relativeTo: .footnote))
                .foregroundStyle(AdminColor.paper)
                .lineLimit(3)
                .minimumScaleFactor(0.8)
            if let actionTitle, let action {
                Button(action: action) {
                    Text(actionTitle)
                        .font(AdminFont.bold(13, relativeTo: .footnote))
                        .foregroundStyle(AdminColor.ink)
                        .padding(.horizontal, 12)
                        .frame(minHeight: 32)
                        .background(AdminColor.paper, in: Capsule())
                }
                .buttonStyle(.plain)
            }
        }
        .padding(.leading, 16)
        .padding(.trailing, actionTitle == nil ? 16 : 6)
        .padding(.vertical, 6)
        .frame(minHeight: 44)
        .background(AdminColor.ink, in: Capsule())
        .shadow(color: AdminColor.ink.opacity(0.3), radius: 12, y: 8)
        .accessibilityElement(children: .combine)
    }
}

extension View {
    /// The same "leave without saving?" dialog on every editor (design/HANDOFF.md).
    func leaveDialog(isPresented: Binding<Bool>, onLeave: @escaping () -> Void) -> some View {
        confirmationDialog("לצאת בלי לשמור?", isPresented: isPresented, titleVisibility: .visible) {
            Button("יציאה בלי לשמור", role: .destructive, action: onLeave)
            Button("המשך עריכה", role: .cancel) {}
        } message: {
            Text("השינויים שעשית לא יישמרו ולא יעלו לאתר.")
        }
    }

    /// Overlay a toast at the top. Hidden while `toast` is nil.
    func toast(_ toast: ToastBar?) -> some View {
        overlay(alignment: .top) {
            if let toast {
                toast.padding(.top, 8).transition(.move(edge: .top).combined(with: .opacity))
            }
        }
        .animation(.easeOut(duration: 0.2), value: toast != nil)
    }
}
