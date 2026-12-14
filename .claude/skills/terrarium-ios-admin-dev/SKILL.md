---
name: terrarium-ios-admin-dev
description: Build, test and run the iOS admin app in apps/ios (XcodeGen, swift test, simulator build, Firebase sign-in). Use for any change under apps/ios.
---

# iOS admin app (apps/ios)

Scope: `apps/ios`. SwiftUI, iOS 26 deployment target, Swift 6 language mode, Firebase SDK (Auth, Firestore, Storage). Product: the owner's admin app for the same data the website shows (project `orstinyverse`).

Read `apps/ios/AGENTS.md`, `apps/ios/docs/ARCHITECTURE.md` and `apps/ios/docs/FIREBASE.md` first.

## Layout
- `App/`: app target (`StarterApp.swift`, `Admin/` views, `Firebase/` bootstrap, session store, Firestore adapters).
- `Sources/AdminDomain`: plain domain logic (drafts, editor model, slug generator, mapper, validation). Keep it free of Firebase.
- `Sources/CatalogFeature`, `Sources/SettingsFeature`, `Sources/DesignSystem`: shared modules.
- `Tests/`: Swift tests for the packages.
- `project.yml` is the source of truth for the Xcode project. `iOSStarter.xcodeproj` is generated.

## Commands (macOS only; CI pins Xcode 26.3 and XcodeGen 2.49.1)
From `apps/ios`:
1. After any change to `project.yml`: `xcodegen generate`, then commit the regenerated `iOSStarter.xcodeproj`. CI fails if it is out of date.
2. `swift test`
3. `xcodebuild -project iOSStarter.xcodeproj -scheme iOSStarter -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build`

The container is Linux, so `swift test` and `xcodebuild` cannot run there. Say that in the report and name the checks not run. CI workflow: `.github/workflows/ci.yml` (`macos-15`).

## Firebase setup
- `GoogleService-Info.plist` is gitignored and must never be committed. The app skips Firebase configuration when the plist is missing (`FirebaseBootstrap.swift`), so it still launches without it. Add it locally on the Mac only.
- Sign-in is email and password through Firebase Auth. Access for writes is the `admin` custom claim, enforced by Firestore and Storage rules, not by the UI.
- Decision (2026-12-14): the app stays on the `orstinyverse` Firebase project. No separate project.
- The app writes production data. Do not run write paths against production while developing. Use the emulators or read-only screens first.
- Keep `misc` as its own category and keep the legacy `categoryId` field untouched.

## Rules for changes
- Images: resize to about 1600 px and 5 MB before upload (owner's decision).
- No offline saves. A save that fails must show an error, not queue silently.
- Keep Firebase calls in `App/Firebase`. `Sources/AdminDomain` stays pure.
- TestFlight: `.github/workflows/testflight.yml` is manual only and has not been run yet. It needs Apple secrets the owner must add. Do not upload a build without the owner's go-ahead.
