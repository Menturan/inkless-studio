# Inkless Studio

**Make labels, stickers, notes and puzzles on your phone, and print them on your little Bluetooth thermal printer.**

Inkless Studio is a free app for the pocket-sized "cat printers" that print on receipt-style paper without ink. Pick a template or start from a blank strip, add text, photos, icons or a QR code, and see exactly what will come out before you press Print. Or print a sudoku, a maze or a crossword for the train ride.

**[Open Inkless Studio](https://menturan.github.io/inkless-studio/)**

<p align="center">
  <img src="docs/images/screenshot-home.png" alt="The home screen: new strip, label, banner, photo or puzzle, a row of templates and recent designs" width="200">
  &nbsp;
  <img src="docs/images/screenshot-puzzle.png" alt="A sudoku ready to print, with settings for level, heading and answers below the preview" width="200">
  &nbsp;
  <img src="docs/images/screenshot-templates.png" alt="The template library with a freezer label, a to-do list, a jam sticker and a Wi-Fi card" width="200">
  &nbsp;
  <img src="docs/images/screenshot-editor.png" alt="The editor with a Wi-Fi card: a QR code with the network name and password below" width="200">
</p>

There is nothing to sign up for and nothing to pay. Your designs are saved on your own phone or computer and never leave it.

## What you can make

- **Kitchen labels.** Freezer bags, jam jars, spice jars, lunch boxes and leftovers, with a line for the date.
- **Around the house.** Moving boxes, storage boxes, shelves, cables and plant pots.
- **Little extras.** Gift tags, name tags, a birthday banner, a to-do list or a shopping list.
- **A Wi-Fi card for guests.** They scan the QR code and they are online, without typing the password.
- **Photos.** Print a photo strip, or share a picture straight from your gallery to the app.
- **Puzzles and games.** 19 kinds, from sudoku to battleship. See below.

The app comes with 29 ready-made templates to start from.

## Puzzles and games

Print a new puzzle whenever you want one. Every puzzle is made fresh, so you never run out.

- **Classic:** sudoku, crossword, word search and maze.
- **Logic:** nonogram, KenKen, skyscrapers, futoshiki, binary puzzle, slitherlink and star battle.
- **Kids:** dot to dot, secret code, math sheet and word scramble.
- **Two players:** bingo cards, tic-tac-toe, dots and boxes, and battleship.

Choose the level or size, and the preview shows the strip as it will print. Tap **New puzzle** for another one with the same settings.

**The answers stay hidden until you want them.** Print them on their own strip, at the bottom of the puzzle, or not at all. You can also add a small QR code to the puzzle: scan it with your phone later and the app shows the answers, ready to print.

**Print it again.** The app remembers the last 20 puzzles you printed of each kind. Tap one to print another copy for a friend, or to print its answers.

Rules and headings are printed in Swedish or English, following your phone's language. The word puzzles have word lists in both languages.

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
  - **Experimental:** the printers listed below. Many of them use a different printer language than the MXW01. The app speaks it, but nobody has tried it on a real printer yet. If you have one, try it and [tell us how it went](https://github.com/Menturan/inkless-studio/issues/new?title=Printer%20report).
  - **Not supported:** wide (A4) printers, and printers that show up as **MX03, GT08, GT09, GT10, GW08** or **XW005**. The app tells you when you pick one of them.
- **A browser that can talk to Bluetooth printers:**
  - **Chrome or Edge** on an Android phone or a computer.
  - **Bluefy** on an iPhone or iPad. Apple does not let Safari or the other usual iPhone browsers use Bluetooth printers, but the Bluefy browser can. Search for "Bluefy – Web BLE Browser" in the App Store and open the app's address there. Designs you made in Safari stay in Safari, so export them and open the file in Bluefy, or start them in Bluefy.

In Firefox, and in Safari on an iPhone, you can design but not print.

Your printer's name is the one it shows in the Bluetooth list when you press Print. The app looks for these names:

- **Names that start with** MX (for example MX05–MX13, MXTP, MXW009 and MXW010), GB (GB01, GB02, GB03), GT0 (GT01), YT0 (YT01), BQ, PD01 or SC03.
- **Exact names:** X1, X2, X5, X6, C17, KERUI, REKA, XOPOPPY, INSTANTPRINTPLUS, PORTABLEPRINTER, CYLOBTPRINTER, HDMDT-00, AZ-P2108X, KP-IM606, GV-MA211 and EWTTOET-Z0499.

A printer with another name still shows up if it offers the same Bluetooth service as these printers.

## Get started

1. Open **[menturan.github.io/inkless-studio](https://menturan.github.io/inkless-studio/)** in Chrome on your phone, or in Bluefy on an iPhone.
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
