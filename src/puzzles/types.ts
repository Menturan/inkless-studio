/**
 * Contract for printable puzzles and games (`src/puzzles/**`, UI in `src/app/puzzles/**`).
 * Spec: `docs/design/puzzles.md`. Mockup: `docs/design/mockup/puzzles/`.
 *
 * A puzzle kind is pure: from its settings, a seed and a layout context it builds blocks of
 * ordinary document elements. The composer (`compose.ts`) stacks heading, rules, the puzzle,
 * footer, the QR code for the answers and answers into a strip `DocumentContent`, which prints through the normal
 * pipeline. Nothing here touches React, storage or the DOM.
 */
import type { DocElement, DocumentContent } from '../document/schema';
import type { z } from '../lib/zod';

export const PUZZLE_GROUPS = ['classic', 'logic', 'kids', 'two-players'] as const;
export type PuzzleGroup = (typeof PUZZLE_GROUPS)[number];

/** In the order the chooser lists them within their group. */
export const PUZZLE_KINDS = [
  'sudoku',
  'crossword',
  'word-search',
  'maze',
  'nonogram',
  'kenken',
  'skyscrapers',
  'futoshiki',
  'binary',
  'slitherlink',
  'star-battle',
  'dot-to-dot',
  'secret-code',
  'math-sheet',
  'word-scramble',
  'bingo',
  'tic-tac-toe',
  'dots-and-boxes',
  'battleship',
] as const;
export type PuzzleKind = (typeof PUZZLE_KINDS)[number];

/** Language of everything printed on the paper (UI text stays English). */
export type PrintLocale = 'sv' | 'en';

export type AnswersMode = 'none' | 'separate' | 'bottom';

/** Deterministic random numbers in [0, 1), created from a puzzle code. */
export type Random = () => number;

/** Elements in a local frame: x from 0 to `LayoutContext.width`, y from 0 down to `height`. */
export interface Block {
  elements: DocElement[];
  /** Height in dots. */
  height: number;
}

export interface LayoutContext {
  /** Usable width in dots (printable width minus side margins). */
  width: number;
  dotsPerMm: number;
  locale: PrintLocale;
  /** A fresh element id each call. */
  newId: () => string;
}

export interface PuzzleBuild {
  puzzle: Block;
  /** The solution drawn at full size; the composer scales it down for "at the bottom". `null` when the kind has no answers. */
  answers: Block | null;
  /** Short description of the settings, e.g. "Medium", "10 × 10". May be empty. */
  label: string;
  /** Shown under the settings, e.g. "6 of 8 words fit. Pick a bigger grid or fewer words." (English UI text). */
  notes: string[];
}

export interface PrintedRules {
  /** "HOW TO PLAY" / "SÅ HÄR SPELAR DU" is added by the composer; this is the body. */
  text: string;
}

export interface PuzzleDefinition<S> {
  kind: PuzzleKind;
  group: PuzzleGroup;
  /** English UI name, e.g. "Word search". */
  name: string;
  /** One English line for the chooser card, e.g. "Built-in or your own words". */
  blurb: string;
  /** English "How to play" text shown on the page. */
  howTo: string;
  /** Default heading printed above the puzzle, in the print language (e.g. "Ordfläta"). */
  printedName: (locale: PrintLocale) => string;
  rules: (locale: PrintLocale) => PrintedRules;
  /** Whether "Print the rules" starts ticked (true for puzzles most people don't know). */
  rulesPrintedByDefault: boolean;
  /** false for games without a solution (bingo, tic-tac-toe, dots and boxes, battleship). */
  hasAnswers: boolean;
  /** Every field has `.catch(default)` so stored settings from older versions still parse. */
  settingsSchema: z.ZodType<S>;
  defaultSettings: S;
  /** The print language: the device's, or the words' language for word puzzles. */
  printLocale: (settings: S, deviceLocale: PrintLocale) => PrintLocale;
  /** Pure and deterministic: the same settings, random sequence and context give the same build. */
  build: (settings: S, random: Random, context: LayoutContext) => PuzzleBuild;
}

/**
 * A definition with its settings type hidden, for lists and the UI (`anyPuzzle.ts` makes one from
 * a `PuzzleDefinition<S>`). Settings travel as `unknown` and are parsed with the kind's schema on
 * every use, so nothing is ever cast.
 */
export interface AnyPuzzle {
  kind: PuzzleKind;
  group: PuzzleGroup;
  name: string;
  blurb: string;
  howTo: string;
  rulesPrintedByDefault: boolean;
  hasAnswers: boolean;
  printedName: (locale: PrintLocale) => string;
  rules: (locale: PrintLocale) => PrintedRules;
  /** Parsed settings (defaults for anything missing or invalid). */
  parseSettings: (raw: unknown) => unknown;
  defaultSettings: () => unknown;
  printLocale: (settings: unknown, deviceLocale: PrintLocale) => PrintLocale;
  build: (settings: unknown, random: Random, context: LayoutContext) => PuzzleBuild;
}

export interface ComposeInput {
  puzzle: AnyPuzzle;
  settings: unknown;
  /** A valid puzzle code (`code.ts`). */
  code: string;
  heading: string;
  footer: string;
  printRules: boolean;
  answers: AnswersMode;
  deviceLocale: PrintLocale;
  printableWidthDots: number;
  dotsPerMm: number;
  part: 'puzzle' | 'answers';
  /** The app link the QR code for the answers holds; `null` for no QR code. Used by the puzzle part only. */
  answersLink: string | null;
}

export interface ComposedPuzzle {
  /** A strip design, valid against `documentContentSchema`. */
  content: DocumentContent;
  notes: string[];
  /** The build's short settings description (may be empty). */
  label: string;
  lengthMm: number;
}
