# Terrarium catalog site: project context

## Purpose

Hebrew, RTL catalog site for "Or's TinyVerse", a terrarium plant shop. Visitors browse
plants, choose some, and send the list to the shop on WhatsApp. The owner edits content
in Firestore; the site reads it in the browser.

## Current state (2026-12-13)

- Prod is live at `https://orstinyverse.web.app` and is released by hand. A merge to `main` deploys only the dev site `https://orstinyverse-dev.web.app` (project `orstinyverse-dev`, a mirror of prod). Details: the `terrarium-firebase-data` skill.
- Merged on `main`: the shell and routes, the catalog, selection bar and order sheet,
  plant detail with a live Firestore read, the About and Pickup pages read from settings,
  the header vines, and the order greeting from settings.
- Latest merges: PR 19 (About and Pickup from settings), PR 20 (header), PR 21 (order
  greeting), PR 22 (cart shows the struck-through regular price), PR 24 (every WhatsApp link
  is built from `whatsappPhoneNumber`; general links carry `whatsappGreeting`; About shows three
  cards at rest).
- The `salePrice` field exists on all 24 plants, set to null (no sale). The owner fills
  it in the Firestore console.
- Unused settings fields were removed (13 fields). The backup is in the owner's Mac
  backups folder, not in the repository.

## Stack and layout

- Next.js 16 static export (`output: 'export'`), React 19, TypeScript strict.
- Firebase: Firestore (`orstinyverse` in prod, `orstinyverse-dev` in dev, chosen by `NEXT_PUBLIC_APP_ENV` in `src/core/config/firebase.ts`; default dev) for plants, categories and `siteSettings/landingPage`;
  Storage for plant and About photos. The browser reads only; writes are done by the owner
  or by one-off scripts in `scripts/migration`.
- Layout: `src/app` (routes), `src/core` (config, content, design system, network),
  `src/feature/*` (about, pickup, plants, selection, shell, vines). Import rules are
  checked by `scripts/check-boundaries.mjs`.
- Hosting: `firebase.json` serves `out/`; `/catalog/**` rewrites to `/catalog/_shell.html`.

## Content owned in Firestore

- `siteSettings/landingPage`: `whatsappPhoneNumber` (the one shop number; every WhatsApp link
  is built from it), `whatsappGreeting` (prefilled text of the general links), `orderGreeting`
  (opening line of the order message), catalog title and intro, About photos (`heroImagePaths`)
  and texts, Pickup options and tips, call-button labels.
- `plants`: name, slug, categoryId, price, salePrice (null = no sale), available,
  showOnWebsite, description, size, label, shareUrl, images (storagePath and alt).
- `categories`: name and order.

Text still in code (by decision): page titles in metadata, navigation labels, footer,
loading and error messages, button labels in the cart, the order-link wording of the
selection UI, and the WhatsApp floating button label.

## Quality gates

- `npm run check`: typecheck, lint with import boundaries, format, contrast, tests, build.
- CI on `main` after PR 22: `validate` and the deploy succeeded (184 tests locally).
- Browser smoke on the built site (Chromium, 390 and 1280): `dir=rtl`, `lang=he`, no
  horizontal overflow, no page errors on `/`, `/about`, `/catalog`, `/pickup`.
- Not yet verified: WebKit and Firefox runs, and a real-device pass.

## Open items

- Real-device check on iPhone Safari and Android Chrome (owner).
- The first-open catalog error reported in production did not reproduce in 12 scripted runs.
- The prod Firebase browser key is restricted to the site, its PR previews and localhost (done 2026-12-13); PR previews no longer exist. The dev browser key is restricted to the dev site and localhost.
  To undo: `gcloud services api-keys update <key-id> --project=orstinyverse --clear-browser-restrictions`.
