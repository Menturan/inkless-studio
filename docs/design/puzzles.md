# Puzzles and games: specification

Approved mockup: `docs/design/mockup/puzzles/index.html` (Home tiles, chooser, Sudoku page, Word search page, notes and the table of 19 puzzles). The contract is `src/puzzles/types.ts`. Follow the mockup for every UI detail; where this document and the mockup disagree, ask the orchestrator.

## Decisions (agreed with the user, 2026-12-02)

- A separate Puzzles page, not an editor tool. Texts: a heading above and a line at the bottom, both optional.
- 19 puzzles in four groups (see the table in the mockup notes and below).
- Answers: the user chooses None, Separate or At the bottom (remembered per puzzle). Kinds with `hasAnswers: false` hide the choice.
- Rules: "How to play" (English) always on the page; "Print the rules" prints a box above the puzzle. It starts ticked when `rulesPrintedByDefault`.
- Printed text (rules, headings, word lists, clue headings) is Swedish or English: the device language (`currentTemplateLocale()` in `src/templates/locale.ts`), or the words' language for word puzzles. UI text stays English.
- Word puzzles: built-in Swedish and English word lists by topic, or the user's own words.
- Puzzles are not saved as designs and never appear in Recent. The page remembers each puzzle's last settings, texts, answers mode, rules choice and code.

## Architecture

```
src/puzzles/                 pure, no React/DOM/storage
  types.ts                   contract (written by the orchestrator)
  random.ts                  seeded PRNG from a code
  code.ts                    puzzle codes: random new code, validate, code → seed
  compose.ts                 stack blocks into a strip DocumentContent (puzzle part or answers part)
  layoutKit.ts               shared helpers: grid lines, cell text, rect, thick borders, symbol path, scale a block
  printedText.ts             composer strings in sv/en ("HOW TO PLAY", "ANSWERS", "PUZZLE")
  registry.ts                every PuzzleDefinition, in PUZZLE_KINDS order
  <kind>/                    generate.ts (+ solver where needed), layout.ts, definition.ts, tests
  words/                     word lists (sv, en) by topic, with clues; shared by word puzzles
src/app/puzzles/
  PuzzlesPage.tsx            /puzzles: chooser with group chips and cards
  PuzzlePage.tsx             /puzzles/:kind: preview + settings
  PuzzlePrintRoute.tsx       /puzzles/:kind/print[?part=answers]: the print screen for a composed puzzle
  panels/<Kind>Panel.tsx     the kind's own settings controls
  thumbnails/<Kind>.tsx      small static SVG for the chooser card (as in the mockup)
  panels/index.ts            kind → panel and thumbnail
```

### Codes and randomness

- A code is 4 characters from `23456789ABCDEFGHJKLMNPQRSTUVWXYZ` (no 0/O/1/I). It maps to an integer seed; the seed starts a seeded PRNG (prefer an established package such as `pure-rand`, ADR-07).
- The same kind, settings, code and print locale always give the same puzzle (in the same app version). "New puzzle" draws a random code with `crypto.getRandomValues`.
- Tapping the code opens a small dialog to type a code (validated, upper-cased).

### Composing the strip (`compose.ts`)

Input: definition, parsed settings, code, heading, footer, printRules, answers mode, device locale, geometry (printable width and dots/mm; defaults 384 and 8), and `part: 'puzzle' | 'answers'`.

Puzzle part, top to bottom, with even spacing (about 2.5 mm) and side margins of 2 mm:
1. Heading (if not empty): bold heading font, centred, wraps.
2. Rules box (if ticked): thin border, "HOW TO PLAY"/"SÅ HÄR SPELAR DU" in small caps-style bold, then the rules text, small.
3. The puzzle block, centred horizontally.
4. Footer (if not empty): body font, centred.
5. Code line: `LABEL · PUZZLE K7Q2` (`PUSSEL` in Swedish), mono, small, centred.
6. Answers at the bottom (if chosen and the kind has answers): a dashed tear line with "ANSWERS"/"FACIT", then the answers block scaled to about half width, centred.

Answers part (Separate): heading "Answers"/"Facit" + the heading text in smaller type if any, the code line, then the answers block at full size.

The strip length is the content height plus a 4 mm bottom margin, rounded up to whole dots. Fonts: only precached print fonts from `src/fonts/catalogue.ts` (a bold display face for headings and grid digits, a readable body face, a mono face for codes and letter grids). The result must parse with `documentContentSchema` (at most 500 elements). Arbitrary paths (maze walls, loops, outlines, round mazes) can be drawn with one `symbol` element whose `paths` hold SVG path data (stroke mode); split long data across several path strings.

All sizes in dots, all positions whole or half dots so 1-bit lines stay crisp. Lines at least 2 dots thick (thin), 4 dots for box borders (thick). Digits and letters in cells at least 3 mm tall where the size allows.

### Page (`/puzzles/:kind`)

As in mockup board 3 and 4: header with back (to `/puzzles`), name, strip length in mm, and Print. The preview on top is the real 1-bit print: compose → `renderPrintPage` (`src/app/print/buildPrintJob.ts`) → `rasterToRgba` → canvas, scaled to fit the width, with the striped paper edges beside it; it scrolls on its own. Re-render debounced (about 250 ms) after any change; show the previous preview while rendering. On desktop (`DESKTOP_QUERY`) the settings sit in a side panel.

Settings panel order: the kind's own controls (from `panels/<Kind>Panel.tsx`), "New puzzle" + code, Heading, Text at the bottom, Print the rules, Answers (segmented; with Separate a "Print answers" button below it), notes from `PuzzleBuild.notes`, "How to play" (collapsible).

Print: the composed `DocumentContent` goes into an in-memory store and the app navigates to `/puzzles/:kind/print` (or `?part=answers`). That route shows the existing print screen for that content; if the store is empty (after a reload) it redirects to `/puzzles/:kind`. The print screen is refactored so it takes a `DocumentContent`, where to go back to, and how to remember print settings (designs: in the project, as today; puzzles: in the puzzle's stored row).

Storage: a new Dexie table (database version 2) `puzzles`, key `kind`, row `{ kind, settings: unknown, heading, footer, printRules, answers, code, printSettings }`, parsed with zod on read (unknown or broken → defaults). Default heading: `printedName(locale)`; default footer empty.

### Chooser (`/puzzles`) and Home

As in mockup board 2: chips All / Classic / Logic / Kids / Two players, cards in two columns with thumbnail, name and blurb. Home (board 1): the New section becomes two rows: Strip, Label, Banner; then Photo and Puzzles side by side as wide tiles with a small picture. No "NEW" badge.

## The 19 kinds

Every generator: deterministic from the random sequence; every logic puzzle has exactly one solution (checked by a solver in the generator, tested over many codes); generation under about 100 ms in Node for every setting when measured alone; the speed tests assert an average under 250 ms and a maximum under 1 s over 20 codes, so they stay stable while the whole suite runs in parallel. If a kind cannot meet that, say so instead of shipping it slow.

| Kind | Group | Settings | Acceptance |
| --- | --- | --- | --- |
| sudoku | classic | level: easy, medium, hard, expert | 9×9, unique; clue counts roughly easy 36–40, medium 30–35, hard 26–29, expert 22–25, and harder levels need harder techniques where feasible. Thick 3×3 borders. |
| crossword | classic | language, topic (or mixed), size: small, medium, large | Free-form layout from the word list, all words connected, numbered start cells, clue list under the grid ("Across"/"Vågrätt", "Down"/"Lodrätt"). Answers: filled grid. |
| word-search | classic | words: built-in (language, topic) or my words; size 8, 10, 12 | Directions right, down, diagonal down-right, diagonal up-right. Fill letters from the language's alphabet (Swedish includes ÅÄÖ). Own words: letters only, 2–12 long, at most 20; words that don't fit go into `notes`. Word list under the grid. Answers: placed letters inverted (black cell, white letter). |
| maze | classic | shape: square, round; size: small, medium, large; length in mm (square only) | Perfect maze (one path), entrance and exit marked. Round = circular (theta) maze drawn with symbol paths. Answers: solution path drawn thick. |
| nonogram | logic | picture (curated symbols, or random), size 10, 15 | Picture rasterised from a curated Tabler icon list; only pictures a line solver solves uniquely; clues left and above. Answers: filled grid. |
| kenken | logic | size 4, 5, 6; operations: + / + − / all four | Cages with target and operator in the cage's top-left cell, unique. |
| skyscrapers | logic | size 4, 5, 6; level: easy, hard | Clues around the edge; easy may give some digits; unique. |
| futoshiki | logic | size 4, 5, 6; level: easy, medium, hard | < and > between cells (∧ ∨ vertically), unique. |
| binary | logic | size 6, 8, 10; level: easy, hard | Rules: no three equal in a row, equal count per row/column, no two identical rows/columns; unique. |
| slitherlink | logic | size: 5×5, 7×7, 8×10; level: easy, hard | Dots and clues, one loop, unique. Answers: loop drawn. |
| star-battle | logic | size 6 (1 star), 8 (1 star), 10 (2 stars) | Regions with thick borders; stars never touch, also diagonally; unique. |
| dot-to-dot | kids | picture (curated), dots: few (≈15), some (≈30), many (≈50) | Numbers never overlap dots or each other; picture recognisable. Answers: the picture drawn. |
| secret-code | kids | message (own text, ≤ 80 characters), symbol set: shapes, numbers (A=1), mirror letters (or similar) | Message as symbols in boxes with blanks under them; key with every letter of the alphabet (Swedish incl. ÅÄÖ). Answers: the message. |
| math-sheet | kids | operations (multi: + − × ÷), range: to 10, to 20, to 100, times tables; count: 10, 20, 30 | No negative results; division exact; two columns. Answers: the results. |
| word-scramble | kids | words: built-in (language, topic) or my words | Scrambled differs from the word; blanks to write on. Answers: the words. |
| bingo | two-players | content: numbers 1–75 or my words (≥ 24); cards 1–12; call list on/off | 5×5, free centre; every card different; tear line between cards. No answers. |
| tic-tac-toe | two-players | mode: 3 in a row (boards 2–12, two columns) or 5 in a row (grid length in mm) | No answers. |
| dots-and-boxes | two-players | size: small, medium, large | No answers. |
| battleship | two-players | size 8×8, 10×10 | Two sheets (player 1, player 2), each with own grid and a target grid, labelled A–J / 1–10, fleet list, tear line between. No answers; rules on by default. |

`rulesPrintedByDefault` is true for nonogram, kenken, skyscrapers, futoshiki, binary, slitherlink, star-battle, battleship, dots-and-boxes, secret-code; false for the rest.

## Word lists (`src/puzzles/words/`)

Original, hand-written lists (no copied puzzle content), child-friendly. Swedish and English, the same topics in both: animals, food, weather and nature, the body, at home, school, sports and games, vehicles, clothes, mixed. At least 30 words per topic and language, each 3–10 letters, letters only (Swedish may use ÅÄÖ), with a short clue (≤ 40 characters) that fits the word. Validated by tests (length, alphabet, unique words per topic, clue present).

## Tests

- Pure modules in Vitest: codes, PRNG determinism, composer (order, spacing, answers placement, parses with the schema, ≤ 500 elements), every generator (uniqueness, settings respected, determinism, speed), word lists.
- Components: chooser filter, page settings change the composed content, answers mode, rules toggle, code dialog, print navigation, redirect when the store is empty.
- Playwright: Home → Puzzles → Sudoku → Print with the simulated printer.
- Tests run on the pinned clock (`TEST_NOW`); never use the real time.
