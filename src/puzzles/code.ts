import type { PuzzleKind } from './types';

/** No 0/O/1/I, so a code is easy to read aloud and type. */
export const PUZZLE_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const PUZZLE_CODE_LENGTH = 4;

/** A random code, drawn with the platform's secure random numbers. */
export function newPuzzleCode(): string {
  const values = crypto.getRandomValues(new Uint8Array(PUZZLE_CODE_LENGTH));
  let code = '';
  for (const value of values) {
    // 256 is a multiple of 32, so the modulo is unbiased.
    code += PUZZLE_CODE_ALPHABET.charAt(value % PUZZLE_CODE_ALPHABET.length);
  }
  return code;
}

/** The upper-cased code, or null when it has the wrong length or characters. */
export function normalizePuzzleCode(input: string): string | null {
  const code = input.trim().toUpperCase();
  if (code.length !== PUZZLE_CODE_LENGTH) return null;
  for (const character of code) {
    if (!PUZZLE_CODE_ALPHABET.includes(character)) return null;
  }
  return code;
}

/** FNV-1a over UTF-16 units, as an unsigned 32-bit integer. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 0x01000193) >>> 0;
  }
  return value;
}

/** The seed of a code alone. */
export function codeToSeed(code: string): number {
  return hash(code);
}

/** The seed of a code for one kind, so two kinds with the same code differ. */
export function seedFor(kind: PuzzleKind, code: string): number {
  return hash(`${kind}:${code}`);
}
