---
name: terrarium-firebase-data
description: Firestore and Storage data model, security rules, Firebase Hosting deploy and the rule that only the owner writes data. Use when touching plants, categories, siteSettings, misc, Storage images, rules or deploy.
---

# TerrariumCatalog Firebase data (project orstinyverse)

Read this before any change to data, rules or hosting. Source of truth in the repo:
- `apps/web/src/feature/plants/domain/Plant.ts` (types), `plant-invariants.ts` (checks)
- `apps/web/firestore.rules`, `apps/web/storage.rules`, `apps/web/firebase.json`
- `apps/web/docs/PROJECT_CONTEXT.md` (content owned in Firestore)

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
- Do not write to production data from a test or emulator run.
- Do not put the owner's contact details or the WhatsApp number in new docs or tests. Read them from config.
- Hosting has two projects: prod `orstinyverse` and dev `orstinyverse-dev` (a mirror). A push to `main` deploys to the dev `live` channel only (`.github/workflows/firebase-hosting-merge.yml`). Production is released by hand with `.github/workflows/firebase-hosting-release.yml` (manual start or a `v*` tag, approved in the `production` environment). Pull requests deploy nothing. Details: `docs/dev/env-separation.md`.
- Firebase web API key is public by design. Its HTTP-referrer restriction is a separate Google Cloud step. Notes disagree on whether it is done: `PROJECT_CONTEXT.md` says done on 2026-12-13, while `MEMORY.md` lists it as pending. Verify in Google Cloud Console before relying on it.

## Never
- Do not commit service account keys, `GoogleService-Info.plist` or `.env*` files.
- Do not copy the Admin SDK credentials into the app or the web.
