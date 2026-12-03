import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { InklessDatabase, db } from './db';
import { createProject, listProjects } from './projects';
import { getPuzzleRow, savePuzzleRow, updatePuzzleRow, type PuzzleRow } from './puzzles';
import { makeContent, setUpEmptyDatabase } from './testFixtures';

setUpEmptyDatabase();

const ROW: PuzzleRow = {
  kind: 'sudoku',
  settings: { level: 'easy' },
  heading: 'Sudoku',
  footer: '',
  printRules: true,
  answers: 'separate',
  code: 'ab12',
  answersQr: false,
  printSettings: { darkness: 3, mode: '1bpp' },
};

describe('puzzle rows', () => {
  it('reads undefined when nothing is stored', async () => {
    expect(await getPuzzleRow('sudoku')).toBeUndefined();
  });

  it('saves and reads a row back', async () => {
    await savePuzzleRow(ROW);
    expect(await getPuzzleRow('sudoku')).toEqual(ROW);
  });

  it('reads a row stored before the QR option as answersQr false, keeping the rest', async () => {
    const old: Record<string, unknown> = { ...ROW, answersQr: true };
    delete old.answersQr;
    await db.puzzles.put(old);
    expect(await getPuzzleRow('sudoku')).toEqual({ ...ROW, answersQr: false });
  });

  it('reads a broken row as undefined', async () => {
    const broken = { kind: 'sudoku', heading: 5 };
    await db.puzzles.put(broken);
    expect(await getPuzzleRow('sudoku')).toBeUndefined();
  });

  it('merges a patch into the fresh row', async () => {
    await savePuzzleRow(ROW);
    await updatePuzzleRow('sudoku', { heading: 'Hard one' }, { ...ROW, heading: 'fallback' });
    expect(await getPuzzleRow('sudoku')).toEqual({ ...ROW, heading: 'Hard one' });
  });

  it('starts from the fallback when no row exists', async () => {
    await updatePuzzleRow('sudoku', { footer: 'Have fun' }, ROW);
    expect(await getPuzzleRow('sudoku')).toEqual({ ...ROW, footer: 'Have fun' });
  });
});

describe('database version 2', () => {
  it('keeps existing projects when upgrading from version 1', async () => {
    await createProject(makeContent({ name: 'Old design' }));
    db.close();
    await Dexie.delete('upgrade-test');
    const v1 = new Dexie('upgrade-test');
    v1.version(1).stores({
      projects: 'id, updatedAt, name',
      images: 'id',
      mediaProfiles: 'id',
      settings: 'key',
    });
    await v1.open();
    await v1.table('projects').put({ id: 'p1', name: 'Kept', updatedAt: 'x' });
    v1.close();
    const upgraded = new InklessDatabase('upgrade-test');
    await upgraded.open();
    expect(await upgraded.projects.count()).toBe(1);
    expect(await upgraded.puzzles.count()).toBe(0);
    upgraded.close();
    await Dexie.delete('upgrade-test');
    await db.open();
    expect((await listProjects()).projects).toHaveLength(1);
  });
});
