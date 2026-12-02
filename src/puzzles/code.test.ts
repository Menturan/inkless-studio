import { describe, expect, it } from 'vitest';
import {
  PUZZLE_CODE_ALPHABET,
  codeToSeed,
  newPuzzleCode,
  normalizePuzzleCode,
  seedFor,
} from './code';

describe('puzzle codes', () => {
  it('draws four characters from the alphabet', () => {
    for (let i = 0; i < 50; i++) {
      const code = newPuzzleCode();
      expect(code).toHaveLength(4);
      expect(code.split('').every((c) => PUZZLE_CODE_ALPHABET.includes(c))).toBe(true);
    }
  });

  it('normalises case and whitespace', () => {
    expect(normalizePuzzleCode(' k7q2 ')).toBe('K7Q2');
  });

  it('rejects wrong length and characters', () => {
    for (const bad of ['', 'K7Q', 'K7Q22', 'K7Q0', 'K7QO', 'K7Q1', 'K7QI', 'K7-2']) {
      expect(normalizePuzzleCode(bad)).toBeNull();
    }
  });

  it('derives the same seed from the same code and a different one from another', () => {
    expect(codeToSeed('K7Q2')).toBe(codeToSeed('K7Q2'));
    expect(codeToSeed('K7Q2')).not.toBe(codeToSeed('K7Q3'));
  });

  it('mixes the kind into the seed', () => {
    expect(seedFor('sudoku', 'K7Q2')).toBe(seedFor('sudoku', 'K7Q2'));
    expect(seedFor('sudoku', 'K7Q2')).not.toBe(seedFor('maze', 'K7Q2'));
  });
});
