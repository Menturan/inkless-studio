# Inkless Studio: architecture

Written 2026-11-30 at project scaffolding. Sections marked _TBD_ are filled in by the packages that build them.

## 1. Purpose

Inkless Studio is an offline-first PWA for designing and printing on an MXW01 Bluetooth thermal "cat printer": 384 dots wide, 8 dots/mm, 1-bit output. The user composes text, images, QR codes and templates on a canvas, previews the dithered result, and prints over Web Bluetooth. Everything is stored on the device.

Requirements that drive everything: **works offline**, **no server and no account**, **runs on GitHub Pages**, **free software (AGPL-3.0)**.

## 2. Overview

```mermaid
flowchart LR
  subgraph App["app (shell, routing, PWA plumbing)"]
    Editor["editor (canvas, tools, undo)"]
    Doc["document (schema, zod)"]
    Media["media (images, fonts, QR)"]
    Raster["raster (render, dither, 1-bit)"]
    Printer["printer (MXW01 + classic drivers, Web Bluetooth)"]
    Storage["storage (Dexie, export/import)"]
  end
  Editor --> Doc
  Editor --> Media
  Editor --> Raster
  Doc --> Storage
  Media --> Storage
  Raster --> Printer
  SW["service worker (precache, share target)"] -.-> App
```

| Module          | Responsibility                                                                                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/app`       | shell, routes (hash router), PWA banners (update, install)                                                                                                         |
| `src/lib`       | cross-cutting helpers: zod, update flow, install prompt, storage hints                                                                                             |
| `src/printer`   | `PrinterDriver`/`Transport` contract, MXW01 driver (ported from thermo), classic "51 78" driver, Web Bluetooth and simulated transports, driver detection by probe |
| `src/raster`    | pure pipeline in a Web Worker: grey, adjustments, dithering, 16-level grey, rotation, 1bpp/4bpp packing                                                            |
| `src/document`  | document schema (zod) and migrations                                                                                                                               |
| `src/media`     | paper and sticker-roll profiles, mm↔dots geometry, copy layout, calibration print                                                                                  |
| `src/fonts`     | bundled font catalogue (latin subsets) and font loading before canvas rendering                                                                                    |
| `src/features`  | QR payloads, rendering (qr-code-styling) and scannability; image editing                                                                                           |
| `src/templates` | built-in templates (schema-validated documents)                                                                                                                    |
| `src/puzzles`   | printable puzzles and games: seeded generators, layouts as document elements, the strip composer (spec `docs/design/puzzles.md`)                                   |
| `src/editor`    | canvas editor, tools, undo/redo; renders documents for printing (contract `src/editor/api.ts`)                                                                     |
| `src/storage`   | IndexedDB (Dexie): projects, content-addressed images, media profiles, settings, `.inkless` bundles                                                                |
| `sw/`           | service worker: app shell precache, update handshake, share target                                                                                                 |

## 3. Document model

`src/document/schema.ts` is the single source of truth: a document has a `format` (strip, banner or label), an ordered list of elements (text, image, QR, shape, line; later = on top) and print settings. Coordinates are **printer dots** (8 per mm), origin top-left. Strip pages are 384 wide; banners are designed landscape (384 tall) and rotated 90° to print; labels are as large as the label (which may be wider than the 48 mm printable band). Images are referenced by the SHA-256 of their bytes (`assetId`), never embedded. Every boundary (storage reads, import, templates) parses with zod; `src/document/migrate.ts` dispatches on `schemaVersion`.

## 4. Rendering and printing pipeline

```mermaid
flowchart LR
  Doc["document"] --> R["renderDocumentToLayers (editor, off-screen Konva, 1 px = 1 dot)"]
  R --> L["PageLayers: one layer per image + one vector layer + label mask"]
  L --> W["raster worker: images adjusted + dithered, vectors thresholded at 50 %, white ink clears, mask, rotate, pack"]
  W --> P["Raster (1bpp or 4bpp) + preview RGBA"]
  P --> C["composeCopies (media geometry: start offset, pitch = height + gap + adjust)"]
  C --> D["PrinterConnection.print (MXW01: A9, rows on AE03, flow control, AA/standby)"]
```

The preview shown before printing is made from the same `Raster` that is sent, so what you see is what prints. Copies, sticker gaps and the calibration offset are composed into a single job as blank rows; the driver never sees documents or labels.

## 5. Storage and backup

Dexie database `inkless-studio`: `projects` (document + thumbnail), `images` (content-addressed blobs, garbage-collected when no project references them), `mediaProfiles` (custom rolls and calibrated copies of built-ins), `settings`, `puzzles` (the Puzzles page's last settings, texts and code per kind, database version 2), `puzzleHistory` (snapshots of the latest 20 printed puzzles per kind, database version 3). Rows are parsed on read; an unreadable project is skipped and reported (`corruptIds`) instead of breaking the list. Backup is the `.inkless` bundle: JSON with the document and the referenced images (base64), size-limited, and every image's hash is verified on import. The app asks for persistent storage (`navigator.storage.persist()`), since IndexedDB is the only copy.

## 6. PWA, updates and sharing

The service worker (`sw/sw.ts`) precaches the app shell and receives images shared to the app (Web Share Target: POST `/inkless-studio/share-target`, stored in the `inkless-share` cache, then redirect to `#/share?ids=...`). Updates follow ADR-06.

## 7. Known limitations

- Web Bluetooth is not available on iOS or in Firefox: those browsers can design but not print.
- Browser zoom is blocked in the whole app (ADR-30), so text can't be enlarged by pinching; the system text size still applies. Chromium's phone emulation can't pinch-zoom a page or pan the visual viewport, so the e2e tests check the settings that block it, not the gestures.
- A print job needs the app in front: a web page can't talk to Bluetooth in the background. The screen is kept on while printing (ADR-24), but switching to another app pauses the page and can drop the job.
- Only the MXW01 is tested on hardware; every other model (the classic "51 78" family and MXW01 relatives) is marked Experimental in the UI and verified only against simulators.
- Real printing is verified only against the simulated printer. Open protocol questions (which way up the strip feeds, whether the 90-line minimum is real, label mode `01`, the battery scale) are settings or TODOs until tested on hardware.
- Error-diffusion dithering (image-q) is slow on very long strips (about 3–6 s per metre); it runs in the worker so the UI stays responsive.
- Only single selection in the editor UI (the store supports several ids).
- Import/export dialogs (`browser-fs-access`) and the share target are not covered by e2e tests (Playwright can't drive the native pickers or OS sharing).

## 8. Decision log (ADRs)

### ADR-01 PWA on GitHub Pages (2026-11-30)

- **Context:** The app must work offline, need no account, and cost nothing to host.
- **Decision:** A static PWA served from GitHub Pages under `/inkless-studio/`. Service worker with a precached app shell, hash routing (Pages cannot rewrite deep links), all asset paths through `import.meta.env.BASE_URL`.
- **Consequences:** No server-side code and no response headers: the Content-Security-Policy is a meta tag, and `sw.js` cannot be served with no-cache headers (see ADR-06).

### ADR-02 React 19 + TypeScript strict + Vite (2026-11-30)

- **Decision:** React 19, TypeScript with `strict`, `noUncheckedIndexedAccess`, `erasableSyntaxOnly`, Vite, Vitest with jsdom, Playwright for system tests, ESLint (strict type-checked) and Prettier. Same toolchain and standards as the sibling project Veckopeng.

### ADR-03 Mantine as UI library (2026-11-30)

- **Decision:** Mantine 9 (core, hooks, modals, notifications, dropzone) with Tabler icons, as in Veckopeng.
- **Reason:** Accessible components out of the box and a toolchain already known from the sibling project.

### ADR-04 AGPL-3.0, MXW01 driver ported from mrinalghosh/thermo (2026-11-30)

- **Decision:** The project is licensed AGPL-3.0. The MXW01 protocol driver is ported from [mrinalghosh/thermo](https://github.com/mrinalghosh/thermo) (MIT). Ported files keep the original copyright and licence header.
- **Consequences:** MIT is compatible with AGPL-3.0. The headers must survive refactors.

### ADR-05 Local-only storage in IndexedDB (Dexie) with export/import (2026-11-30)

- **Decision:** Documents, images and settings live in IndexedDB through Dexie. There is no sync and no server. Backup is an explicit export and import of a file. Persistent storage is requested for the installed app.
- **Consequences:** Clearing site data deletes everything, so the UI must make export easy and say so.

### ADR-06 Update flow ported from Veckopeng ADR-51, with `updateViaCache: 'none'` and an unsaved-changes blocker (2026-11-30)

- **Decision:** `registerType: 'prompt'`: a new worker waits until the page sends `SKIP_WAITING`. The app registers the worker itself (`src/lib/appUpdate.ts`) at `${BASE_URL}sw.js` with `{ scope: BASE_URL, updateViaCache: 'none' }`, because GitHub Pages cannot send no-cache headers for `sw.js`. A banner offers "Reload" and "Later"; the app also checks for a new version at start and whenever it is shown, and takes over silently when it is hidden.
- **Difference from Veckopeng:** the silent take-over is suppressible. `setUpdateBlocker(fn)` lets the editor veto it while the document has unsaved changes; the update is applied on the next hide after the blocker returns false. An explicit "Reload" is never blocked.

### ADR-07 Established packages over hand-written code (2026-11-30)

- **Decision:** Use maintained packages for solved problems instead of writing our own. The stack: Mantine (UI), Tabler icons, react-router (hash router), Konva and react-konva (canvas), @use-gesture/react (gestures), zustand and zundo (state and undo), react-easy-crop (cropping), image-q (palette and dithering helpers), comlink (workers), qr-code-styling (QR codes), Dexie and dexie-react-hooks (IndexedDB), browser-fs-access (file open and save), zod (schemas, JIT off), @fontsource packages (self-hosted fonts: Inter, Space Grotesk, IBM Plex Mono, Playfair Display, Caveat, Bebas Neue, VT323, Roboto Slab, Permanent Marker, Pacifico), vite-plugin-pwa with Workbox.
- **Consequences:** Less code to maintain, more dependencies to keep current (Renovate, weekly, ADR-29). Fonts are bundled, so the CSP needs no external font host.

### ADR-08 Approved design: "paper and ink", light scheme only in v1 (2026-11-30)

- **Decision:** The UI follows the mockup the user approved (sources in `docs/design/mockup/`): warm paper ground `#F6F4EF`, ink black `#141414` as the primary colour, cobalt `#2D4BE0` only for selection and links, Space Grotesk headings, Inter text, IBM Plex Mono for measurements. Mobile first (bottom sheets, bottom tool bar), side panels on desktop. Tokens in `src/theme.ts`.
- **Consequences:** No dark scheme in v1 (the stored `colorScheme` setting is unused until a dark design is approved).

### ADR-09 Editor ↔ app contract and page coordinates (2026-11-30)

- **Decision:** `src/editor/api.ts` fixes what the app may use from the editor: `createDocumentContent`, `createImageElement`, `renderDocumentToLayers` and `EditorPage`. The editor saves to storage itself; printing is its own route (`/print/:id`) that reads the saved document. Labels are rendered at full label size and cropped to the printable band before rasterising.
- **Why:** Lets the editor and the app shell be built in parallel, and keeps printing independent of editor state.

### ADR-10 One composed job per print; calibration instead of gap sensing (2026-11-30)

- **Decision:** Copies, sticker gaps and the start offset are composed into one raster (`composeCopies`); a negative start offset retracts paper first. Pitch is accumulated in millimetres and rounded per copy so it never drifts. Because the MXW01 has no gap sensor, each roll can be calibrated with a printed test pattern (start offset, pitch adjust, side offset, 0.1 mm steps). The printer's label mode (A9 mode `01`) is experimental and off by default.
- **Consequences:** Positioning depends on the printer's feed accuracy; long runs may need a pitch adjustment.

### ADR-11 Test strategy: pure modules in Vitest, the real canvas and printing path in Playwright (2026-11-30)

- **Decision:** jsdom has no canvas, so logic lives in pure modules tested with Vitest (pinned clock `TEST_NOW`, Mantine `env="test"`, fake-indexeddb). Everything that needs a real canvas, the worker, the service worker or the print path is covered by Playwright against the production build (`vite preview`): template edit + persistence, undo/redo, QR, printing to the demo printer with a check of the exact job sent (`window.__inklessDemoPrinter`, exposed only while the simulated printer is connected), photo import, offline start, roll calibration.
- **Consequences:** e2e tests use a fixed clock and fail on any console error. The demo-printer hook exposes only a simulated device, never a real one.

### ADR-12 Bluetooth device chooser matches a name prefix or a service (2026-11-30)

- **Decision:** Each driver declares `bluetoothNamePrefixes` beside `bluetoothServices`, and the chooser filters are "name starts with a known prefix" or "advertises a known service" (`bluetoothScanFilters` in `src/printer/registry.ts`). The MXW01 uses the prefix `MXW`.
- **Why:** The MXW01 advertises its name but not its service UUID, so a service-only filter showed an empty list on a real printer. thermo's original transport has the same name filters.

### ADR-13 Page settings reachable from the header and from the end of the page (2026-11-30)

- **Decision:** The format line under the design name is a button (the size chip) that opens the page settings in every format; on a phone it shows only the size ("60 mm", "57×25 mm"), on desktop the full summary. Strips and banners also get a length tab just past the end of the page (below a strip, below the right end of a banner) that opens the same settings. Tapping empty canvas still works. Mockup approved by the user: options A and C in `docs/design/mockup/page-button/`.
- **Why:** The only way to the page length was tapping empty canvas, which users did not find.
- **Consequences:** The fitted page leaves `LENGTH_TAB_SPACE` below it for the tab. The tab is a sibling of the gesture area, so tapping it is not a canvas tap. Labels have no tab (their size comes from the roll).

### ADR-14 Share import survives a reload and accepts any file field (2026-11-30)

- **Decision:** The share page blocks the silent app update while it imports (`setUpdateBlocker`), and remembers in `sessionStorage` which strip a share became, so running the same `#/share?ids=…` again (after a reload) opens that strip instead of failing. The service worker takes files from every form field of the share, and redirects a share without a file to `#/share?empty=1`, which has its own message.
- **Why:** On Android the app counts as hidden for a moment while it opens from the share sheet; a waiting update then reloaded the page after the images had already left the share cache, which reported them as gone.

### ADR-15 Paper edges beside strips and banners; one paper setting for both (2026-12-01)

- **Decision:** The editor draws the unprintable paper beside the 48 mm print area as light gray, striped bands (left and right of a strip, above and below a banner), inside the page's coordinate group but never hit by taps, never in thumbnails or prints. Their width comes from the continuous roll chosen in the Page panel ("Paper"), stored globally as `settings.stripMediaProfileId` (default the built-in plain roll, 57 mm); users add other widths as continuous rolls. `fitViewport` takes a margin so page and edges fit together. Mockup: `docs/design/mockup/edges-symbols-fonts/` (Main, PaperSheet).
- **Why:** The page was 48 mm while the paper is 56–58 mm, which looked like a mismatch.
- **Consequences:** Printing is unchanged (strips are always rasterised 384 dots wide); the setting only affects what the editor shows.

### ADR-16 Seventy fonts loaded on demand; the best fonts for thermal paper first (2026-12-01)

- **Decision:** The catalogue (`src/fonts/catalogue.ts`) has about 70 fonts, each with a category, a `printRank` (the "Best on thermal paper" section: heavy, open shapes that survive 1-bit printing at 203 dpi) and an optional tip ("headlines only"). Only the UI fonts load at start-up (`src/fonts/ui.ts`); `ensureFontsLoaded` imports a font's Latin CSS on first use (`src/fonts/loaders.ts`, one literal import per face) and always the black-and-white Noto Emoji font, which the canvas font stack (`src/fonts/stack.ts`) puts after every family. The best fonts, the template fonts and the emoji font are precached; every other font file is cached by the service worker on first use (`inkless-fonts`, cache first). Font files are never inlined as data: URLs (`build.assetsInlineLimit`), because the CSP allows fonts only from the app's own origin. The font picker (`FontPicker.tsx`) replaces the font select: search, categories, best section first, previews loaded as rows scroll into view. Mockup: `docs/design/mockup/edges-symbols-fonts/Fonts.dc.html`.
- **Consequences:** A font never used before is not available offline (the fallback font is drawn until it can be fetched). Pass the drawn text to `ensureFontsLoaded` so the emoji subsets it needs are fetched before drawing.

### ADR-17 Symbols as copied vector paths; emoji as text in a black-and-white font (2026-12-01)

- **Decision:** A new `symbol` element (additive, schema version stays 1) stores the icon's SVG path data, viewBox, stroke or fill mode, line width, ink and size. Paths are copied from Tabler Icons (`@tabler/icons`, outline and filled node files) when the icon is picked (`src/features/symbols/nodesToPaths.ts`), so a design draws without the icon set and survives icon-set updates. Symbols are Konva paths in the shared scene description, so screen and print draw the same thing through the vector layer. Emoji (`emojibase-data`) are not a separate element: picking one appends it to the selected text or makes a new text, drawn in Noto Emoji (ADR-16). Both data sets are loaded only when the picker opens (lazy chunks, precached for offline). The picker (`SymbolPicker.tsx`) shows 120 results at a time; without a search "All" lists the browsing categories first. Mockup: `docs/design/mockup/edges-symbols-fonts/` (Symbols, Emoji).
- **Consequences:** Older app versions cannot open a design that contains a symbol. The icon data adds about 5 MB to the precache (about 1 MB compressed over the wire).

### ADR-18 Templates in the device language; 29 templates in label categories (2026-12-01)

- **Decision:** Each template is a factory `(locale) => Template`; `templatesFor(currentTemplateLocale())` builds them in Swedish when any of the browser's languages is Swedish, otherwise English. Only the texts differ (ids, layout, fonts, sizes are shared; the birthday banner's Swedish headline is the one allowed size difference). Template names, descriptions and the UI stay English. Templates use only precached fonts, and their few icons are literal path data (`src/templates/icons.ts`), so the icon set never enters the main bundle. Cards preview the label's real shape and proportions with its first lines, one symbol and its size. Mockup: `docs/design/mockup/edges-symbols-fonts/Templates.dc.html`.
- **Consequences:** Adding a language means a third text per string; tests run every bounds check for each locale.

### ADR-19 Drag the length tab to change a strip's or banner's length (2026-12-01)

- **Decision:** The length tab (ADR-13) is also a drag handle: a pointer that moves more than 6 px along the strip (down for a strip, right for a banner) changes the length in whole millimetres; a smaller movement is a tap and opens the page settings as before. The drag cannot make the page shorter than the end of its visible elements (an orange "content ends" line shows where while dragging); content already past the end only stops shrinking. Limits otherwise match the length field (`src/editor/pageLength.ts`). The view holds still during the drag so the page end follows the finger, and refits when it ends; the whole drag is one undo step (`beginGesture`/`endGesture`). Arrow keys change the length by 1 mm, 10 mm with Shift. Six grip dots on the tab say it can be dragged. Mockup approved by the user: `docs/design/mockup/length-drag/`.
- **Why:** The tab looked draggable, and typing a length was the only way to change it.
- **Consequences:** A strip is fitted by width, so a longer strip than the screen still needs panning before dragging further.

### ADR-20 Actual size (1:1) from a one-time screen match per device (2026-12-01)

- **Decision:** Browsers do not know how many millimetres a CSS pixel is, so actual size needs the user's help once per device: "Match your screen" (`src/features/screen/ScreenMatchSheet.tsx`) has the user make an outline as wide as a bank card (85.6 mm, upright with the 53.98 mm edge across on screens narrower than a card) or a 50 mm line as long as a ruler says. The result, CSS pixels per millimetre, is stored as `settings.screenPxPerMm` (IndexedDB, so per device and not in backups). The zoom controls get a 1:1 button: canvas scale = pixels per mm ÷ 8 dots per mm (`screenScale.ts`); without a stored value it opens the match sheet first. The zoom readouts show "1:1" while the zoom is within 0.5 % of it. Settings has a "Screen" section to match again. The zoom controls moved out of the canvas gesture area, like the length tab, because on touch screens the gesture handler took the taps meant for them. Mockup approved by the user: `docs/design/mockup/actual-size/`.
- **Why:** At 100 % the strip was about 10 cm wide on a desktop screen, and different on every device.
- **Consequences:** The value is wrong after a change of display scaling or browser zoom until the user matches again.

### ADR-21 New designs are drafts until the user keeps them; a data router asks before leaving (2026-12-01)

- **Decision:** Designs made from New, a template, a photo or a shared image are stored as drafts (`ProjectRow.draft`: `untouched`, then `edited` after the first save or rename; missing means kept). They are autosaved as before, so nothing is lost if the app closes. Leaving a draft for anywhere but Print asks "Save this design?" (`useNewDesignGuard`, `SaveDraftDialog`) with the name pre-filled: a name the user already gave it in the editor, else the first line of the first visible text, else its current name (`draftName.ts`): Save renames and keeps it, Don't save deletes it, Keep editing stays. An untouched draft is deleted without asking, with a short message. The app moved from `HashRouter` to a data router (`createHashRouter`, one splat route around the existing routes) so `useBlocker` catches every way back, including the phone's back gesture and the browser's back button; a route `errorElement` (`AppErrorScreen`) replaces the router's built-in error page so an error message is never shown. Mockup approved by the user: `docs/design/mockup/save-on-leave/`.
- **Why:** The user wanted to name a new design and decide whether to keep it, instead of every "New" ending up in Recent as "Strip 3".
- **Consequences:** A draft closed with the app stays in Recent under its suggested name and asks again the next time it is left. Duplicates and imports are kept at once. A rename is recognised by comparing with the name the editor opened with, so after a reload of a renamed draft the first text is suggested again. On phones the sheet is lifted by the height the on-screen keyboard hides (`useKeyboardInset`, from the Visual Viewport API), since the keyboard shrinks only the visual viewport and would otherwise cover the sheet.

### ADR-22 A welcome card on first visit, with steps for browsers that can't print (2026-12-02)

- **Decision:** Home shows a welcome card (`WelcomeCard.tsx`) above the printer card while no design exists and it has not been closed (`welcomeDismissal.ts`, localStorage, like the install banner). It says what the app makes, which printer it needs and that it is free, and leads to Templates. `printSupport()` decides the variant: with Web Bluetooth it offers the demo printer; on iPhone and iPad it says Safari can't reach Bluetooth printers and opens `PrintHelpSheet` with steps for the Bluefy browser (App Store link, the app's address to copy); in other browsers without Web Bluetooth (Firefox) the sheet says to use Chrome or Edge. The Connect printer dialog opens the same sheet, so the help stays reachable after the card is closed. Mockup approved by the user: `docs/design/mockup/welcome/`.
- **Why:** Visitors from a link or a search saw "Connect printer" with no word on what the app is, and iPhone users only learnt at the first Print that printing doesn't work in Safari.
- **Consequences:** Printing through Bluefy is not verified on a real iPhone. Headless Chromium in e2e has no Web Bluetooth, so the e2e tests see the "other browser" card (shown, Pick a template, closed for good); each variant's copy and actions are covered by component tests.

### ADR-23 More printers: a second driver, detection by asking, untested models marked Experimental (2026-12-02)

- **Decision:** A classic driver (`src/printer/classic/`) speaks the "51 78" protocol of GB01–GB03, GT01, MX05–MX13 and relatives: everything on AE01, notifications on AE02, flow control (pause/ready), per-model quirks in `models.ts` (GB03's start prefix, MX models feed with blank rows), black and white only, no retract, no battery or temperature. The driver is chosen by asking: after connecting, each driver whose characteristics are present sends a harmless status request in its own protocol (`probe.ts`), the MXW01 first, and the first that gets an answer wins (`detectDriver` in `registry.ts`). AE03 is optional in the transport. The chooser lists more name prefixes and exact names (`knownNames.ts`), and wide or A4 models are refused before connecting (`unsupportedModels.ts`). `PrinterConnection.experimental` is false only for a printer named MXW01; the app shows an Experimental badge, a Settings notice that opens a prefilled GitHub issue (`printerReport.ts`), and "· Experimental" on the print sheet. The print sheet shows a fixed "1-bit" with a reason when the printer has only one mode, and a Grey design prints in 1-bit there without changing the saved setting (`printMode.ts`). A negative start offset becomes 0 mm on a printer that can't retract, with a warning on the print sheet and a minimum of 0 in the roll editor (`startOffset.ts`); the roll keeps its value. A failed connection now says to close other printer apps. Analysis and pitfalls: `docs/design/classic-printers.md`. Mockup approved by the user (variant A for the mode): `docs/design/mockup/more-printers/`.
- **Why:** Many cheap cat printers share the MXW01's service UUID but speak another protocol, and names overlap between the families (an MX10 can even expose AE03), so neither the name nor the characteristics identify the protocol; only an answer does. The user has no other printer to test with, so only the MXW01 may be called supported.
- **Consequences:** Nothing in the classic driver is tested on hardware; it is written from public protocol descriptions (CC0, Apache-2.0 and MIT sources, facts only from unlicensed ones) and verified against `SimulatedClassicTransport`. Connecting an MXW01 now takes one status round trip before the driver is chosen. Calibration is still stored per roll, not per printer.

### ADR-24 Keep the screen on while printing (2026-12-02)

- **Decision:** `runPrintJob` holds a Screen Wake Lock for the whole job (`keepScreenOn` in `src/lib/screenWakeLock.ts`) and lets it go when the job ends, fails or is cancelled. The browser drops the lock whenever the page is hidden; it is asked for again when the page comes back during the job. If the API is missing or refuses (battery saver), the job runs anyway and a warning goes to the console; there is no UI for it.
- **Why:** Web Bluetooth only works while the page runs. When a phone locks its screen, Chrome freezes the page, so rows stop flowing and long jobs (banners, many stickers) were cut off. A web page can't keep a Bluetooth link working in the background; only a native app could. Keeping the screen on is the only fix available to a web page.
- **Consequences:** Switching to another app during a print still freezes the job. Not verified on hardware.

### ADR-25 Puzzles are pure generators that output ordinary document elements (2026-12-02)

- **Decision:** Printable puzzles and games live in `src/puzzles/` behind one contract (`types.ts`): a `PuzzleDefinition<S>` per kind with a zod settings schema, sv/en printed texts, and a pure `build(settings, random, context)` that returns blocks of normal document elements (text, line, shape, symbol paths). `toAnyPuzzle` hides the settings type for lists and the UI; settings travel as `unknown` and are re-parsed on every use, so nothing is cast. `composePuzzle` stacks heading, rules box, puzzle, footer, an optional QR code for the answers (ADR-27; originally a code line) and optional half-size answers into a strip `DocumentContent` that prints through the normal pipeline. A puzzle is identified by a 4-character code (`code.ts`, alphabet without 0/O/1/I); the code and the kind seed a PRNG (`pure-rand`), so the same code and settings give the same puzzle and answers can be printed later without storing anything. Fonts: Rubik bold for headings and grid digits, Inter for text, IBM Plex Mono for letter grids. Spec: `docs/design/puzzles.md`; mockup approved by the user: `docs/design/mockup/puzzles/`.
- **Why:** Reusing the document model keeps one rendering and printing path, so the preview is exactly what prints and no new drawing code is needed. Seeds instead of stored puzzles keep puzzles out of the design list, as agreed with the user.
- **Consequences:** A code reproduces a puzzle only within the same app version; a generator change can change what a code gives. Text heights are estimated (the schema has no measured text height), erring tall.

### ADR-26 The Puzzles page previews the real print and prints through a reusable print screen (2026-12-02)

- **Decision:** `/puzzles` lists the kinds that are registered and have a UI entry (`src/app/puzzles/panels/index.ts`); `/puzzles/:kind` shows the 1-bit raster of the composed strip (the same `renderPrintPage` the print screen uses, debounced) above the settings, which sit in a side panel on desktop. Each change is saved to the `puzzles` table (text fields debounced); a first visit saves the defaults at once so the code survives leaving the page. Word puzzles start in the device language. Print puts the composed design in an in-memory store and opens `/puzzles/:kind/print`, which renders `PrintScreen`, now split out of `PrintPage` and taking a `DocumentContent`, a back link and a callback for remembering print settings; after a reload the store is empty and the route goes back to the puzzle. Home's New section has two rows: Strip, Label, Banner; then Photo and Puzzles. Mockup approved by the user: `docs/design/mockup/puzzles/`.
- **Why:** The preview must be what prints, and puzzles must not become designs (agreed with the user), so the print screen could no longer require a stored project.
- **Consequences:** A puzzle composed for printing lives only in memory; reloading the print screen returns to the puzzle page.

### ADR-27 Answers are reached by a QR code, not by a printed puzzle code (2026-12-03)

- **Decision:** The 4-character code is no longer shown on screen or printed; it only seeds the generator. A puzzle page can print a QR code for the answers ("QR code for the answers", stored as `answersQr` in the puzzle row; not with answers at the bottom). The QR holds an app link `#/puzzles/<kind>/answers?p=<payload>`, the payload being base64url JSON `{ v: 1, c: code, l: print locale, h: heading, s: settings }` (`src/app/puzzles/answersLink.ts`). The composer gets the finished link (`ComposeInput.answersLink`) so `src/puzzles` stays free of the DOM; it draws an ordinary `qr` element at exactly 3 dots per module. Links needing a QR version above 13 (level M) get no QR and a note instead. `/puzzles/:kind/answers` re-parses the payload with zod and the kind's settings schema, previews the answers part and can print the answers or the plain puzzle through the same print store, with the print screen's back link returning to it.
- **Why:** The user found the code unusable: the button did not look like one, and getting a puzzle back meant remembering both the code and the settings. Scanning needs nothing to be understood and also works on a phone that never opened the app. Mockup approved by the user: `docs/design/mockup/puzzle-code/`.
- **Consequences:** Everything in the payload, including own messages and words, is in the printed QR code; it sits after `#`, so it is never sent to the server. Long own texts lose the QR. Old puzzle codes on earlier prints can no longer be typed in.

### ADR-28 Printed puzzles are kept as snapshots and listed on the puzzle page (2026-12-03)

- **Decision:** Every successful puzzle print (either part, from the puzzle page or the answers page) records a snapshot in `puzzleHistory` (`src/storage/puzzleHistory.ts`): kind, settings, heading, footer, rules, answers mode, QR choice, code, print locale and the build's label. The same kind, code, settings, heading and footer update the existing row; the newest 20 per kind are kept. `PrintScreen` reports success through an optional `onPrinted`, and the pending puzzle print carries the snapshot it came from. All composing in the app goes through `composeSnapshot` (`src/app/puzzles/composeForPage.ts`), so a reprint from the list is the same strip as the original. The puzzle page lists them as "Printed before" with "Print again", "Answers" and a tap to load the snapshot into the page.
- **Why:** Printing the same puzzle again or its answers later should take one tap, without codes (agreed with the user; mockup `docs/design/mockup/puzzle-code/`, proposal A).
- **Consequences:** History lives only on the device and is not part of the `.inkless` backup. Recording happens after the printer reports success, so cancelled or failed prints are not listed.

### ADR-29 Renovate instead of Dependabot, with a 7-day release age (2026-12-13)

- **Decision:** Renovate (`renovate.json`) replaces `.github/dependabot.yml`, with the same settings as Veckopeng ADR-76. A new version is proposed only once it is 7 days old (`minimumReleaseAge`, `internalChecksFilter: strict` so no branch is created before then), for npm and GitHub Actions alike. Runs Monday before 06:00 (Stockholm). npm minor and patch come in one PR, Actions minor, patch and digest in another; majors get their own PRs, except all `@fontsource/*` and `@fontsource-variable/*` majors, which share one. No automerge, no lockfile maintenance, ranges in `package.json` are kept (`rangeStrategy: bump`). Security fixes from GitHub's and OSV's advisory databases come at once, outside the schedule and without the wait, labelled `security`. Majors of Node and `@types/node` are skipped; switching LTS is done by hand (`engines`, `.nvmrc`, `node-version` in every workflow, `@types/node`). TypeScript majors are skipped too (ADR-32).
- **Why:** Several recent npm attacks published hijacked versions of popular packages that were found and pulled within a day or two; Dependabot proposed a new version at once. The ~70 font packages are data, not API, so one Fontsource major would otherwise open dozens of PRs.
- **Consequences:** Updates arrive at least a week later. The wait covers direct dependencies only: transitive ones resolve to the newest allowed version when a direct one is updated, guarded only by the lockfile and by the absence of lockfile maintenance. Renovate's branches live in this repository, so `pull_request` runs of `ci.yml` could reach repository secrets if a job referred to them; `ci.yml` must keep using none. The Renovate app must be installed and Dependabot alerts turned on for security fixes to show; Dependabot security updates are turned off so the same fix does not come twice. What Renovate is waiting for or skipping is listed in the **Dependency Dashboard** issue.

### ADR-30 No browser zoom, and the page stays put on phones (2026-12-13)

- **Decision:** The whole app blocks the browser's own zoom: the viewport meta has `maximum-scale=1` (Android; also stops iOS from zooming into a focused field) and `interactive-widget=resizes-content`, `src/styles/viewport.css` gives `html` and `body` `touch-action: pan-x pan-y` (no pinch or double-tap zoom, scrolling still works) and `overscroll-behavior: none`, and `installPageZoomBlock` (`src/lib/preventPageZoom.ts`) cancels iOS Safari's `gesturestart`/`gesturechange`, since iOS ignores `maximum-scale`. The editor canvas keeps `touch-action: none` and its own pinch zoom. `installScrollRestoreAfterKeyboard` (`src/lib/restoreScrollAfterKeyboard.ts`) remembers the scroll position when the on-screen keyboard opens (visual viewport below 80 % of the layout viewport) and puts it back when the keyboard closes, if the page was scrolled meanwhile.
- **Why:** On phones a pinch that started anywhere outside the canvas (header, view toggle, properties sheet, zoom controls, tool bar) zoomed the whole interface, and the zoomed page could then be panned so the tool bar left the screen, after which drags no longer reached the canvas as expected. The document itself never scrolls (the editor is `100dvh` with `overflow: hidden`); what moved was the visual viewport, after a pinch or when the keyboard opened. Chosen with the user: whole app, Android and iOS.
- **Consequences:** Nobody can pinch-zoom Home, Settings or Puzzles to read small text. With `resizes-content` the layout shrinks for the keyboard on Chrome and Firefox for Android, so `useKeyboardInset` (ADR-21) reads 0 there; iOS still only shrinks the visual viewport.

### ADR-31 On phones "Match your screen" puts the card at the bottom, under the controls (2026-12-13)

- **Decision:** On screens narrower than 48em `ScreenMatchSheet` is a full-height sheet: mode switch, instruction, − slider +, readout, Save and the note at the top, and a target area that fills the rest of the screen (at least 120 px). The card outline hangs from the top of that area and is cut off at the screen's bottom edge; the ruler line sits in the same area. The texts on phones say where to hold the card or ruler. The desktop dialog is unchanged. Mockup approved by the user: `docs/design/mockup/card-match/`.
- **Why:** A phone is narrower than a card, so the outline is upright (85.6 mm tall) and the card held over it covered the slider, the − and + buttons and Save. Only the outline's width matters, so the card can overhang the bottom edge.
- **Consequences:** On a very short screen only the top of the outline shows, which is enough to match the width.

### ADR-32 Stay on TypeScript 6 until typescript-eslint supports TypeScript 7 (2026-12-17)

- **Decision:** `typescript` stays on 6.x. Renovate skips TypeScript majors (`renovate.json`), and the Dependabot PR for 7.0.2 was closed. The switch is made by hand once typescript-eslint supports TypeScript 7 in a stable release (tracked in typescript-eslint issue #10940).
- **Why:** TypeScript 7 (the native Go compiler) ships without the JavaScript API that typed linting needs (`strictTypeChecked` with `projectService` in `eslint.config.js`). typescript-eslint 8.x requires `typescript <6.1.0`, so `npm ci` fails. Its TypeScript 7 support targets 7.1 (an optional `@typescript/native` peer) and is still experimental. `tsc -b --noEmit` with 7.0.2 already passes on this code, so the switch itself is expected to be small.
- **Consequences:** Type checking keeps TypeScript 6's speed. Renovate will not propose 7.x or later majors; someone has to check #10940 and do the switch, possibly by running TypeScript 6 for linting next to 7 for `tsc` as Microsoft describes.

### ADR-33 The paper's width is shown above a strip's ruler (2026-12-23)

- **Decision:** A line from paper edge to paper edge with the chosen roll's width ("57 mm") is drawn above the ruler of a strip (`PaperWidthMark.tsx`, position in `paperWidthSpan.ts`). The ruler still measures the 48 mm print area from its left edge. Mockup approved by the user: `docs/design/mockup/paper-width/`.
- **Why:** Choosing another roll under "Paper" changed only the width of the striped edges, often by half a millimetre, so it looked as if nothing happened. A ruler across the whole paper was rejected because the X field counts from the print area.
- **Consequences:** Banners do not show the paper's width: their ruler runs along the length, and the roll's width is vertical there.

### ADR-34 On phones a selected element shows a small bar; its properties open on request (2026-12-23)

- **Decision:** Selecting an element on a phone shows its handles and a bar with Edit, Copy and Delete (`SelectionBar.tsx`, above the zoom controls, hidden while a finger is on an element, a handle or in Paper view). The properties sheet opens from Edit, for an element that was just added, and after a double tap on a text (with the text field focused). Closing the sheet keeps the selection. A tap outside a selected element only deselects; with nothing selected it opens the page settings (ADR-13). While an element or handle is pressed the view holds still, even if the canvas changes size, and a pinch that starts on an element zooms without moving it. The desktop layout keeps its side panel. Option B of two the user chose between.
- **Why:** The sheet opened as soon as a finger touched an element: the canvas shrank from 649 to 261 px, the element jumped 43 px under the finger, and a 10 mm drag moved it 17 mm.
- **Consequences:** Editing an existing element takes one more tap. On short phones the bar covers the lower right part of the page while something is selected. A tap is recognised by use-gesture's `tap` alone: `last` is never set for a pointer that did not move, so taps on empty canvas used to do nothing. The canvas cancels the click a browser sends after such a tap, which would otherwise land in the sheet the tap opened.
