import { describe, expect, it } from 'vitest';
import { nonogram, nonogramDefinition } from './definition';
import { NONOGRAM_SIZES, generateNonogram, picturesForSize, type NonogramSize } from './generate';
import { NONOGRAM_PICTURES } from './pictures';
import { columnClues, isLineSolvable, lineClues, rowClues, solveByLines } from './solver';
import {
  CODES,
  composeFor,
  contextFor,
  expectValidStrip,
  fitsWidth,
  randomFor,
  textsOf,
  timeOver,
} from '../kenken/testKit';

function make(settings: { picture: string; size: NonogramSize }, code: string) {
  return generateNonogram(settings, randomFor('nonogram', code));
}

describe('nonogram line solver', () => {
  it('reads clues from lines', () => {
    expect(lineClues([true, true, false, true, false, false, true])).toEqual([2, 1, 1]);
    expect(lineClues([false, false])).toEqual([]);
  });

  it('solves a picture that line deduction can solve', () => {
    const grid = [
      [false, true, false],
      [true, true, true],
      [false, true, false],
    ];
    expect(solveByLines(rowClues(grid), columnClues(grid))).toEqual(grid);
  });

  it('gives up on an ambiguous picture', () => {
    // Two diagonals fit the same clues.
    const grid = [
      [true, false],
      [false, true],
    ];
    expect(isLineSolvable(grid)).toBe(false);
  });

  it('rejects contradicting clues', () => {
    expect(solveByLines([[2], [2]], [[1], [1]])).toBeNull();
  });
});

describe('nonogram pictures', () => {
  it('has unique ids and enough pictures per size', () => {
    const ids = NONOGRAM_PICTURES.map((picture) => picture.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const size of NONOGRAM_SIZES)
      expect(picturesForSize(size).length).toBeGreaterThanOrEqual(20);
  });

  it.each(NONOGRAM_SIZES)('every %i x %i bitmap is well formed and line solvable', (size) => {
    for (const picture of picturesForSize(size)) {
      const rows = picture.bitmaps[size] ?? [];
      expect(rows).toHaveLength(size);
      for (const row of rows) expect(row).toMatch(new RegExp(`^[#.]{${String(size)}}$`));
      const grid = rows.map((row) => Array.from(row, (c) => c === '#'));
      expect(isLineSolvable(grid)).toBe(true);
      const filled = grid.flat().filter(Boolean).length / (size * size);
      expect(filled).toBeGreaterThan(0.25);
      expect(filled).toBeLessThan(0.8);
    }
  });

  it('names every picture in English, Swedish and the UI', () => {
    for (const picture of NONOGRAM_PICTURES) {
      expect(picture.name.length).toBeGreaterThan(1);
      expect(picture.sv.length).toBeGreaterThan(1);
      expect(picture.en.length).toBeGreaterThan(1);
    }
  });
});

describe.each(NONOGRAM_SIZES)('nonogram generator, size %i', (size) => {
  it('solves back to the picture from its own clues, for random pictures', () => {
    for (const code of CODES) {
      const puzzle = make({ picture: 'random', size }, code);
      expect(puzzle.rowClues).toEqual(rowClues(puzzle.grid));
      expect(puzzle.columnClues).toEqual(columnClues(puzzle.grid));
      expect(solveByLines(puzzle.rowClues, puzzle.columnClues)).toEqual(puzzle.grid);
    }
  });

  it('uses the chosen picture, and says so when it has no bitmap at this size', () => {
    const chosen = picturesForSize(size)[3];
    expect(chosen).toBeDefined();
    const puzzle = make({ picture: chosen?.id ?? '', size }, 'K7Q2');
    expect(puzzle.picture.id).toBe(chosen?.id);
    expect(puzzle.fellBack).toBe(false);
    expect(make({ picture: 'no-such-picture', size }, 'K7Q2').fellBack).toBe(true);
  });

  it('picks varied pictures at random and is deterministic', () => {
    const ids = new Set(CODES.map((code) => make({ picture: 'random', size }, code).picture.id));
    expect(ids.size).toBeGreaterThan(8);
    expect(make({ picture: 'random', size }, 'K7Q2')).toEqual(
      make({ picture: 'random', size }, 'K7Q2'),
    );
  });

  it('generates fast', () => {
    const { average, slowest } = timeOver((code) => make({ picture: 'random', size }, code));
    expect(average).toBeLessThan(250);
    expect(slowest).toBeLessThan(1000);
  });
});

describe('nonogram definition', () => {
  const largest = { picture: 'random', size: 15 } as const;

  it('parses broken settings to defaults', () => {
    expect(nonogram.parseSettings(undefined)).toEqual({ picture: 'random', size: 10 });
    expect(nonogram.parseSettings({ picture: 5, size: 12 })).toEqual({
      picture: 'random',
      size: 10,
    });
  });

  it('composes a valid, small strip with answers at the bottom', () => {
    for (const size of NONOGRAM_SIZES) expectValidStrip(nonogram, { picture: 'random', size });
  });

  it('prints clues of at least 16 dots, inside the width, with bold lines every five cells', () => {
    for (const size of NONOGRAM_SIZES) {
      const build = nonogram.build(
        { picture: 'random', size },
        randomFor('nonogram', 'K7Q2'),
        contextFor(),
      );
      expect(fitsWidth(build.puzzle.elements, 352)).toBe(true);
      for (const text of textsOf(build.puzzle.elements))
        expect(text.fontSize).toBeGreaterThanOrEqual(16);
      const thick = build.puzzle.elements.filter(
        (e) => e.type === 'line' && e.name === 'Grid line' && e.strokeWidth === 4,
      );
      expect(thick).toHaveLength(2 * (size / 5 - 1));
    }
  });

  it('draws the grid as large as the width allows', () => {
    const build = nonogram.build(largest, randomFor('nonogram', 'K7Q2'), contextFor());
    const border = build.puzzle.elements.find(
      (e) => e.type === 'shape' && e.name === 'Grid border',
    );
    expect(border?.type === 'shape' ? border.width : 0).toBeGreaterThan(220);
  });

  it('labels with the size only and keeps the picture name out of the puzzle part', () => {
    const picture = picturesForSize(10)[0];
    const settings = { picture: picture?.id ?? '', size: 10 } as const;
    const build = nonogram.build(settings, randomFor('nonogram', 'K7Q2'), contextFor('en'));
    expect(build.label).toBe('10 × 10');
    expect(textsOf(build.puzzle.elements).some((t) => t.text === picture?.en)).toBe(false);
    const answers = textsOf(build.answers?.elements ?? []);
    expect(answers.map((t) => t.text)).toContain(picture?.en);
    const swedish = nonogram.build(settings, randomFor('nonogram', 'K7Q2'), contextFor('sv'));
    expect(textsOf(swedish.answers?.elements ?? []).map((t) => t.text)).toContain(picture?.sv);
    const composed = composeFor(nonogram, settings, { answers: 'none', heading: 'Nonogram' });
    expect(textsOf(composed.content.elements).some((t) => t.text === picture?.en)).toBe(false);
  });

  it('fills exactly the picture cells in the answers', () => {
    const puzzle = make({ picture: 'random', size: 10 }, 'K7Q2');
    const build = nonogram.build(
      { picture: 'random', size: 10 },
      randomFor('nonogram', 'K7Q2'),
      contextFor(),
    );
    const filled = build.answers?.elements
      .filter((e) => e.type === 'shape' && e.name === 'Filled cells')
      .reduce((sum, e) => sum + (e.type === 'shape' ? Math.round(e.width / e.height) : 0), 0);
    expect(filled).toBe(puzzle.grid.flat().filter(Boolean).length);
  });

  it('has Swedish and English texts and notes a missing size', () => {
    for (const locale of ['sv', 'en'] as const) {
      expect(nonogramDefinition.printedName(locale)).toBe('Nonogram');
      expect(nonogramDefinition.rules(locale).text.length).toBeGreaterThan(40);
    }
    expect(nonogramDefinition.rules('sv').text).not.toBe(nonogramDefinition.rules('en').text);
    const only10 = NONOGRAM_PICTURES.find((p) => p.bitmaps[15] === undefined);
    expect(only10).toBeDefined();
    const build = nonogram.build(
      { picture: only10?.id ?? '', size: 15 },
      randomFor('nonogram', 'K7Q2'),
      contextFor(),
    );
    expect(build.notes).toHaveLength(1);
  });
});
