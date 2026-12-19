---
name: terrarium-web-dev-setup
description: Set up and validate the Next.js web app in apps/web (Node version, npm check, browser smoke). Use before running, testing or changing the site.
---

# TerrariumCatalog web dev setup (apps/web)

Scope: `apps/web` only. Stack: Next.js 16 static export, React 19, TypeScript strict, Vitest, Playwright, Firebase JS SDK.

## Requirements
- Node `24.16.0` (see `apps/web/.nvmrc`, `.node-version`). `package.json` engines: node `>=24.16.0 <25`, npm `>=11.13.0 <12`.
- npm `11.13.0` (pinned by `packageManager`).
- Do not commit `.env.local`, `out/`, `.next/`, `next-env.d.ts`.

## Commands (from `apps/web/package.json`)
Run from `apps/web`:
- `npm ci` install from the lockfile.
- `npm run dev` or `npm run startDev` local dev server (`startDev` runs `scripts/server.mjs`).
- `npm run check` typecheck, lint with import boundaries, prettier check, contrast script, vitest, build. This is the main gate before a PR.
- `npm test` unit and component tests only.
- `npm run test:rules` Firestore/Storage rules tests on emulators (project `demo-orstinyverse`). Needs Firebase emulators.
- `npm run docs:check` checks the docs in `apps/web/docs`.
- `npm run build` produces the static export in `out/`. It uses the dev Firebase project unless `NEXT_PUBLIC_APP_ENV=prod` is set; `npm run build:prod` builds for prod. Which project, and how to deploy, is in `terrarium-firebase-data`.
- `npm run test:e2e` runs the Playwright suite (`scripts/e2e.mjs`).

CI (`.github/workflows/web-quality.yml`) runs `npm audit --omit=dev --audit-level=high`, `npm run check`, `npm run docs:check`, `npm run test:rules`. The rules job needs the emulators.

## Cloud container gotchas (from project notes, re-verify when they bite)
- The container default is Node 22. The project needs Node 24.16+. Notes say a working setup is `npx -y node@24` plus `npm i -g --prefix /tmp/node24 npm@11.13.0`, with `/tmp/node24/bin` first on PATH.
- `gh repo clone` fails in the container (GraphQL 403). Use `git clone https://github.com/netanel6/TerrariumCatalog.git`.
- Browser smoke: serve `out/` with a server that maps `/about` to `about.html` and sends `.css` as `text/css`. A plain `python -m http.server` does neither, and a wrong CSS MIME type silently unstyles the page.

## Checks after a UI change
- Confirm `dir="rtl"` and `lang="he"` on the page.
- Check 390 px and 1280 px widths for horizontal overflow.
- No page errors on `/`, `/about`, `/catalog`, `/pickup`.
- Real iPhone Safari and Android Chrome are not verified by any automated check. Say so in the report.
