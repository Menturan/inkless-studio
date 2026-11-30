import { migrateDocument } from '../document/migrate';
import type { InklessDocument } from '../document/schema';
import { z } from '../lib/zod';
import { blobSchema } from './blobSchema';
import { CorruptProjectError } from './errors';

const projectRowSchema = z.object({
  id: z.string().min(1),
  document: z.unknown(),
  thumbnail: blobSchema.nullable(),
});

export interface ParsedProjectRow {
  document: InklessDocument;
  thumbnail: Blob | null;
}

/** Validates a row read from IndexedDB. Throws `CorruptProjectError` if it is unusable. */
export function parseProjectRow(raw: unknown, fallbackId: string): ParsedProjectRow {
  try {
    const row = projectRowSchema.parse(raw);
    const document = migrateDocument(row.document);
    if (document.id !== row.id) throw new Error('Row id differs from document id');
    return { document, thumbnail: row.thumbnail };
  } catch (error) {
    const id = z.object({ id: z.string() }).safeParse(raw);
    throw new CorruptProjectError(id.success ? id.data.id : fallbackId, error);
  }
}
