# iOS admin app: design handoff for Claude Code

Status: design only. Nothing under `apps/` was changed. This folder holds the approved interactive prototype and this note.

Owner: Netanel. Product: admin app for Or's TinyVerse (same Firebase project `orstinyverse` as the website).
Design canvas (private, owner's account): https://claude.ai/code/artifact/bdce7d78-47b4-4eb3-b389-23e037887fb5 (play the board "עיצוב סופי · אינטראקטיבי").

## Read first
- `apps/ios/AGENTS.md`, `apps/ios/docs/ARCHITECTURE.md`, `apps/ios/docs/FIREBASE.md`
- `.claude/skills/terrarium-ios-admin-dev/SKILL.md` and `.claude/skills/general-production-data-safety/SKILL.md`
- `.claude/skills/terrarium-ui-conventions/SKILL.md` (Hebrew RTL copy rules, 44 pt touch targets)

Hard rules that apply here (from those files): Firebase calls only in `App/Firebase`, `Sources/AdminDomain` stays free of Firebase, no offline saves (a failed save shows an error), images resized to about 1600 px and 5 MB before upload, never write to production while developing (emulators or read-only screens first), no TestFlight upload without the owner's go-ahead. The container cannot run `swift test` or `xcodebuild`, so report those as not run unless you ran them on the Mac.

## Files
- `B_Prototype.dc.html`: the final interactive prototype. It is a design-canvas file, so it does not open directly in a browser. It is readable: markup on top, behaviour in the `<script type="text/x-dc">` block (swipe thresholds, drag math, state, copy strings). Treat it as the spec for behaviour and Hebrew copy.
- `Main.dc.html`: mapping board (web component to iOS equivalent, color token to iOS role, editable field to screen).
- Sample data inside the prototype (plant names, prices, phone number `050-0000000`) is invented. Do not ship it.

## Design principles
- Native HIG patterns: large titles, grouped lists, `TabView`, sheets, swipe actions, `alertdialog`-style confirmation, SF Symbols (the prototype uses line icons of the same weight).
- Hebrew, RTL, light theme only, 44 pt minimum touch targets, reduced motion respected.
- Font: the owner asked for Arial (matches the website). Arial ships with iOS. Use `Font.custom("Arial", size:, relativeTo:)` so Dynamic Type still works. Confirm with the owner if you prefer the system font.
- Palette (from the website's `tokens.css`): paper `#f4f1e6`, card `#fbfaf4`, ink `#1f3327`, moss `#3e5c45`, sage `#dfe7d4`, line `#cfd8c1`, primary button `#2d4a35`, sale `#b5562f`, warning tint `#f6e4dc` / text `#9a4526`, unavailable bg `#ece8dc` / text `#6b6150`, destructive `#b3261e`. Row separators in lists: 1 pt solid `#dde3d0`.

## Navigation
Floating pill tab bar, four tabs: צמחים (plants), שונות (misc), קטגוריות (categories), האתר (site). Edit pages are pushed full screen with no tab bar.

## Screens and behaviour

### Plants list (and Misc list: same component, no categories)
- Large title, add button, search (toggle), category filter chips (plants only; only categories that have plants), summary line "N פריטים · N לא זמינים · N במבצע".
- Row (fixed height 88 pt): photo 64 pt, name, price (sale price in `#b5562f` with the old price struck through), status tag (זמין / לא זמין / מבצע), meta line (category names, or orange "חסר: תמונה, מחיר, קטגוריה" when something required is missing).
- Tap: open edit. Swipe (direction of the trailing side in RTL) shows actions: toggle availability ("לא זמין" / "זמין") and "מחיקה". Open threshold about 60 pt, tray width 168 pt. Delete via the tray button: item is removed immediately with an undo toast ("ביטול", 4 s). A full swipe (more than 240 pt) does not delete: it opens a confirmation ("למחוק את "<name>"?" / "הפריט יוסר מהקטלוג ומהאתר." / מחיקה / ביטול). Cancel returns the row.
- Long press (about 330 ms) anywhere on the row starts drag-to-reorder, like Notes. Only enabled when the filter is "all" and search is empty. Horizontal movement before the press fires cancels the press (swipe wins). Persistence is an open question, see Gaps.
- Empty search result: "לא נמצאו פריטים. נסו חיפוש אחר."

### Plant / misc edit (one shared screen)
- Hero photo carousel (300 pt) with page dots. Swipe between photos. Tapping the photo opens the photos sheet (there is no separate "תמונות" button; with no photos the hero shows "הוספת תמונה ראשונה"). The label of the current photo shows as a chip on the hero.
- Name (large field), availability segmented control (זמין להזמנה / לא זמין), price and sale price (discount % shown automatically; sale must be lower than price, error text otherwise), categories as chips (plants only), details card: description, size ("גודל"), share link ("קישור שיתוף"). Then a live "תצוגה מקדימה באתר" card (name, price, sale, size, description; empty description shows a note that the website will not show one). Delete at the bottom for existing items (confirm dialog).
- Floating save bar at the bottom: shows "N שינויים לא שמורים" or the validation error, disabled until valid.
- Leaving with unsaved changes (close button) shows: "לצאת בלי לשמור?" / "השינויים שעשית לא יישמרו ולא יעלו לאתר." / "יציאה בלי לשמור" / "המשך עריכה". Same dialog on every editor in the app.

### Photos sheet (plants, misc, about)
- Bottom sheet list, max 8 photos. Each row: thumbnail, label field ("תווית", plants and misc only), star button, delete.
- Star (no text) marks the primary photo: filled gold star on the first photo. Tapping the star on another photo moves it to the front. The primary photo is the one on the list row, card and top of the plant page.
- About gallery: no label field (the website has no label for about photos). The star sets the center card.
- Add button at the bottom of the list.

### Categories
- List with position number, name, "N צמחים" or orange "אין צמחים · מוסתרת באתר". Tap a row: sheet to rename or delete (delete asks for confirmation and says how many plants lose the category; plants themselves are not deleted). "+" opens the same sheet empty ("קטגוריה חדשה"), save disabled until a name is typed.
- Long press and drag to reorder (this maps to the `order` field). Dismissing the sheet with unsaved edits asks "לצאת בלי לשמור?".

### Site tab
List of four rows with status tags: וואטסאפ, הקטלוג, אודות, איסוף; each opens its own editor with the same save bar and leave dialog. Below the list: a card "שיתוף לפייסבוק" with the export button.
- WhatsApp: phone, greeting, order greeting, with a live preview.
- Catalog: title, intro.
- About: same layout as plant edit (swipeable gallery on top, text fields: aboutText, aboutCallText, aboutCallButton, aboutCatalogButton). Empty field means hidden on the website.
- Pickup: title, options (title, subtitle). Check the prototype for the exact controls.

### Export to Facebook
- Tap "ייצוא לפייסבוק" on the site tab. Full-screen list of every plant that has a photo. Row (fixed 112 pt): checkbox, primary photo, name, price (sale struck), description clamped to 2 lines ("אין תיאור" in grey when empty). Header: "בחירת הכל" / "ביטול הכל" and "נבחרו X מתוך Y". Long press and drag changes the export order (local to the export, it does not change the catalog order). Plants without a photo are listed in an orange note and skipped.
- Pinned bottom button "ייצוא X תמונות" (disabled with nothing selected). Then a progress sheet and a done state: "X תמונות נשמרו באלבום TinyVerse בגלריה".
- Photos has no description field, so name, price, sale price and description must be drawn onto each image. Suggested implementation (not decided by the owner): render a card per plant with SwiftUI `ImageRenderer`, then save with `PHPhotoLibrary` using add-only access into an album named TinyVerse. Needs `NSPhotoLibraryAddUsageDescription`. Long descriptions will be cut on the image; the design does not define the cut.
- The web side of this feature is out of scope for now.

## Data mapping (verified against the repo)
Existing domain (`Sources/AdminDomain`): `PlantDraft` (name, categoryIds, price, salePrice, available, showOnWebsite, description, size, shareUrl, images), `PlantImageDraft` (storagePath, alt, label), `PlantEditorModel`, `PlantWriting`/`PlantWrite`, `SlugGenerator`, `SiteSettingsRecord`, `PickupItem`, `CatalogSnapshot`. Website `Plant.ts`: `size` is shown under the photo on the plant page; `shareUrl` is what the share button sends (default `/catalog/<slug>`); `label` shows on the card while that photo is on show.

## Gaps and decisions needed (do not guess these)
1. `showOnWebsite` exists in `PlantDraft` and the mapper, but the design has no control for it. Ask the owner whether to add a toggle (suggested place: next to availability).
2. `PlantImageDraft.alt` is required, the design has no alt field. Needs a default (for example the plant name) or a field. Ask.
3. Plants have no `order` field today (only categories do). Drag-to-reorder on the plants list needs a new persisted field and a website sort change, or the drag should be dropped for plants. Ask before adding anything to Firestore.
4. Only plant writes exist (`PlantWriting`). Writers for delete, categories (rename, delete, reorder), site settings, pickup and the about gallery do not exist yet. Deleting a category must also remove its id from plants. Media upload needs the 1600 px / 5 MB resize.
5. Delete with undo: do not delete in Firestore until the 4 s undo window closes, or make delete a soft step. Do not queue it offline.
6. `CatalogBrowseView` is the current read-only implementation of the four tabs. The design replaces its layout; reuse its model and snapshot loading.
7. Font: see Design principles.

## Not verified
- The prototype's swipes, long-press drag, carousel, sheets and flows were not exercised in a browser by the designer (the preview tool could not click into the prototype). Compare against the owner's behaviour notes above, not against assumptions.
- The owner reported that list separators looked uneven in the canvas preview. Cause not confirmed (suspected fractional scaling in the preview). Use native `List` separators and check on a device.
- Nothing here was built or run in Xcode.

## Suggested order
1. Read-only tabs restyled to the design (list rows, chips, categories, site rows).
2. Plant/misc edit screen with `PlantEditorModel` (save, leave dialog, validation, preview card).
3. Photos sheet (primary star, labels, upload with resize).
4. Categories editor, then site editors, each with its writer behind a protocol and tests in `Tests/AdminDomainTests`.
5. Facebook export (client only).
Ship each step with an explicit list of what was and was not run.
