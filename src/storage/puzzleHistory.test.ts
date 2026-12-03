import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TEST_NOW } from '../test/setup';
import { InklessDatabase, db } from './db';
import {
  listPuzzleHistory,
  PUZZLE_HISTORY_LIMIT,
  recordPuzzlePrint,
  type PuzzlePrintEntry,
} from './puzzleHistory';
import { setUpEmptyDatabase } from './testFixtures';

setUpEmptyDatabase();

const ENTRY: PuzzlePrintEntry = {
  kind: 'sudoku',
  label: 'Hard',
  settings: { level: 'hard' },
  heading: 'Sunday sudoku',
  footer: '',
  printRules: false,
  answers: 'separate',
  answersQr: true,
  code: 'K7Q2',
  locale: 'en',
};

/** Moves the pinned clock forward so each print gets its own time. */
function minutesAfterStart(minutes: number): void {
  vi.setSystemTime(new Date(TEST_NOW.getTime() + minutes * 60_000));
}

beforeEach(() => {
  minutesAfterStart(0);
});

describe('puzzle history', () => {
  it('is empty at first', async () => {
    expect(await listPuzzleHistory('sudoku')).toEqual([]);
  });

  it('adds a print with its time from the clock', async () => {
    await recordPuzzlePrint(ENTRY);
    const rows = await listPuzzleHistory('sudoku');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ ...ENTRY, printedAt: TEST_NOW.toISOString() });
  });

  it('lists the newest first', async () => {
    await recordPuzzlePrint({ ...ENTRY, code: 'AAAA' });
    minutesAfterStart(1);
    await recordPuzzlePrint({ ...ENTRY, code: 'BBBB' });
    minutesAfterStart(2);
    await recordPuzzlePrint({ ...ENTRY, code: 'CCCC' });
    expect((await listPuzzleHistory('sudoku')).map((row) => row.code)).toEqual([
      'CCCC',
      'BBBB',
      'AAAA',
    ]);
  });

  it('updates the same copy instead of adding one, and moves it to the top', async () => {
    await recordPuzzlePrint(ENTRY);
    minutesAfterStart(1);
    await recordPuzzlePrint({ ...ENTRY, code: 'OTHR' });
    minutesAfterStart(2);
    await recordPuzzlePrint({ ...ENTRY, label: 'Hard, again', printRules: true });
    const rows = await listPuzzleHistory('sudoku');
    expect(rows.map((row) => row.code)).toEqual(['K7Q2', 'OTHR']);
    expect(rows[0]).toMatchObject({
      label: 'Hard, again',
      printRules: true,
      printedAt: new Date(TEST_NOW.getTime() + 2 * 60_000).toISOString(),
    });
  });

  it('adds a row when the settings, heading or footer differ', async () => {
    await recordPuzzlePrint(ENTRY);
    await recordPuzzlePrint({ ...ENTRY, settings: { level: 'easy' } });
    await recordPuzzlePrint({ ...ENTRY, heading: 'Monday' });
    await recordPuzzlePrint({ ...ENTRY, footer: 'Have fun' });
    expect(await listPuzzleHistory('sudoku')).toHaveLength(4);
  });

  it('keeps the 20 newest of a kind and leaves other kinds alone', async () => {
    await recordPuzzlePrint({ ...ENTRY, kind: 'maze', code: 'MAZE' });
    for (let index = 0; index < PUZZLE_HISTORY_LIMIT + 3; index += 1) {
      minutesAfterStart(index + 1);
      await recordPuzzlePrint({ ...ENTRY, code: `C${String(index).padStart(3, '0')}` });
    }
    const rows = await listPuzzleHistory('sudoku');
    expect(rows).toHaveLength(PUZZLE_HISTORY_LIMIT);
    expect(rows[0]?.code).toBe('C022');
    expect(rows[PUZZLE_HISTORY_LIMIT - 1]?.code).toBe('C003');
    expect(await listPuzzleHistory('maze')).toHaveLength(1);
  });

  it('skips a broken row', async () => {
    await recordPuzzlePrint(ENTRY);
    const broken = { id: 99, kind: 'sudoku', printedAt: 'x', heading: 5 };
    await db.puzzleHistory.put(broken);
    const rows = await listPuzzleHistory('sudoku');
    expect(rows.map((row) => row.code)).toEqual(['K7Q2']);
  });
});

describe('database version 3', () => {
  it('has an empty history after upgrading from version 2', async () => {
    const upgraded = new InklessDatabase('history-upgrade-test');
    await upgraded.open();
    expect(await upgraded.puzzleHistory.count()).toBe(0);
    upgraded.close();
    await upgraded.delete();
  });
});
