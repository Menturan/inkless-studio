# Inkless Studio

**Make labels, stickers and notes on your phone, and print them on your little Bluetooth thermal printer.**

Inkless Studio is a free app for the pocket-sized "cat printers" that print on receipt-style paper without ink. Pick a template or start from a blank strip, add text, photos, icons or a QR code, and see exactly what will come out before you press Print.

**[Open Inkless Studio](https://menturan.github.io/inkless-studio/)**

<p align="center">
  <img src="docs/images/screenshot-home.png" alt="The home screen: new strip, label, banner or photo, a row of templates and recent designs" width="240">
  &nbsp;
  <img src="docs/images/screenshot-templates.png" alt="The template library with a freezer label, a to-do list, a jam sticker and a Wi-Fi card" width="240">
  &nbsp;
  <img src="docs/images/screenshot-editor.png" alt="The editor with a Wi-Fi card: a QR code with the network name and password below" width="240">
</p>

There is nothing to sign up for and nothing to pay. Your designs are saved on your own phone or computer and never leave it.

## What you can make

- **Kitchen labels.** Freezer bags, jam jars, spice jars, lunch boxes and leftovers, with a line for the date.
- **Around the house.** Moving boxes, storage boxes, shelves, cables and plant pots.
- **Little extras.** Gift tags, name tags, a birthday banner, a to-do list or a shopping list.
- **A Wi-Fi card for guests.** They scan the QR code and they are online, without typing the password.
- **Photos.** Print a photo strip, or share a picture straight from your gallery to the app.

The app comes with 29 ready-made templates to start from.

## Why use it

**You see what you get.** Thermal printers print in black dots only, so a photo can come out as a grey smudge. Inkless Studio shows you the printed result before you print, and you can choose how photos are turned into dots until it looks right.

**It fits your stickers.** Tell the app the size of your sticker roll, round or square, and it lines your design up with each sticker. A one-time test print fine-tunes the position, and you can print as many copies as you like in one go.

**Seventy fonts, plus icons and emoji.** The fonts that hold up best on thermal paper are listed first. Thousands of icons and emoji are a search away.

**Banners print sideways.** Write a long message, and the app turns it so it runs along the paper.

**See it at real size.** Hold a bank card against your screen once, and the app can show your strip exactly as big as it will print.

**Works without internet.** Add the app to your home screen and it opens like any other app, even in flight mode.

**It saves for you.** Every change is saved as you go. When you leave a new design, the app asks what to call it.

## What you need

- **A small Bluetooth thermal printer (a "cat printer") with 58 mm paper.**
  - **Tested:** the **MXW01**, sold under many brand names, for example the AgoDeo Instant PrintPod.
  - **Experimental:** printers that show up as **GB01, GB02, GB03, GT01, MX05–MX13, YT01** and similar names. They use a different language than the MXW01. The app speaks it, but nobody has tried it on a real printer yet. If you have one, try it and [tell us how it went](https://github.com/Menturan/inkless-studio/issues/new?title=Printer%20report).
  - Wide (A4) printers are not supported.
- **Chrome or Edge**, on an Android phone or on a computer.

On an iPhone, an iPad or in Firefox you can design, but not print. Those browsers do not let websites talk to Bluetooth printers.

## Get started

1. Open **[menturan.github.io/inkless-studio](https://menturan.github.io/inkless-studio/)** in Chrome on your phone.
2. Tap **Install** when the app offers it, so it lands on your home screen.
3. Pick a template, change the text, and tap **Print**.
4. The first time, turn the printer on and choose it in the list that pops up.

## Keep your designs safe

Your designs live only on the device you made them on. To move one to another device or keep a copy, export it as a file from the app and import it on the other side.

## Free and open

Inkless Studio is open source under the [GNU AGPL-3.0](LICENSE) license. Anyone can read the code, and it costs nothing to use. It has no ads, no tracking and no account. Found a bug or have an idea? [Open an issue](https://github.com/Menturan/inkless-studio/issues).

---

## For developers

Inkless Studio is a React and TypeScript PWA hosted on GitHub Pages under `/inkless-studio/`. It prints over Web Bluetooth and stores everything in IndexedDB.

Needs Node 24 (`.nvmrc`). If node comes from nvm: `export PATH=~/.nvm/versions/node/v24.16.0/bin:$PATH`.

| Command            | Purpose                                                     |
| ------------------ | ----------------------------------------------------------- |
| `npm ci`           | install dependencies                                        |
| `npm run dev`      | dev server at `http://localhost:5173/inkless-studio/`       |
| `npm run build`    | typecheck and production build into `dist/`                 |
| `npm run preview`  | serve the production build                                  |
| `npm run check`    | typecheck, lint, format check, unit tests                   |
| `npm test`         | unit tests only (Vitest)                                    |
| `npm run test:e2e` | Playwright system tests (`npx playwright install chromium`) |
| `npm run format`   | format with Prettier                                        |
| `npm run icons`    | render the PNG icons in `public/` from `icons/*.svg`        |

Read [`docs/architecture.md`](docs/architecture.md) for the design and the decision log, and [`CLAUDE.md`](CLAUDE.md) for how we work.

The MXW01 driver is ported from [mrinalghosh/thermo](https://github.com/mrinalghosh/thermo) (MIT); its copyright header is kept in the ported files. The classic printer driver is written from public protocol descriptions; the sources are listed in [`docs/design/classic-printers.md`](docs/design/classic-printers.md).
