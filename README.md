# TerrariumCatalog

Or's TinyVerse: a catalog for small terrarium plants, with a public website and an iOS admin app for managing its content.

**Live site:** https://orstinyverse.web.app

## What is in this repo

- **Web catalog** (`apps/web`): a Next.js and TypeScript site built as a static export and hosted on Firebase Hosting. Visitors browse the plant catalog, select plants, and send their list through WhatsApp.
- **iOS admin app** (`apps/ios`): a SwiftUI app for editing the site's content (plants, categories, images and text).
- **Data**: Cloud Firestore stores the catalog content, and Firebase Storage stores the images. The website reads the data from Firestore in the browser. Firestore and Storage security rules live in `apps/web`.

## Screenshots

| About | Catalog | Plant detail | Pickup |
| --- | --- | --- | --- |
| ![About page](docs/images/about.png) | ![Catalog page](docs/images/catalog.png) | ![Plant detail page](docs/images/plant-detail.png) | ![Pickup page](docs/images/pickup.png) |

Screenshots were taken on a phone-width viewport (500 px wide) from the live site.

## Environments

Two Firebase projects with the same structure. Dev is a mirror of prod (same collections, files and rules), so a change can be tried without touching real data.

| | Dev | Prod |
| --- | --- | --- |
| Firebase project | `orstinyverse-dev` | `orstinyverse` |
| Web | https://orstinyverse-dev.web.app, updated by every merge to `main` | https://orstinyverse.web.app, released by hand |
| iOS admin | scheme `Admin-Dev` (`Admin DEV`) | scheme `Admin-Prod` (`Admin`) |

Local web runs use dev unless `NEXT_PUBLIC_APP_ENV=prod` is set. Details live in one place each: Firebase projects, rules, deploy and release in `terrarium-firebase-data`; iOS schemes and plists in [`apps/ios/README.md`](apps/ios/README.md).

## Development setup

Setup steps are kept in the project skills under [`.claude/skills`](.claude/skills), so they are not repeated here:

- `terrarium-web-dev-setup`: running, checking, and smoke-testing the web app in `apps/web`.
- `terrarium-firebase-data`: data model, security rules, Storage paths and deploy.
- `terrarium-ios-admin-dev`: building, testing and running the iOS admin app in `apps/ios`.
- `terrarium-ui-conventions`: UI and display rules for the catalog and plant pages.
- `general-git-pr-workflow`: branches, draft pull requests and merges.

The app-level READMEs are [`apps/web/README.md`](apps/web/README.md) and [`apps/ios/README.md`](apps/ios/README.md).

## Repository layout

```
apps/
  web/   Next.js static-export website, Firebase config and rules
  ios/   SwiftUI admin app (XcodeGen project)
docs/
  images/   Screenshots used in this README
.claude/skills/   Project skills for development tasks
.github/workflows/   Web checks and Firebase Hosting deploys
```

## Status

The website is live. The iOS admin app is in development.
