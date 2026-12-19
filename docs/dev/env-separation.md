# Environment separation: dev and prod (two Firebase projects)

Status: done with accepted-unverified items (2026-12-19; see "Final status")

## Brief

- **User:** the owner/developer, who develops the web site and the iOS admin app.
- **Outcome:** two Firebase projects with the same structure:
  - **prod** = the existing project `orstinyverse` (Firestore, Storage, Auth, Hosting `orstinyverse.web.app`). Its data, rules and live site do not change. It is read only for the copy.
  - **dev** = a new project, working id `orstinyverse-dev` (to be checked for availability). It is a **mirror** of prod: same Firestore collections and documents, same Storage paths and files, same rules, same region, its own Auth, Hosting, web app and iOS app. Dev data is a copy taken once, and it can be refreshed later by a script.
- **Why:** today a development run of the iOS admin and every PR preview read and can write to production data. Separate projects isolate data, rules, quotas, billing and keys.
- **MVP:**
  1. Create the dev project, with the same region as prod, and copy prod data and Storage files into it once. Prod is only read.
  2. Web: the Firebase config is selected by environment at build time. Local runs go to dev, and there are no PR preview deployments. A merge to `main` deploys to dev only. Prod is released by an explicit step.
  3. iOS: Dev and Prod build configurations, with a separate plist and bundle ID, and a visible environment marker. Writes are open by default in Dev and closed by default in Prod.
  4. Scripts and deploys always name the target project explicitly.
- **Non-goals:** a staging environment, automatic sync from dev to prod, copying Auth users, App Check, Cloud Functions, changes to the data model.

## Current state (observed in code, `main`, 2026-12-19)

| Area | What exists today | Where |
| --- | --- | --- |
| Web config | `firebaseWebConfig` is hardcoded to `orstinyverse`. `readFirebaseConfig(env)` reads `NEXT_PUBLIC_FIREBASE_*` but is used only in tests | `apps/web/src/core/config/firebase.ts` |
| Web clients | `initializeApp(firebaseWebConfig)` in two places | `core/content/site-content-client.ts`, `feature/plants/data/plant-client.ts` |
| Image URLs | Built from `storageBucket` in the config, so they follow the project automatically | `feature/plants/domain/image-url.ts`, `AboutScreen.tsx` |
| Firebase CLI | `.firebaserc` has only `default: orstinyverse` | `apps/web/.firebaserc` |
| CI | merge to `main` deploys `live` to prod. A PR deploys a preview channel **on prod**, reading prod data. Secret: `FIREBASE_SERVICE_ACCOUNT_ORSTINYVERSE` | `.github/workflows/firebase-hosting-*.yml` |
| Rules tests | emulator with `demo-orstinyverse`, no cloud | `package.json` → `test:rules` |
| Migration script | `PROJECT = 'orstinyverse'` hardcoded | `apps/web/scripts/migration/seed-site-content.mjs` |
| CSP | `connect-src https://*.googleapis.com`, `img-src https://firebasestorage.googleapis.com`: works for both projects | `apps/web/firebase.json` |
| iOS config | one `GoogleService-Info.plist` (gitignored); `FirebaseApp.configure()` with no options | `apps/ios/App/` |
| iOS bundle | `com.netanel6.orstinyverse.admin`, one scheme, writes flag `-AdminWritesEnabled` off by default | `apps/ios/project.yml` |
| iOS hardcoded links | `https://orstinyverse.web.app` in the site screen and the slug preview | `SiteTabView.swift`, `ItemEditorScreen.swift` (iOS branch) |
| Auth | email/password; writes need the `admin` custom claim | `AdminSessionStore.swift`, `firestore.rules`, `storage.rules` |

Note: the iOS admin code (`FirebaseBootstrap`, the editors) is on the `ios-admin-photos-sheet` branch and not yet on `main`. It will be merged at the start of P4, as the owner decided.

## Acceptance criteria

1. **AC1 – dev project:** `orstinyverse-dev` exists in the same region as prod, on Blaze with a budget alert. Firestore, Storage, email/password Auth and Hosting are enabled. A web app and an iOS app (`…admin.dev`) are registered.
2. **AC2 – data mirror:** document counts in `plants`, `misc`, `categories`, `siteSettings`, `slugIndex`, `pickup` match prod at the copy time, and a sample of documents is equal field by field. The Storage file count and sizes match, and a sample of `storagePath` values opens from the dev bucket. Prod's usage shows reads only during the copy.
3. **AC3 – rules:** `firestore.rules` and `storage.rules` deployed to dev are byte-identical to the files in the repo, which are the ones deployed to prod. A user without the `admin` claim cannot write in dev. The dev admin can write.
4. **AC4 – local web:** `npm run dev` and `npm run build` with no environment variable build **dev**. The Network tab shows requests only to `orstinyverse-dev`.
5. **AC5 – web prod release:** prod is built with `NEXT_PUBLIC_APP_ENV=prod` and deployed to `orstinyverse` only by the explicit release step. The live site shows prod data (smoke on `/`, `/catalog`, a plant page, images).
6. **AC6 – merge:** a merge to `main` deploys **only to dev** (live channel). Pull requests deploy nothing. No automatic step touches prod.
7. **AC7 – iOS Dev:** the Dev scheme installs `Admin DEV` (`…admin.dev`), connects to `orstinyverse-dev`, shows a DEV marker, and allows writes without a launch flag.
8. **AC8 – iOS Prod:** the Prod scheme connects to `orstinyverse`, keeps writes closed until `-AdminWritesEnabled YES` is set, and can be installed next to the Dev app.
9. **AC9 – wrong-config guard:** a build or launch whose plist `PROJECT_ID` does not match its environment fails, instead of silently using the other project.
10. **AC10 – scripts:** every script (`seed-site-content.mjs`, the refresh script) requires `--project dev|prod`. A write to prod also requires `--apply`, and the script prints the project id before writing.
11. **AC11 – docs:** README, `terrarium-firebase-data`, `terrarium-ios-admin-dev` and `PROJECT_CONTEXT` describe both projects. Each detail has one owner.

## Design (proposed; finalized in the Design phase)

### Key decisions (ADR-lite)

- **D1 – two Firebase projects (owner decision).** `orstinyverse` = prod (existing). `orstinyverse-dev` = dev, a mirror. Full isolation of data, rules, quotas, billing and keys. Rejected: one project with a Firestore database or Storage bucket per environment. It is less isolated and depends on less common features.
- **D2 – web config selected by `NEXT_PUBLIC_APP_ENV` (`dev` | `prod`, default `dev`).** Two public config constants, committed, with no secrets. The default is `dev`, so a run without the variable never reaches prod. The static export bakes the value in at build time.
- **D3 – iOS build configurations `Debug-Dev`, `Debug-Prod`, `Release-Prod`.** Each one sets `APP_ENV`. Two plists (`GoogleService-Info-Dev.plist`, `GoogleService-Info-Prod.plist`, gitignored). `FirebaseBootstrap` loads the plist for the `APP_ENV` in the bundle with `FirebaseOptions(contentsOfFile:)`.
- **D4 – iOS bundle IDs:** Dev `com.netanel6.orstinyverse.admin.dev`, Prod stays `com.netanel6.orstinyverse.admin`. Two side-by-side apps, and a visible DEV badge.
- **D5 – one-time mirror copy:**
  - Firestore: `gcloud firestore export` from prod (read), then `gcloud firestore import` into dev.
  - Storage: `gcloud storage cp -r` from the prod bucket to the dev bucket. Paths stay identical, so `storagePath` values stay valid.
  - Fallback if export/import is not possible: a read-and-write script with the Admin SDK, for which the target is checked to be `orstinyverse-dev`.
- **D6 – Auth is not copied.** A dev admin account is created, and the `admin` claim is set in dev only, by a one-off script with `--project dev`.
- **D7 – CI, per owner decision:**
  - PR → no deployment (owner decision, D9). Changes are run locally against dev.
  - Merge to `main` → **dev live only**.
  - Prod web: an explicit release job (`workflow_dispatch` or a `v*` tag) that builds with `APP_ENV=prod` and deploys to `orstinyverse`. It uses a GitHub Environment `production` with required reviewers (the owner).
  - Prod iOS: a `Release-Prod` archive for TestFlight, produced by the same explicit release path, with the prod plist from a secret. The upload needs the owner's approval.
- **D8 – refresh dev from prod later** is a script, not a schedule. It is opt-in and has a guard: the target must be `orstinyverse-dev`.
- **D9 – no PR preview deployments (owner decision, 2026-12-19).** Each change is run locally against dev. This removes the need to allow preview hosts in the dev browser key and removes one more path that deploys. `firebase-hosting-pull-request.yml` is deleted.

### Contracts (the parts other code depends on)

**Environment values**

| Name | dev | prod |
| --- | --- | --- |
| Firebase project id | `orstinyverse-dev` | `orstinyverse` |
| Region (Firestore and Storage) | `europe-west1` | `europe-west1` (observed) |
| Web `NEXT_PUBLIC_APP_ENV` | `dev` (also the default) | `prod` |
| Hosting | dev default site (`orstinyverse-dev.web.app`, to be confirmed) | `orstinyverse.web.app` |
| iOS bundle id | `com.netanel6.orstinyverse.admin.dev` | `com.netanel6.orstinyverse.admin` |
| iOS display name | `Admin DEV` | `Admin` |
| iOS plist | `GoogleService-Info-Dev.plist` | `GoogleService-Info-Prod.plist` |
| iOS writes by default | on (no launch flag) | off (needs `-AdminWritesEnabled YES`) |

**Web (`src/core/config/firebase.ts`)**
- `selectFirebaseConfig(env)`: returns `FIREBASE_PROD` only when `env.NEXT_PUBLIC_APP_ENV === 'prod'`. Returns `FIREBASE_DEV` when the value is missing, empty or `dev`. Any other value throws at build time. Fail closed on typos: an unknown value never reaches prod, and `prod` must be written exactly.
- `firebaseWebConfig` stays the export the clients already use, so `site-content-client.ts` and `plant-client.ts` do not change.
- The `readFirebaseConfig(env)` helper is kept for tests. It is not used at runtime.
- Optional DEV banner: shown only when the build is `dev`. Hebrew copy, RTL, placed above the header, and never on prod. It belongs to the design-ui review before it is built.

**iOS (`AppEnvironment`, pure type in `AdminDomain`)**
- Read from the Info.plist key `APP_ENV` (`dev` | `prod`), set per configuration. Any other value is a startup failure in Debug and a non-configured app in Release (fail closed).
- `expectedProjectID`: `orstinyverse-dev` or `orstinyverse`.
- `siteURL`: `https://orstinyverse-dev.web.app` or `https://orstinyverse.web.app` (the dev URL to be confirmed).
- `writesEnabledByDefault`: `true` for dev, `false` for prod.

**iOS bootstrap (`FirebaseBootstrap`)**
1. Read `AppEnvironment` from the bundle.
2. Load the matching plist with `FirebaseOptions(contentsOfFile:)`. A missing plist keeps today's behavior: Firebase is not configured and the catalog reader is nil.
3. Check `options.projectID == expectedProjectID`. On mismatch, **do not configure Firebase**. The admin shows the existing "not configured" state, with the reason in Debug builds. This fails closed, because the risk is a write to the wrong project.
4. `FirebaseApp.configure(options:)`. Writes are allowed only when `writesEnabledByDefault` is true, or the launch argument `AdminWritesEnabled` is `YES`.

**UI spec: DEV badge (iOS)**
- A small capsule with the text `DEV` in the navigation bar, trailing side, on every admin screen in the Dev app. Not shown in Prod.
- Uses an existing design-system token for a caution colour, with contrast checked. The text is not localized (the Latin label is the same in Hebrew and English).
- VoiceOver: "סביבת פיתוח" as the label.

**CI contract**
- `pull_request` → no Firebase workflow. `web-quality.yml` still runs the checks.
- `push main` → `NEXT_PUBLIC_APP_ENV=dev`, dev service account, live channel on `orstinyverse-dev`.
- `release` (manual or `v*` tag) → `NEXT_PUBLIC_APP_ENV=prod`, GitHub Environment `production` with required reviewers, prod service account, deploy to `orstinyverse` live. The job runs `npm run check` before deploying.
- Secrets: `FIREBASE_SERVICE_ACCOUNT_ORSTINYVERSE_DEV`, `FIREBASE_SERVICE_ACCOUNT_ORSTINYVERSE` (prod, only in the release job), and `GOOGLE_SERVICE_INFO_PROD_B64` for the iOS release job.

**Firebase CLI**
- `apps/web/.firebaserc`: `projects: { dev: "orstinyverse-dev", prod: "orstinyverse" }`, with no `default`. Every deploy names `-P dev` or `-P prod`.
- `apps/web/firebase.json`: one file. The rules files are the same for both projects, so the byte-identical check in AC3 is simple.

### Firebase setup (owner does it in the console with a checklist from me)

1. Create `orstinyverse-dev`. Upgrade to Blaze and set a budget alert (for example $5).
2. Choose the **same region as prod** for Firestore. The region cannot be changed later. The owner will decide between US and EU after I check prod's location with `gcloud` (the owner gives approval for that).
3. Enable Storage (default bucket), email/password Auth and Hosting.
4. Register a web app → public config for `FIREBASE_DEV`. Register an iOS app `…admin.dev` → `GoogleService-Info-Dev.plist`.
5. API keys: restrict the dev key to the dev hosting domains and the iOS bundle ID. Check the same for prod (the earlier notes disagree on whether prod's referrer restriction is done).
6. A deploy service account for dev → GitHub secret `FIREBASE_SERVICE_ACCOUNT_ORSTINYVERSE_DEV`. A prod secret is used only by the release job.

### Web (`apps/web`)

- `src/core/config/firebase.ts`: two constants `FIREBASE_DEV` and `FIREBASE_PROD`, and `selectFirebaseConfig(env)`. An unknown value fails the build. `firebaseWebConfig` is the result.
- `site-content-client.ts` and `plant-client.ts` keep `initializeApp(firebaseWebConfig)`. Their behavior does not change.
- Tests (`plant-data.test.ts`): default = dev, prod only when asked, an invalid value fails. The tests that check the `orstinyverse` id move to a fixture.
- `.firebaserc`: `targets` or aliases `dev` → `orstinyverse-dev`, `prod` → `orstinyverse`. Remove `default`, so a deploy without `-P` fails instead of reaching prod.
- `firebase.json`: one file in `apps/web` (not one per environment at the root), so the content does not drift. Environments are selected with `-P dev|prod`.
- `scripts/migration/seed-site-content.mjs`: a required `--project` argument instead of the constant.
- `scripts/e2e.mjs`: check what `live` mode connects to, and make sure it does not read from prod.
- `package.json`: `build:prod` (`NEXT_PUBLIC_APP_ENV=prod next build`), `deploy:rules:dev` and `deploy:rules:prod`.
- `.env.example`: document `NEXT_PUBLIC_APP_ENV`.
- Optional: a visible DEV strip when `APP_ENV=dev`, so a preview is not taken for the live site.

### CI (`.github/workflows`)

- `firebase-hosting-pull-request.yml`: `NEXT_PUBLIC_APP_ENV=dev`, `projectId: orstinyverse-dev`, dev secret.
- `firebase-hosting-merge.yml`: deploys to **dev live** (`NEXT_PUBLIC_APP_ENV=dev`), with the dev project and secret.
- New `firebase-hosting-release.yml`: `workflow_dispatch` or `v*` tag, GitHub Environment `production` with required reviewers. Builds with `NEXT_PUBLIC_APP_ENV=prod` and deploys to `orstinyverse` live. Before deploying, the job checks the built `out/` has the prod bucket and no dev project id (a post-deploy check of the live site was not built).
- `web-quality.yml`: no change (demo mode and emulators).
- Rules deploy stays manual, in order: dev first (`-P dev`), then prod (`-P prod`) after the check.

### iOS (`apps/ios`)

- `project.yml`: `configs: Debug-Dev: debug, Debug-Prod: debug, Release-Prod: release`. Each configuration sets `APP_ENV`, `PRODUCT_BUNDLE_IDENTIFIER` and the display name (`Admin DEV` / `Admin`). Schemes `Admin-Dev` and `Admin-Prod`. Both plists are optional sources.
- `FirebaseBootstrap`: read `APP_ENV` → pick the plist → `FirebaseApp.configure(options:)` → check `options.projectID` against the expected id (AC9). A missing plist keeps today's graceful behavior.
- Write flag: on for Dev, off by default for Prod (the `-AdminWritesEnabled` argument still applies). The `CatalogServices` messages change to match.
- Hardcoded links (`SiteTabView`, `ItemEditorScreen`) → `AppEnvironment.siteURL` (dev or prod).
- DEV badge on the main screen.
- `swift test` covers the environment selection and the URL logic (a small pure type in `AdminDomain`).
- README: where the two plists are kept, since they are not in git.

### Docs and skills

- `terrarium-firebase-data`: two projects, which one is the default, deploy per environment.
- `terrarium-ios-admin-dev`: schemes and plists.
- README and `PROJECT_CONTEXT.md`: one owner for each detail.

## Risks

| # | Risk | Likelihood / impact | Mitigation |
| --- | --- | --- | --- |
| R1 | A dev build connects to prod and writes real data | Low / high (two projects; a wrong config is still possible) | Default = dev on web; AC9 check on iOS; prod writes behind a flag; DEV badge |
| R2 | A prod release is built with dev config, or dev config reaches the live site | Low / high | Explicit `APP_ENV=prod` in the release job only; pre-deploy check of the built output; prod deploy only by manual, reviewed release |
| R3 | An accidental write to prod during the copy | Low / high | Only `export` and `cp` **from** prod; every command with an explicit project id; read-only role on prod if possible |
| R4 | Different Firestore region in dev (cannot be changed) | Low / medium | Check prod's location first, then create dev in the same one |
| R5 | Cost: Blaze in dev, export/import, Storage egress | Low / low | Small data; budget alert; delete export files after the copy |
| R6 | Rules drift between dev and prod | Medium / medium | Deploy from the same files; dev first; the byte-identical check (AC3) |
| R7 | The `admin` claim is missing in dev, so writes fail and look like a bug | High / low | Step in P1 with a script and AC3 |
| R8 | API keys without restrictions | Medium / low | Restrictions on dev; verify prod too |
| R9 | Pull requests are not previewed online, so a reviewer cannot open the change in a browser | Certain / low | Owner decision: run locally against dev; `web-quality.yml` still runs the checks on every PR |
| R10 | Dev data goes stale | Certain / low | Opt-in refresh script with a target guard (D8) |
| R11 | Plists are not in git, so a new machine or CI cannot build iOS | Medium / low | README; the CI secret for the prod plist; the app still launches without a plist |
| R12 | Unmerged iOS work conflicts with P4 | Medium / medium | Merge `ios-admin-photos-sheet` at the start of P4 |
| R13 | Old prod preview channels stay active | Low / low | Delete them after the CI change |
| R14 | Personal data (owner contact, WhatsApp number, customer-facing texts) is copied to a second project | Certain / low | Same access rules; dev is not public data for customers; only the owner has access; no new docs or tests with contact details |
| R15 | The dev Auth admin is the same person as the prod admin, with the same password | Medium / medium | Separate dev account (D6); different password |
| R16 | Mirror copy misses files or documents | Medium / medium | Counts and checksums in AC2 |

## Open questions

1. Project id `orstinyverse-dev`: the read-only `gcloud projects describe` returns "no permission or may not exist", so it does not prove the id is free. The owner checks it in the console when creating the project.
2. Hosting site `orstinyverse-dev.web.app`: confirm it is free when creating the project.

Closed in this design:
- Region: prod Firestore is `europe-west1` (Standard edition) and the prod Storage bucket is `europe-west1` (region type). Dev uses `europe-west1`, so the US/EU question is closed by the facts.
- Prod Storage, read only: 30 files, 46,568,727 bytes (corrected in P1; the earlier "57 files" count came from a listing that included folder and header lines).
- Two projects, dev is a mirror (D1). `main` deploys to dev only (D7). `ios-admin-photos-sheet` is merged at the start of P4.

## Implementation phases (proposed)

- [x] **P0 – provisioning (owner in console + me for steps 6–10, 2026-12-19):** project, Blaze and budget, Firestore in the prod region, Storage, Auth, Hosting, app registrations, key restrictions, CI secret. *Verification:* AC1 (see the verification log for the deviations).
- [ ] **P1 – mirror copy and rules:** export/import, Storage copy, rules deploy to dev, dev admin account and claim. *Verification:* AC2, AC3.
- [x] **P2 – web config and scripts:** `selectFirebaseConfig`, tests, `.firebaserc` targets, `--project` in scripts. *Verification:* `npm run check`, `npm run test:rules`, AC4, AC10, and a browser-pane check that requests go to dev.
- [~] **P3 – CI (written 2026-12-19; not yet proven by a real run):** merge → dev only (no PR previews); the release job for prod with the reviewer gate. *Verification:* AC6 on the first merge to `main`; AC5 on a release you approve.
- [x] **P4 – iOS (code on `main`; signed-in write in Dev not verified):** merge `ios-admin-photos-sheet` first; configurations, schemes, bootstrap with the project check, write flag per environment, links, DEV badge. *Verification:* `swift test`, simulator builds for both schemes, AC7–AC9.
- [x] **P5 – docs and skills (2026-12-19, uncommitted at the time of writing).** *Verification:* AC11, `npm run docs:check`.

## Verification log

- 2026-12-19, P5: updated `README.md` (new Environments section), `apps/web/README.md` (workflow name), `apps/web/docs/PROJECT_CONTEXT.md` and `DECISIONS.md` (two projects, no PR previews), and the skills `terrarium-firebase-data` (owner of project, rules, deploy and release details), `terrarium-ios-admin-dev` (schemes, plists, no iOS CI or TestFlight workflow in this repo) and `terrarium-web-dev-setup`. `npm run docs:check` passes (8 files, 18 links) and prettier is clean on the changed web docs. Not verified: the skills and the root README are not covered by `docs:check`; the claims in them were checked against the repo and the earlier P0 to P4 results by hand.
- 2026-12-19, P3 CI written (not yet run in GitHub Actions): `firebase-hosting-merge.yml` and `firebase-hosting-pull-request.yml` now build with `NEXT_PUBLIC_APP_ENV=dev`, use the dev service account secret and deploy to `orstinyverse-dev` (merge = live channel, PR = preview). New `firebase-hosting-release.yml`: `workflow_dispatch` (from `main`) or `v*` tag, GitHub Environment `production`, runs `npm run check`, then `npm run build:prod`, asserts `out/` has the prod bucket and no `orstinyverse-dev`, and deploys to `orstinyverse` live with the prod secret. The `production` environment was created in the repository with the owner as the required reviewer (self-review allowed, since the owner is the only reviewer). Checked locally on the merged web code: `build:prod` output has 0 files with the dev id and 1 with the prod bucket; a dev build has the dev id. A dev build also still contains the prod config (known), so the dev job asserts only the dev id. **Not done:** the iOS TestFlight release path, and PR previews: later removed by the owner (D9), so the browser key restriction needs no preview hosts.
- 2026-12-19, P2 and P4 status as reported by the fork sessions (not re-run by the main session; the diff stat and commit list were checked):
  - Web (`feature/env-web-53a6c0`, fast-forwarded into **local** `main` at `742f79c`, not pushed): `selectFirebaseConfig`, `.firebaserc` dev/prod without `default`, `seed-site-content.mjs --project`, `build:prod`, `deploy:rules:dev|prod`, `.env.example`. Two things beyond the P2 brief: a DEV banner (`DevBanner.tsx`, which the owner had not yet decided) and macOS fixes to `scripts/copy-starter.mjs`, `scripts/server.mjs` and `tests/scripts/server.test.mjs` (the 8 failing `tests/scripts` tests). Reported: `npm run check` 236/236 plus build, `docs:check`, `test:rules` 17/17, `build:prod` has no dev ids and no banner, dev server requests only to `orstinyverse-dev` (AC4). Not verified by the session: Linux/CI for the scripts tests, the banner on mobile, the `deploy:rules` scripts.
  - iOS: commit `b0f3216` is already on `origin/main`. Reported: `swift test` 95/95, both schemes build and launch, AC9 fails closed. Not verified: a signed-in write in Dev.
- 2026-12-19, P1 mirror copy (owner approved the start of P1). Prod was only read; every write went to `orstinyverse-dev`.
  - Method: a one-off Node script (kept in the session scratchpad, not in the repo) instead of managed export/import, which is the D5 fallback. Reason: export needs a bucket and cross-project IAM for prod's service agent, and the data is small (38 documents). The script reads prod with the owner's `gcloud` token, refuses any `referenceValue` (none found) and only writes to URLs of the dev project. A dry run came first and matched the prod counts.
  - Firestore: prod `plants` 24, `misc` 5, `categories` 7, `siteSettings` 1, `slugIndex` 1, `pickup` 0 (38 documents). All 38 were written to dev and then compared field by field (key order ignored): all collections equal (AC2). The first comparison reported differences only because of map key order; the second, order independent, found none.
  - Storage: `landing/` and `plants/` copied from the prod bucket to the dev bucket (`gcloud storage cp`). 30 of 30 objects match by name, size, crc32c and content type. All 30 `storagePath`-like values found in the documents exist in the dev bucket.
  - Rules (AC3, first part): the rules currently released in prod and in dev, for both Firestore and Storage, are identical to `apps/web/firestore.rules` and `apps/web/storage.rules` (compared through the Firebase Rules API).
  - Dev admin accounts: the owner created two email/password users in the dev console, and I set the custom claim `admin: true` on both through the Identity Toolkit admin API (read back: both `{"admin":true}`), so dev matches prod's two admins. The owner confirmed the second user is an admin like the first. Passwords were not used and are not recorded here. A claim applies to a token only after a fresh sign-in.
  - Not done: a signed-in write test in dev (AC3 second part, AC7). The owner decided no test is needed for now; it stays unverified.
  - Not verified: whether the site renders correctly from dev in a browser (needs a dev build, P2 branch) and that images load by URL from the dev bucket.
- 2026-12-19, P1 step 1 (owner approved the Storage region exception and the start of P1): `firebase deploy --only firestore:rules,storage --project orstinyverse-dev` from `apps/web` on `main`; both rules files compiled and were released to `orstinyverse-dev` only. Anonymous probes against dev: read of `plants` 200, read of an unlisted collection 403, write to `plants/rulesprobe` 403 (the document does not exist afterwards, 404), Storage upload 403. This closes the test-mode exposure. Not yet done: byte-identical comparison with the files deployed to prod (AC3), the dev admin account and claim.
- 2026-12-19, P0 (read-only checks with `gcloud` and `firebase`, then the writes below on `orstinyverse-dev` only; prod was not touched):
  - Verified: project `orstinyverse-dev` is ACTIVE with billing on. Firestore `(default)` is `europe-west1`, Native, Standard. Hosting site `orstinyverse-dev` (`https://orstinyverse-dev.web.app`) exists.
  - **Deviation 1:** the dev Storage bucket `orstinyverse-dev.firebasestorage.app` is in **US-WEST1**, not `europe-west1` as in prod. The bucket location cannot be changed. This does not affect the mirror (paths and files are identical), and it is not a data-residency issue because dev holds a copy of public content. Accepted, to be confirmed by the owner. It only adds a small cross-region copy in P1 (about 47 MB).
  - **Deviation 2 (needs action in P1):** Firestore and Storage were created in **test mode**, which allows open reads and writes for a limited time. Both are empty now. The first step of P1 is to deploy `firestore.rules` and `storage.rules` to dev, before any data is copied.
  - Done by me: web app `web-dev` (`1:696666751191:web:ec2c11c42ea0eda774b092`) and iOS app `Admin DEV` (`1:696666751191:ios:51e36b43efc8fa1374b092`, bundle `com.netanel6.orstinyverse.admin.dev`). The dev iOS plist is saved outside the repo in the session scratchpad and has to be placed (and ignored by git) in P4.
  - Done by me: the dev browser key is limited to `orstinyverse-dev.web.app`, `orstinyverse-dev.firebaseapp.com` and `localhost`. The dev iOS key is limited to the dev bundle id. PR preview hosts are not allowed, and are no longer needed (D9).
  - Done by me: service account `github-deploy-dev` (roles: Firebase Hosting Admin, Cloud Run Viewer, API Keys Viewer, Service Usage Consumer). Its key was stored directly as the GitHub secret `FIREBASE_SERVICE_ACCOUNT_ORSTINYVERSE_DEV` and the local key file was deleted. The key is not in the repo or in this document.
  - Not verified: the budget alert amount (the owner reported 5 USD, not checked from the CLI), Auth Email/Password provider (reported by the owner, not checked), and that the dev service account can deploy (first proven in P3).
- 2026-12-19: plan only. Read: `firebase.ts`, `.firebaserc`, `firebase.json`, the rules, the workflows, `seed-site-content.mjs`, `project.yml`, `FirebaseBootstrap.swift`, `AdminSessionStore.swift`. Nothing was run against Firebase.

## Final status (2026-12-19)

The two-project separation is in place and the dev side is proven. The owner decided to run the remaining checks personally, so the items below are **accepted as unverified**, not verified.

**Proven:** dev project and region; 38 Firestore documents and 30 Storage files equal to prod; identical rules in prod and dev; anonymous write blocked in dev; the live dev site reads dev data with the DEV banner; the iOS Dev app builds, launches, shows the DEV badge and 24 plants; prod and dev web builds hold the expected project ids; a merge to `main` deploys to dev only (first run succeeded; Web quality passed on Linux).

**Accepted as unverified (owner runs these):**
1. First production web release: `firebase-hosting-release.yml` has never run (AC5). Before the first release, run `npm run build:prod` locally and check the live site after the deploy.
2. Signed-in write as admin in dev (AC3 second part, AC7), through the iOS Admin DEV app.
3. iOS Prod with a sign-in: that saving stays off until `-AdminWritesEnabled YES` was derived from code and unit tests, not seen on screen.
4. `deploy:rules:dev` and `deploy:rules:prod` scripts, and the seed script with `--apply`.
5. iOS CI and a TestFlight release path: not built.
6. The mobile view of the DEV banner.

**Open risks:** the two dev admin passwords were sent in a chat and should be changed; the prod browser API key restriction is documented as done but was not re-checked; PR previews were removed on purpose (D9), so pull requests are verified locally only.

**Not run:** the Review phase (`review-code`, `review-e2e`). It was not requested after the owner took over the checks.

## Review findings

(none yet)
