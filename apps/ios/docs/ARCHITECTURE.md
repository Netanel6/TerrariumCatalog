# Architecture
App owns composition, navigation and settings. CatalogView owns presentation and a
MainActor Observable store, CatalogStore. State is loading, loaded, empty or failed(CatalogError). Views send intents; they never set state.
The store receives a repository and exposes read-only state. A superseded load never
overwrites a newer result. No global service locator and no credentials in views.

StarterCore is a local Swift package with feature targets: CatalogFeature (catalog store, repository contract, errors), SettingsFeature (appearance settings), and DesignSystem (spacing and shared views). Each feature has a test target.
Demo and URLSession adapters implement the same contract. Data flows repository -> store
-> view; user actions are sent to the store as intents. Navigation uses typed Hashable values.

As real features arrive, move App files into feature directories. Add use cases only for
actual orchestration. Do not reproduce Android-specific frameworks in Swift.

Native fonts support Dynamic Type; semantic colors follow appearance; leading alignment
follows layout direction. Hebrew localization, full RTL/device testing, auth, offline
write queues, camera/OCR, upload handling and UI automation are not implemented yet.

Test strategy: core contract unit tests, simulator compile in CI, then add store and UI
behavior tests as product workflows are implemented. CI runner/tool versions should be
pinned after the first successful build establishes a verified baseline.

## Admin app (App/Admin)
Four tabs (plants, misc, categories, site) read one `CatalogSnapshot` through `CatalogBrowseModel`.
List rules (status tag, missing fields, chips, summary, site row status) live in `AdminDomain`
(`CatalogListing`, `SiteSection`) and are unit-tested. Plants and misc share one editor on
`PlantEditorModel`; `CatalogItemKind` picks the collection and skips category checks for misc.
Screens get Firebase only through `CatalogServices`, built in `App/Firebase/FirebaseBootstrap.swift`.
Saving is off unless the app is launched with `-AdminWritesEnabled YES`; without it the editor
validates but never writes. Theme (palette, Arial) is in `App/Admin/Theme`.
