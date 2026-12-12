import SwiftUI

/// Full-screen message for a failed load, with one retry action.
public struct RetryableErrorView: View {
    private let title: LocalizedStringKey
    private let message: LocalizedStringKey
    private let systemImage: String
    private let retryTitle: LocalizedStringKey
    private let retry: () -> Void

    public init(
        title: LocalizedStringKey,
        message: LocalizedStringKey,
        systemImage: String,
        retryTitle: LocalizedStringKey = "Retry",
        retry: @escaping () -> Void
    ) {
        self.title = title
        self.message = message
        self.systemImage = systemImage
        self.retryTitle = retryTitle
        self.retry = retry
    }

    public var body: some View {
        VStack(spacing: Spacing.medium) {
            ContentUnavailableView(title, systemImage: systemImage, description: Text(message))
            Button(retryTitle, action: retry).buttonStyle(.borderedProminent)
        }
    }
}
