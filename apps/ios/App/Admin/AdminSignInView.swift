import SwiftUI
import AdminDomain

struct AdminSignInView: View {
    let session: AdminSessionStore
    @State private var email = ""
    @State private var password = ""
    /// Read-only catalog: public data, so it can be viewed before signing in.
    @State private var browse = CatalogBrowseModel(reader: FirebaseBootstrap.catalogReader())
    @State private var showCatalog = false

    var body: some View {
        NavigationStack {
            Form {
                if session.status == .unconfigured {
                    Section {
                        Text(AdminNotice.withDetail("Firebase לא מוגדר במכשיר: חסר קובץ GoogleService-Info.plist מתאים באפליקציה.", FirebaseBootstrap.notConfiguredReason))
                    }
                } else {
                    Section {
                        TextField("אימייל", text: $email)
                            .textContentType(.emailAddress)
                            .keyboardType(.emailAddress)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .accessibilityLabel("אימייל")
                        SecureField("סיסמה", text: $password)
                            .textContentType(.password)
                            .accessibilityLabel("סיסמה")
                    }
                    Section {
                        Button {
                            Task { await submit() }
                        } label: {
                            if session.status == .signingIn {
                                ProgressView()
                            } else {
                                Text("כניסה")
                            }
                        }
                        .disabled(!canSubmit)
                    }
                }
                if let message = session.errorMessage {
                    Section {
                        Text(message).foregroundStyle(.red)
                    }
                }
                Section {
                    Button("צפייה בקטלוג (קריאה בלבד)") { showCatalog = true }
                }
            }
            .navigationTitle("כניסה למנהל")
            .environmentBadge()
        }
        // The tabs bring their own navigation stacks, so the catalog opens as a cover, not a push.
        .fullScreenCover(isPresented: $showCatalog) {
            CatalogBrowseView(model: browse, services: FirebaseBootstrap.catalogServices(canEdit: false))
                .overlay(alignment: .topLeading) {
                    Button("סגירה") { showCatalog = false }
                        .buttonStyle(.borderedProminent)
                        .tint(AdminColor.primary)
                        .padding(.horizontal, 16)
                        .padding(.top, 4)
                }
        }
    }

    private var canSubmit: Bool {
        session.status == .signedOut
            && !email.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && !password.isEmpty
    }

    private func submit() async {
        let trimmedEmail = email.trimmingCharacters(in: .whitespacesAndNewlines)
        await session.signIn(email: trimmedEmail, password: password)
        password = ""
    }
}
