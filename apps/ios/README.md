# iOSStarter

Reusable SwiftUI starter inspired by Netanel6/AndroidStarter and Netanel6/WebStarter.
Native iOS 17+, Swift Observation, NavigationStack, async/await, injected repositories,
removable offline catalog, appearance settings and macOS CI.

## Run on a Mac
Install Xcode 26.3 or later and select its command-line tools. Apps uploaded to App Store
Connect must be built with Xcode 26+ and the iOS 26 SDK. CI pins `/Applications/Xcode_26.3.app`
on macos-15. The Xcode project is committed. After changing project.yml, install XcodeGen (CI pins 2.49.1,
and a newer version may generate a different project), run `xcodegen generate`, and commit the result.
CI fails when the committed project is out of date. To install it: `brew install xcodegen`.

```sh
open iOSStarter.xcodeproj
```

Select the iOSStarter scheme and an installed iPhone simulator, then Run.
For a physical iPhone, set your development team and a unique bundle identifier.
No backend, credentials or signing account is needed for the simulator demo.

## Validate
```sh
swift test
xcodegen generate
xcodebuild -project iOSStarter.xcodeproj -scheme iOSStarter -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
```

## Adopt
Copy the folder excluding .git, .build and generated Xcode projects. From a clean working tree,
run `scripts/rename_app.sh NewName com.company.newname`. It updates the app name, scheme,
bundle identifier and the CI and TestFlight workflows, and leaves package names unchanged.
Review the diff. With xcodegen installed, the script regenerates and stages the project. Replace the catalog feature and this README's
product description. Initialize a new Git repository.

DemoCatalogRepository is wired in StarterApp. To use HTTP, inject RemoteCatalogRepository
with a complete HTTPS endpoint returning an array of {id,title,summary}. Errors never
silently become demo results. There is no production backend or authentication configured.

Firebase is intentionally optional, not installed in this starter. Follow docs/FIREBASE.md
when adopting for the vehicle logbook. No vehicle-specific code is included.

## Validation status
Core tests, XcodeGen generation and the unsigned iOS simulator build passed on macos-15
in [GitHub Actions run 47434853027](https://github.com/Netanel6/iOSStarter/actions/runs/47434853027),
for code commit 34ce5c9. That run used the runner's default Xcode and Homebrew XcodeGen.
For code commit 65f30f2 (Swift 6 language mode, pinned Xcode 26.3, pinned XcodeGen 2.49.1 with
SHA-256 check, RemoteCatalogRepository tests), CI `validate` passed in GitHub Actions runs
[48808531480](https://github.com/Netanel6/iOSStarter/actions/runs/48808531480) and
[48808548812](https://github.com/Netanel6/iOSStarter/actions/runs/48808548812):
swift test, XcodeGen generation and the unsigned simulator build all succeeded. No interactive simulator session, UI automation or physical-device
testing has been performed. Those checks remain necessary before product use.

See docs/ARCHITECTURE.md, docs/FIREBASE.md and AGENTS.md.
