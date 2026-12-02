import { lettersOf } from '../words/letters';
import { randomInt, shuffle } from '../random';
import type { Random } from '../types';

export const CROSSWORD_SIZES = ['small', 'medium', 'large'] as const;
export type CrosswordSize = (typeof CROSSWORD_SIZES)[number];

/** Longest side of the grid and how many built-in words to place. */
export const CROSSWORD_LIMITS: Record<CrosswordSize, { side: number; words: number }> = {
  small: { side: 7, words: 7 },
  medium: { side: 9, words: 10 },
  large: { side: 11, words: 14 },
};

export type Direction = 'across' | 'down';

export interface ClueWord {
  /** Upper case. */
  word: string;
  clue: string;
}

export interface PlacedWord extends ClueWord {
  row: number;
  column: number;
  direction: Direction;
  /** The clue number printed in the word's first cell. */
  number: number;
}

export interface CrosswordPuzzle {
  rows: number;
  columns: number;
  /** One letter or null per cell, row by row (null: no cell is drawn). */
  cells: (string | null)[];
  words: PlacedWord[];
  /** Words that could not be connected inside the grid. */
  skipped: string[];
}

/** Layouts to try at most, and how many to compare once the target is reached. */
const MAX_ATTEMPTS = 120;
const COMPARED_ATTEMPTS = 12;

interface Candidate {
  entry: ClueWord;
  row: number;
  column: number;
  direction: Direction;
  crossings: number;
}

/** A work grid bigger than any result, so words can grow in every direction. */
class Board {
  readonly size: number;
  readonly cells: (string | null)[];
  /** Which directions already run through each cell. */
  readonly runs: { across: boolean; down: boolean }[];
  placed: (ClueWord & { row: number; column: number; direction: Direction })[] = [];
  minRow = Infinity;
  maxRow = -Infinity;
  minColumn = Infinity;
  maxColumn = -Infinity;

  private readonly side: number;

  constructor(side: number) {
    this.side = side;
    this.size = side * 3;
    this.cells = new Array<string | null>(this.size * this.size).fill(null);
    this.runs = Array.from({ length: this.size * this.size }, () => ({
      across: false,
      down: false,
    }));
  }

  at(row: number, column: number): string | null {
    if (row < 0 || column < 0 || row >= this.size || column >= this.size) return null;
    return this.cells[row * this.size + column] ?? null;
  }

  /** Crossings when the word fits legally here, otherwise -1. */
  fit(word: string, row: number, column: number, direction: Direction): number {
    const letters = lettersOf(word);
    const dr = direction === 'down' ? 1 : 0;
    const dc = direction === 'across' ? 1 : 0;
    const endRow = row + dr * (letters.length - 1);
    const endColumn = column + dc * (letters.length - 1);
    if (row < 1 || column < 1 || endRow >= this.size - 1 || endColumn >= this.size - 1) return -1;
    if (this.at(row - dr, column - dc) !== null) return -1;
    if (this.at(endRow + dr, endColumn + dc) !== null) return -1;
    const top = Math.min(this.minRow, row);
    const bottom = Math.max(this.maxRow, endRow);
    const left = Math.min(this.minColumn, column);
    const right = Math.max(this.maxColumn, endColumn);
    if (bottom - top + 1 > this.side || right - left + 1 > this.side) return -1;
    let crossings = 0;
    for (let i = 0; i < letters.length; i++) {
      const r = row + dr * i;
      const c = column + dc * i;
      const existing = this.at(r, c);
      if (existing !== null) {
        if (existing !== letters[i]) return -1;
        if (this.runs[r * this.size + c]?.[direction]) return -1;
        crossings += 1;
      } else if (this.at(r + dc, c + dr) !== null || this.at(r - dc, c - dr) !== null) {
        return -1;
      }
    }
    return crossings;
  }

  put(entry: ClueWord, row: number, column: number, direction: Direction): void {
    const dr = direction === 'down' ? 1 : 0;
    const dc = direction === 'across' ? 1 : 0;
    lettersOf(entry.word).forEach((letter, i) => {
      const r = row + dr * i;
      const c = column + dc * i;
      this.cells[r * this.size + c] = letter;
      const run = this.runs[r * this.size + c];
      if (run) run[direction] = true;
      this.minRow = Math.min(this.minRow, r);
      this.maxRow = Math.max(this.maxRow, r);
      this.minColumn = Math.min(this.minColumn, c);
      this.maxColumn = Math.max(this.maxColumn, c);
    });
    this.placed.push({ ...entry, row, column, direction });
  }

  /** The legal crossing placements of a word, with the area the grid would then cover. */
  candidates(entry: ClueWord): (Candidate & { area: number })[] {
    const found: (Candidate & { area: number })[] = [];
    const letters = lettersOf(entry.word);
    for (const other of this.placed) {
      const direction: Direction = other.direction === 'across' ? 'down' : 'across';
      const otherLetters = lettersOf(other.word);
      otherLetters.forEach((otherLetter, j) => {
        letters.forEach((letter, i) => {
          if (letter !== otherLetter) return;
          const crossRow = other.row + (other.direction === 'down' ? j : 0);
          const crossColumn = other.column + (other.direction === 'across' ? j : 0);
          const row = direction === 'down' ? crossRow - i : crossRow;
          const column = direction === 'across' ? crossColumn - i : crossColumn;
          const crossings = this.fit(entry.word, row, column, direction);
          if (crossings < 1) return;
          const dr = direction === 'down' ? 1 : 0;
          const dc = direction === 'across' ? 1 : 0;
          const height =
            Math.max(this.maxRow, row + dr * (letters.length - 1)) - Math.min(this.minRow, row) + 1;
          const width =
            Math.max(this.maxColumn, column + dc * (letters.length - 1)) -
            Math.min(this.minColumn, column) +
            1;
          found.push({ entry, row, column, direction, crossings, area: height * width });
        });
      });
    }
    return found;
  }
}

interface Layout {
  board: Board;
  skipped: string[];
}

function attempt(
  entries: readonly ClueWord[],
  side: number,
  target: number,
  random: Random,
): Layout {
  const board = new Board(side);
  const queue = [...entries];
  const first = queue.shift();
  const skipped: string[] = [];
  if (first === undefined) return { board, skipped };
  const startRow = Math.floor(board.size / 2);
  board.put(first, startRow, Math.floor((board.size - lettersOf(first.word).length) / 2), 'across');
  let remaining = queue;
  let progress = true;
  while (progress && remaining.length > 0 && board.placed.length < target) {
    progress = false;
    const next: ClueWord[] = [];
    for (const entry of remaining) {
      if (board.placed.length >= target) {
        next.push(entry);
        continue;
      }
      const options = board.candidates(entry);
      if (options.length === 0) {
        next.push(entry);
        continue;
      }
      // Compact first, then more crossings; random among the best.
      const score = (option: Candidate & { area: number }): number =>
        -option.area + option.crossings * 3 + random() * 6;
      let best = options[0];
      for (const option of options) {
        if (best === undefined || score(option) > score(best)) best = option;
      }
      if (best === undefined) continue;
      board.put(entry, best.row, best.column, best.direction);
      progress = true;
    }
    remaining = next;
  }
  for (const entry of remaining) skipped.push(entry.word);
  return { board, skipped };
}

function area(board: Board): number {
  return (board.maxRow - board.minRow + 1) * (board.maxColumn - board.minColumn + 1);
}

function finish(board: Board, skipped: string[]): CrosswordPuzzle {
  const rows = board.maxRow - board.minRow + 1;
  const columns = board.maxColumn - board.minColumn + 1;
  const cells: (string | null)[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      cells.push(board.at(board.minRow + r, board.minColumn + c));
    }
  }
  const filled = (r: number, c: number): boolean =>
    r >= 0 && c >= 0 && r < rows && c < columns && cells[r * columns + c] !== null;
  const numbers = new Map<string, number>();
  let counter = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      if (!filled(r, c)) continue;
      const across = !filled(r, c - 1) && filled(r, c + 1);
      const down = !filled(r - 1, c) && filled(r + 1, c);
      if (!across && !down) continue;
      counter += 1;
      if (across) numbers.set(`${String(r)},${String(c)},across`, counter);
      if (down) numbers.set(`${String(r)},${String(c)},down`, counter);
    }
  }
  const words = board.placed.map((placed) => {
    const row = placed.row - board.minRow;
    const column = placed.column - board.minColumn;
    return {
      word: placed.word,
      clue: placed.clue,
      direction: placed.direction,
      row,
      column,
      number: numbers.get(`${String(row)},${String(column)},${placed.direction}`) ?? 0,
    };
  });
  return { rows, columns, cells, words, skipped };
}

/**
 * Builds a connected, free-form crossword inside a `side` × `side` grid. Tries several layouts
 * and keeps the one with the most words, then the most compact. Words that cannot be connected
 * are listed in `skipped`.
 */
export function generateCrossword(
  entries: readonly ClueWord[],
  side: number,
  target: number,
  random: Random,
): CrosswordPuzzle {
  let best: Layout | null = null;
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    // The longest word first (a random one of the longest three), the rest in random order.
    const ordered = shuffle(random, entries).sort(
      (a, b) => lettersOf(b.word).length - lettersOf(a.word).length,
    );
    const pick = randomInt(random, 0, Math.min(2, ordered.length - 1));
    const lead = ordered.splice(pick, 1);
    const rest = shuffle(random, ordered);
    const layout = attempt(
      [...lead, ...rest].filter((entry) => lettersOf(entry.word).length <= side),
      side,
      target,
      random,
    );
    const placed = layout.board.placed.length;
    const bestPlaced = best?.board.placed.length ?? -1;
    if (
      placed > bestPlaced ||
      (placed === bestPlaced && best && area(layout.board) < area(best.board))
    ) {
      best = layout;
    }
    if (i + 1 >= COMPARED_ATTEMPTS && (best?.board.placed.length ?? 0) >= target) break;
  }
  const chosen = best ?? attempt([], side, target, random);
  if (chosen.board.placed.length === 0) {
    return { rows: 0, columns: 0, cells: [], words: [], skipped: entries.map((e) => e.word) };
  }
  const placedWords = new Set(chosen.board.placed.map((placed) => placed.word));
  const skipped = entries.map((entry) => entry.word).filter((word) => !placedWords.has(word));
  return finish(chosen.board, skipped);
}
