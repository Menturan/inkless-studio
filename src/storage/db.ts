import Dexie, { type EntityTable } from 'dexie';
import type { InklessDocument } from '../document/schema';
import type { MediaProfile } from '../media/types';

/** Whether a new design was changed since it was made; see `ProjectRow.draft`. */
export type DraftState = 'untouched' | 'edited';

export interface ProjectRow {
  id: string;
  name: string;
  /** ISO 8601, mirrors `document.updatedAt` so it can be indexed. */
  updatedAt: string;
  document: InklessDocument;
  thumbnail: Blob | null;
  /**
   * A new design the user has not chosen to keep yet (asked when leaving it the first time):
   * `untouched` until it is first saved or renamed, then `edited`. Missing means kept.
   */
  draft?: DraftState;
}

export interface ImageRow {
  /** Lowercase hex SHA-256 of the bytes. */
  id: string;
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  byteLength: number;
  /** ISO 8601. */
  createdAt: string;
}

export interface SettingRow {
  key: string;
  value: unknown;
}

/** A puzzle page's remembered settings; the shape is checked on read, see `puzzles.ts`. */
export interface PuzzleStoredRow {
  kind: string;
}

/** A printed puzzle's snapshot; the shape is checked on read, see `puzzleHistory.ts`. */
export interface PuzzleHistoryStoredRow {
  id: number;
  kind: string;
  /** ISO 8601. */
  printedAt: string;
}

export const DATABASE_NAME = 'inkless-studio';

export class InklessDatabase extends Dexie {
  projects!: EntityTable<ProjectRow, 'id'>;
  images!: EntityTable<ImageRow, 'id'>;
  mediaProfiles!: EntityTable<MediaProfile, 'id'>;
  settings!: EntityTable<SettingRow, 'key'>;
  puzzles!: EntityTable<PuzzleStoredRow, 'kind'>;
  puzzleHistory!: EntityTable<PuzzleHistoryStoredRow, 'id'>;

  constructor(name: string = DATABASE_NAME) {
    super(name);
    this.version(1).stores({
      projects: 'id, updatedAt, name',
      images: 'id',
      mediaProfiles: 'id',
      settings: 'key',
    });
    this.version(2).stores({ puzzles: 'kind' });
    this.version(3).stores({ puzzleHistory: '++id, kind, printedAt' });
  }
}

export const db = new InklessDatabase();
