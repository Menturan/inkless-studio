import { z } from '../lib/zod';
import { db } from './db';

/** How many printed puzzles of one kind are kept; the oldest go. */
export const PUZZLE_HISTORY_LIMIT = 20;

/** Everything needed to compose a puzzle again exactly as it was printed. */
export const puzzleSnapshotSchema = z.object({
  kind: z.string().min(1),
  settings: z.unknown(),
  heading: z.string(),
  footer: z.string(),
  printRules: z.boolean(),
  answers: z.enum(['none', 'separate', 'bottom']),
  answersQr: z.boolean(),
  code: z.string(),
  /** The print language of the device (or of the QR link) at the time. */
  locale: z.enum(['sv', 'en']),
});
export type PuzzleSnapshot = z.infer<typeof puzzleSnapshotSchema>;

export const puzzleHistoryRowSchema = puzzleSnapshotSchema.extend({
  id: z.number().int(),
  /** ISO 8601. */
  printedAt: z.string().min(1),
  /** The build's short settings description, e.g. "Hard". */
  label: z.string(),
});
export type PuzzleHistoryRow = z.infer<typeof puzzleHistoryRowSchema>;

/** What a print records: the snapshot and its label. */
export type PuzzlePrintEntry = PuzzleSnapshot & { label: string };

function sameCopy(row: PuzzleHistoryRow, entry: PuzzlePrintEntry): boolean {
  return (
    row.code === entry.code &&
    row.heading === entry.heading &&
    row.footer === entry.footer &&
    JSON.stringify(row.settings) === JSON.stringify(entry.settings)
  );
}

function readable(rows: unknown[]): PuzzleHistoryRow[] {
  return rows.flatMap((row) => {
    const parsed = puzzleHistoryRowSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Newest first; unreadable rows are skipped. */
export async function listPuzzleHistory(kind: string): Promise<PuzzleHistoryRow[]> {
  const rows = readable(await db.puzzleHistory.where('kind').equals(kind).toArray());
  return rows.sort((a, b) => b.printedAt.localeCompare(a.printedAt) || b.id - a.id);
}

/**
 * Records a print. The same copy (kind, code, settings, heading, footer) updates its row instead
 * of adding one; only the newest `PUZZLE_HISTORY_LIMIT` of the kind are kept.
 */
export async function recordPuzzlePrint(entry: PuzzlePrintEntry): Promise<void> {
  const snapshot = puzzleSnapshotSchema.parse(entry);
  const printedAt = new Date().toISOString();
  await db.transaction('rw', db.puzzleHistory, async () => {
    const rows = readable(await db.puzzleHistory.where('kind').equals(entry.kind).toArray());
    const row: Omit<PuzzleHistoryRow, 'id'> = { ...snapshot, label: entry.label, printedAt };
    const existing = rows.find((candidate) => sameCopy(candidate, entry));
    if (existing === undefined) {
      await db.puzzleHistory.add(row);
    } else {
      await db.puzzleHistory.put({ ...row, id: existing.id });
    }
    const newest = await listPuzzleHistory(entry.kind);
    const surplus = newest.slice(PUZZLE_HISTORY_LIMIT).map((old) => old.id);
    if (surplus.length > 0) await db.puzzleHistory.bulkDelete(surplus);
  });
}
