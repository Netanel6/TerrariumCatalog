---
name: general-hebrew-rtl-copy
description: Conventions for Hebrew RTL web and app UI and Hebrew copy. Use when writing or reviewing Hebrew text or RTL layouts.
---

# Hebrew RTL and copy (general)

## Markup
- Set `dir="rtl"` and `lang="he"` on the root element of a Hebrew page.
- Check at a phone width (about 390 px) and a desktop width (about 1280 px) for horizontal overflow.
- Mirror icons that have a direction (arrows, back buttons). Do not mirror logos or media.

## Copy
- Keep text simple and short. Avoid mixed English clutter in Hebrew UI text unless the term is a brand or a technical name.
- Use the form of address the owner asks for. In this owner's case: masculine, addressing Netanel directly (see the project's notes).
- Keep one source for shared phrases instead of repeating them.

## Verifying
- Read the rendered page text, not only the source, for mistakes in direction and punctuation.
- Note that automated checks do not prove a real-device layout. Say so in the report.
