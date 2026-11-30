import { z } from '../lib/zod';

/** Checked at parse time against the current global `Blob`. */
export const blobSchema = z.custom<Blob>((value) => value instanceof Blob, 'Expected a Blob');
