import SwiftUI
import AdminDomain

struct AdminSignInView: View {
    let session: AdminSessionStore
    @State private var email = ""
    @State private var password = ""
    /// Read-only catalog: public data, so it can be viewed before signing in.
    @State private var browse = CatalogBrowseModel(reader: FirebaseBootstrap.catalogReader())

    var body: some View {
        NavigationStack {
            Form {
                if session.status == .unconfigured {
                    Section {
                        Text("Firebase לא מוגדר במכשיר: חסר קובץ GoogleService-Info.plist באפליקציה.")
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
                    NavigationLink("צפייה בקטלוג (קריאה בלבד)") {
                        CatalogBrowseView(model: browse)
                    }
                }
            }
            .navigationTitle("כניסה למנהל")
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
