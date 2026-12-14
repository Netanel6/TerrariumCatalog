---
name: terrarium-ui-conventions
description: TerrariumCatalog-specific UI and data-display rules (dp sizing, replace-not-duplicate, hide empty categories, selection and same-name plants). Use when changing the catalog, plant pages or About screens.
---

# TerrariumCatalog UI conventions

Project-specific. For generic Hebrew RTL rules see `general-hebrew-rtl-copy`.

- Sizes in the owner's mockups are dp. In web work 1 dp equals 1 CSS px. Tokens: `apps/web/src/core/designsystem/tokens.css`.
- Light theme only in v1.
- When a change touches several parts of a page, adapt the whole page for coherence. Replace an element instead of adding a duplicate (for example, no two running carousels).
- Hide categories that have no visible plants.
- Selections persist after a refresh.
- Plants can share a name. Tell them apart by database id, never by name.
- Plant detail reads Firestore fresh, so prices are never stale.
- The About gallery is a 3-card coverflow on the About page only.
