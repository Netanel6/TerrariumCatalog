---
name: terrarium-firebase-data
description: Firestore and Storage data model, security rules, Firebase Hosting deploy and the rule that only the owner writes data. Use when touching plants, categories, siteSettings, misc, Storage images, rules or deploy.
---

# TerrariumCatalog Firebase data (prod `orstinyverse`, dev `orstinyverse-dev`)

Read this before any change to data, rules or hosting. Source of truth in the repo:
- `apps/web/src/feature/plants/domain/Plant.ts` (types), `plant-invariants.ts` (checks)
- `apps/web/firestore.rules`, `apps/web/storage.rules`, `apps/web/firebase.json`
- `apps/web/docs/PROJECT_CONTEXT.md` (content owned in Firestore)

## Environments
- Two projects with the same structure: prod `orstinyverse` (live data) and dev `orstinyverse-dev` (a mirror, copied once from prod on 2026-12-19). Firestore `(default)` is in `europe-west1` in both; the dev Storage bucket is in `US-WEST1` (prod is `europe-west1`). Design and history: `docs/dev/env-separation.md`.
- `apps/web/.firebaserc` has the aliases `dev` and `prod` and no `default`. Always pass `-P dev` or `-P prod`; a deploy without it fails on purpose.
- Rules: `npm run deploy:rules:dev` first, check, then `npm run deploy:rules:prod`. Both projects use the same `firestore.rules` and `storage.rules`.
- Develop and try writes against dev only. Dev has its own Auth users; the `admin` custom claim must be set on each dev user separately (a claim in prod does not carry over).
- Refreshing dev from prod is a manual copy: read prod, write only `orstinyverse-dev`, compare counts and checksums after. There is no refresh script in the repo yet. Never point a copy script at prod as the target.
- Web selects the project with `NEXT_PUBLIC_APP_ENV` (`prod` only when exactly that; default dev). iOS selects it by scheme (`Admin-Dev`, `Admin-Prod`).

## Data model
- `siteSettings/landingPage`: shop WhatsApp number, greetings, catalog title and intro, About photos (`heroImagePaths`) and texts, Pickup options and tips, button labels.
- `plants/{id}`: `name`, `slug` (URL-safe, unique), `categoryIds` (at least one; a plant can be in several), `price` and `salePrice` (whole NIS; sale counts only when lower than price), `available`, `showOnWebsite`, `description`, `size`, `label`, `shareUrl`, `images` (`storagePath`, `alt`, `label`).
- `misc/{id}`: non-plant items, same shape without categories. Not a category.
- `categories/{id}`: `name`, `order` (lower first).
- `slugIndex/{slug}`: admin-only reservation so two plants cannot share a slug.
- `pickup/{id}`: exists but is not used by the site; pickup content lives in `siteSettings/landingPage`.
- Legacy field `categoryId` on old plants: ignore it in new code; `categoryIds` is the field to use.
- Document id is the identity. Two plants can share a name; never key selection by name.

## Rules (current state from the repo)
- Reads are public for the listed collections. Writes need the `admin` custom claim.
- Storage: public read, write only for admin and `image/*` content types. No max size is set yet.
- Any other path is denied.
- Test rules with `npm run test:rules` (emulators) before deploying rules.

## Images
- Store only the Storage path in Firestore (for example `plants/7/1.jpg`). The site builds URLs from it (`domain/image-url.ts`).
- Check that a `storagePath` actually exists in Storage. Some older paths have an odd UUID suffix (noted in iOS admin notes).

## Writes and deploy
- The web app never writes. Writes come from the owner's admin app (iOS, in progress) or from a one-off script in `apps/web/scripts/migration/` (dry run by default, `--apply` to write).
- Use one writer at a time. Project notes say a thread that owns Firestore writes must get the owner's explicit approval on its own decision card before any write.
- Do not write to production data from a test or emulator run. Use dev for any write you want to try.
- Do not put the owner's contact details or the WhatsApp number in new docs or tests. Read them from config.
- Hosting has two projects: prod `orstinyverse` and dev `orstinyverse-dev` (a mirror). A push to `main` deploys to the dev `live` channel only (`.github/workflows/firebase-hosting-merge.yml`). Production is released by hand with `.github/workflows/firebase-hosting-release.yml` (manual start from `main` or a `v*` tag, approved in the `production` environment; it builds with `NEXT_PUBLIC_APP_ENV=prod` and stops if the output holds the dev project id). Pull requests deploy nothing. Details: `docs/dev/env-separation.md`.
- Firebase web API key is public by design. Its HTTP-referrer restriction is a separate Google Cloud step. Notes disagree on whether it is done: `PROJECT_CONTEXT.md` says done on 2026-12-13, while `MEMORY.md` lists it as pending. Verify in Google Cloud Console before relying on it.

## Never
- Do not commit service account keys, `GoogleService-Info.plist` or `.env*` files.
- Do not copy the Admin SDK credentials into the app or the web.
