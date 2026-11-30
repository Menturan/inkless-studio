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
    Printer["printer (MXW01 driver, Web Bluetooth)"]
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

| Module         | Responsibility                                                         |
| -------------- | ---------------------------------------------------------------------- |
| `src/app`      | shell, routes (hash router), PWA banners (update, install)             |
| `src/lib`      | cross-cutting helpers: zod, update flow, install prompt, storage hints |
| `src/printer`  | MXW01 protocol and Bluetooth transport (_TBD_)                         |
| `src/raster`   | rendering a document to a 384-wide 1-bit bitmap, dithering (_TBD_)     |
| `src/document` | document schema and migrations (_TBD_)                                 |
| `src/media`    | image import, fonts, QR codes (_TBD_)                                  |
| `src/editor`   | canvas editor, tools, undo/redo (_TBD_)                                |
| `src/storage`  | IndexedDB persistence, export and import (_TBD_)                       |
| `sw/`          | service worker: app shell precache, update handshake, share target     |

## 3. Document model

_TBD._

## 4. Rendering and printing pipeline

_TBD._

## 5. Storage and backup

_TBD._

## 6. PWA, updates and sharing

The service worker (`sw/sw.ts`) precaches the app shell and receives images shared to the app (Web Share Target: POST `/inkless-studio/share-target`, stored in the `inkless-share` cache, then redirect to `#/share?ids=...`). Updates follow ADR-06.

## 7. Known limitations

- Web Bluetooth is not available on iOS or in Firefox: those browsers can design but not print.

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
- **Consequences:** Less code to maintain, more dependencies to keep current (Dependabot, weekly). Fonts are bundled, so the CSP needs no external font host.
