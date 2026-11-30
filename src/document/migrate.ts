/**
 * Turns stored or imported JSON into a current-version document. Every boundary that reads a
 * document (IndexedDB, `.inkless` import) goes through here, never straight to the schema.
 *
 * Adding schema v2: bump `SCHEMA_VERSION`, keep the v1 schema as a frozen copy, add a step to
 * `MIGRATIONS` that turns a v1 value into a v2 value, and make `parseCurrent` use the v2 schema.
 */
import { z } from '../lib/zod';
import {
  SCHEMA_VERSION,
  documentContentSchema,
  documentSchema,
  type DocumentContent,
  type InklessDocument,
} from './schema';

export class UnsupportedDocumentVersionError extends Error {
  readonly version: unknown;

  constructor(version: unknown) {
    super(`Unsupported document schema version: ${String(version)}`);
    this.name = 'UnsupportedDocumentVersionError';
    this.version = version;
  }
}

export class InvalidDocumentError extends Error {
  readonly issues: readonly z.core.$ZodIssue[];

  constructor(issues: readonly z.core.$ZodIssue[]) {
    super(`Invalid document (${String(issues.length)} issue${issues.length === 1 ? '' : 's'})`);
    this.name = 'InvalidDocumentError';
    this.issues = issues;
  }
}

const versionProbeSchema = z.object({ schemaVersion: z.number().int() });

/**
 * One step per version: turns a value of version N into version N + 1. Empty while only
 * version 1 exists.
 */
const MIGRATIONS: ReadonlyMap<number, (raw: unknown) => unknown> = new Map();

/** Brings `raw` up to `SCHEMA_VERSION` (still unvalidated), or throws. */
function upgradeToCurrent(raw: unknown): unknown {
  const probe = versionProbeSchema.safeParse(raw);
  if (!probe.success) throw new InvalidDocumentError(probe.error.issues);

  let value = raw;
  let version = probe.data.schemaVersion;
  while (version !== SCHEMA_VERSION) {
    const step = MIGRATIONS.get(version);
    if (step === undefined) throw new UnsupportedDocumentVersionError(version);
    value = step(value);
    version += 1;
  }
  return value;
}

function parseWith<S extends z.ZodType>(schema: S, raw: unknown): z.output<S> {
  const result = schema.safeParse(upgradeToCurrent(raw));
  if (!result.success) throw new InvalidDocumentError(result.error.issues);
  return result.data;
}

/** A full document (with id and timestamps). */
export function migrateDocument(raw: unknown): InklessDocument {
  return parseWith(documentSchema, raw);
}

/** A design without identity (template content). Extra keys such as id are dropped. */
export function migrateDocumentContent(raw: unknown): DocumentContent {
  return parseWith(documentContentSchema, raw);
}
