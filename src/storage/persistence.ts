import { useLiveQuery } from 'dexie-react-hooks';
import type { InklessDocument } from '../document/schema';
import type { MediaProfile } from '../media/types';
import { listStoredMediaProfiles } from './mediaProfiles';
import { findProject, listProjects, type ProjectListing } from './projects';
import { listPuzzleHistory, type PuzzleHistoryRow } from './puzzleHistory';
import { getPuzzleRow, type PuzzleRow } from './puzzles';
import { getSettings, type Settings } from './settings';

/** Live hooks: each returns `undefined` until the first read finishes, then re-renders on change. */

export function useProjects(): ProjectListing | undefined {
  return useLiveQuery(() => listProjects(), []);
}

/** `undefined` while loading, `null` when no such project exists. */
export function useProject(id: string): InklessDocument | null | undefined {
  return useLiveQuery(async () => (await findProject(id)) ?? null, [id]);
}

/** Stored profiles only; merge with the built-in presets in the caller. */
export function useMediaProfiles(): MediaProfile[] | undefined {
  return useLiveQuery(() => listStoredMediaProfiles(), []);
}

export function useSettings(): Settings | undefined {
  return useLiveQuery(() => getSettings(), []);
}

/** `undefined` while loading, `null` when nothing (readable) is stored for this kind. */
export function usePuzzleRow(kind: string): PuzzleRow | null | undefined {
  return useLiveQuery(async () => (await getPuzzleRow(kind)) ?? null, [kind]);
}

/** The printed puzzles of one kind, newest first; `undefined` while loading. */
export function usePuzzleHistory(kind: string): PuzzleHistoryRow[] | undefined {
  return useLiveQuery(() => listPuzzleHistory(kind), [kind]);
}
