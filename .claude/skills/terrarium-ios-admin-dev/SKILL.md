---
name: terrarium-ios-admin-dev
description: Build, test and run the iOS admin app in apps/ios (XcodeGen, swift test, simulator build, Firebase sign-in). Use for any change under apps/ios.
---

# iOS admin app (apps/ios)

Scope: `apps/ios`. SwiftUI, iOS 26 deployment target, Swift 6 language mode, Firebase SDK (Auth, Firestore, Storage). Product: the owner's admin app for the same data the website shows. Two environments: Dev (`orstinyverse-dev`, scheme `Admin-Dev`) and Prod (`orstinyverse`, scheme `Admin-Prod`).

Read `apps/ios/AGENTS.md`, `apps/ios/docs/ARCHITECTURE.md` and `apps/ios/docs/FIREBASE.md` first.

## Layout
- `App/`: app target (`StarterApp.swift`, `Admin/` views, `Firebase/` bootstrap, session store, Firestore adapters).
- `Sources/AdminDomain`: plain domain logic (drafts, editor model, slug generator, mapper, validation). Keep it free of Firebase.
- `Sources/CatalogFeature`, `Sources/SettingsFeature`, `Sources/DesignSystem`: shared modules.
- `Tests/`: Swift tests for the packages.
- `project.yml` is the source of truth for the Xcode project. `iOSStarter.xcodeproj` is generated.

## Commands (macOS only)
From `apps/ios`:
1. After any change to `project.yml`: `xcodegen generate`, then commit the regenerated `iOSStarter.xcodeproj`.
2. `swift test`
3. `xcodebuild -project iOSStarter.xcodeproj -scheme Admin-Dev -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build`

The container is Linux, so `swift test` and `xcodebuild` cannot run there. Say that in the report and name the checks not run. This repository has no iOS CI workflow yet, so these checks run locally.

## Firebase setup
- Plists are gitignored and must never be committed: `App/GoogleService-Info-Dev.plist` and `App/GoogleService-Info-Prod.plist` (how to get them and the environment table: `apps/ios/README.md`). `FirebaseBootstrap` loads the one matching `APP_ENV` and configures Firebase only when its `PROJECT_ID` equals the expected project; a missing plist, an unknown `APP_ENV` or a mismatch leaves the app "not configured" (fail closed).
- Sign-in is email and password through Firebase Auth. Access for writes is the `admin` custom claim, enforced by Firestore and Storage rules, not by the UI.
- Decision (2026-12-19): two Firebase projects, Dev and Prod, with separate schemes and bundle ids (replaces the 2026-12-14 decision to stay on one project). Saving is on in Dev and off in Prod until `-AdminWritesEnabled YES`.
- Develop and try write paths in Dev. Never tick `-AdminWritesEnabled` on the Prod scheme while developing; use read-only screens there.
- Keep `misc` as its own category and keep the legacy `categoryId` field untouched.

## Rules for changes
- Images: resize to about 1600 px and 5 MB before upload (owner's decision).
- No offline saves. A save that fails must show an error, not queue silently.
- Keep Firebase calls in `App/Firebase`. `Sources/AdminDomain` stays pure.
- TestFlight: there is no TestFlight workflow in this repository yet. A Prod release means a `Release-Prod` archive with the prod plist; do not upload a build without the owner's go-ahead.
