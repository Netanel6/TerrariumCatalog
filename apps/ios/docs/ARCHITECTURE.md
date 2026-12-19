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

Photos: the editor's photos sheet (`PhotosSheet`) lists, labels, stars and deletes photos; picks come from
`PhotosPicker`, are resized by `ImageResizer` (about 1600 px, at most 5 MB, JPEG; the rule is
`ImageSizing` in AdminDomain) and stay on the device. They upload to Storage only on save, through
`ImageUploading` (adapter in `App/Firebase`), before the document write, so a failed upload writes
nothing. Deleting a photo does not delete the Storage file yet.

Writes (all off unless launched with `-AdminWritesEnabled YES`, all behind protocols in `AdminDomain`):
`PlantWriting` (plants and misc, merge), `ItemDeleting` (item + its slug in one transaction),
`CategoryWriting` (save, delete with removal from plants, reorder; each one batch), `SiteSettingsWriting`
(one section's fields, merged, so editing one section never overwrites the others), `ImageUploading`.
Deleting an item is hidden at once and sent to Firestore after a 4 s undo window (`DeletionQueue`).
Site sections edit through `SiteSectionEditorModel`; the pickup editor writes title and options only.
Storage cleanup: a photo taken out of an item or the about gallery, and the photos of a deleted item, are
deleted from Storage after the database change succeeded (`ImageCleanup`, `ImageDeleting`). A file another
item or the about gallery still uses is never deleted; a file that is already gone counts as deleted; a file
that cannot be deleted is only a leftover and does not fail the save. This needs the delete rule in
`apps/web/storage.rules`, which must be deployed by the owner before it works.
Not built: drag-to-reorder for plants and misc (no `order` field; owner's decision). Category deletion is
switched off in the UI (`CategorySheet.deletionEnabled`) until legacy plants with only `categoryId` are handled.

