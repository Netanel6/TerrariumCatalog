# TestFlight upload

The `TestFlight upload` workflow builds an archive and uploads it to App Store Connect.
It runs only by hand (`workflow_dispatch`). It has not been run yet.

## What you must provide
1. An Apple Developer Program membership.
2. The Team ID, from the Membership page in the Apple Developer account. Store it as the secret `APPLE_TEAM_ID`.
3. A final bundle identifier. Set it with `scripts/rename_app.sh` (or edit `PRODUCT_BUNDLE_IDENTIFIER` in `project.yml`); the placeholder is `com.example.iosstarter`. Register the same identifier in App Store Connect.
4. An App Store Connect API key with the App Manager or Admin role. Store these as secrets:
   - `ASC_KEY_ID`: the key ID.
   - `ASC_ISSUER_ID`: the issuer ID shown on the Keys page.
   - `ASC_KEY_P8`: the `.p8` file, base64-encoded. For example: `base64 -i AuthKey_XXXX.p8 | pbcopy`. The file can be downloaded only once.
5. An app record in App Store Connect with the same bundle identifier.
6. An app icon, and the answers to the App Privacy and Export Compliance questions.

## What the workflow does
- Checks that the four secrets exist, and stops with a clear message if any is missing.
- Selects Xcode 26.3 and the pinned XcodeGen, as in the normal CI.
- Writes the API key to the path that `xcodebuild` and `altool` expect.
- Runs `xcodebuild archive` with automatic signing through the API key, and sets the build number to the workflow run number.
- Exports an App Store IPA using `ExportOptions.plist`, with the Team ID inserted.
- Uploads the IPA with `xcrun altool --upload-app`.

## Open points
- Automatic signing with an API key depends on Xcode and the account, and has not been tested. The first run is expected to need fixes.
- `altool` is still available in Xcode 26, but Apple may replace it. If the upload step fails, check the current Apple documentation for the transporter tool.
- The workflow does not merge, approve, or publish a build to testers. Testers are assigned in App Store Connect.
