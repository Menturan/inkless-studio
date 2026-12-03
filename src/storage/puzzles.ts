import { z } from '../lib/zod';
import { db } from './db';

/** What a puzzle page remembers for one kind; `kind` and `settings` are interpreted by the app. */
export const puzzleRowSchema = z.object({
  kind: z.string().min(1),
  settings: z.unknown(),
  heading: z.string(),
  footer: z.string(),
  printRules: z.boolean(),
  answers: z.enum(['none', 'separate', 'bottom']),
  code: z.string(),
  /** Rows stored before the QR code existed read as false. */
  answersQr: z.boolean().catch(false),
  printSettings: z.object({
    darkness: z.number().int().min(1).max(5),
    mode: z.enum(['1bpp', '4bpp']),
  }),
});
export type PuzzleRow = z.infer<typeof puzzleRowSchema>;

/** The stored row, or `undefined` when there is none or it is unreadable (use defaults then). */
export async function getPuzzleRow(kind: string): Promise<PuzzleRow | undefined> {
  const stored = await db.puzzles.get(kind);
  const parsed = puzzleRowSchema.safeParse(stored);
  return parsed.success ? parsed.data : undefined;
}

export async function savePuzzleRow(row: PuzzleRow): Promise<void> {
  await db.puzzles.put(puzzleRowSchema.parse(row));
}

/** Reads the row fresh (or starts from `fallback`, the page's defaults), merges the patch and saves. */
export async function updatePuzzleRow(
  kind: string,
  patch: Partial<Omit<PuzzleRow, 'kind'>>,
  fallback: PuzzleRow,
): Promise<void> {
  const fresh = (await getPuzzleRow(kind)) ?? fallback;
  await savePuzzleRow({ ...fresh, ...patch, kind });
}
