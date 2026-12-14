---
name: pr-workflow-conventions
description: Branch, draft PR, attribution and review rules for TerrariumCatalog, plus the UI conventions (Hebrew RTL, dp units, replace-not-duplicate, hide empty categories). Use when opening a PR or changing UI.
---

# PR workflow and UI conventions

## Git and PRs
- Branch from `main`. Do not commit to `main` directly.
- Keep the repo clean: no backups, exports or local data files inside the repo (the owner deleted a Firestore backup folder from the dev folder and does not want backups kept there).
- Open PRs as drafts. Use a branch name prefixed `claude/`.
- After pushing, open the PR (`gh api repos/netanel6/TerrariumCatalog/pulls -X POST`; `gh pr` is refused in this environment). Requesting a review from the PR author returns 422, so skip that step for the owner's own PRs.
- Start every PR body with the project's attribution lines, as the session instructions require. Keep the PR template headings if the repo has one.
- Merge only after the owner says so. Ask with a decision card first.
- Squash merges are used in this repo (`squash` in project notes).

## Checks before a PR
- Web: `npm run check` and `npm run docs:check` in `apps/web`. Rules changes also need `npm run test:rules`.
- iOS: `swift test` and the simulator build on macOS. Say when they were not run.
- Report what was not run, and why.

## UI conventions (from project notes and the site)
- Text is Hebrew, RTL (`dir="rtl"`, `lang="he"`). Keep copy simple and short, without mixed English clutter.
- Sizes in the mockups are dp. In web work 1 dp equals 1 CSS px. Design tokens are in `apps/web/src/core/designsystem/tokens.css`.
- Light theme only in v1.
- When a design change touches several pages, adapt the whole page for coherence. Replace an element instead of adding a second one (for example, no two running carousels).
- Hide empty categories on the catalog.
- Selections persist after refresh.
- Same-name plants are told apart by database id.
- Plant detail reads Firestore fresh so prices are never stale.

## Language
- Owner-facing reports: Hebrew, masculine address to Netanel. Skill and code docs: English.
