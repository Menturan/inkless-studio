import { migrateDocument, migrateDocumentContent } from '../document/migrate';
import type { DocFormat, DocumentContent, InklessDocument } from '../document/schema';
import { db, type DraftState, type ProjectRow } from './db';
import { CorruptProjectError, ProjectNotFoundError } from './errors';
import { parseProjectRow } from './projectRow';

export interface ProjectSummary {
  id: string;
  name: string;
  updatedAt: string;
  thumbnail: Blob | null;
  /** Page format, so lists can describe a design without loading it. */
  format: DocFormat;
}

/**
 * Result of listing. A row that cannot be read back is left out of `projects` and its id is
 * reported in `corruptIds`, so one damaged project never hides the others; the UI can offer to
 * delete it (`deleteProject` works without reading the row).
 */
export interface ProjectListing {
  projects: ProjectSummary[];
  corruptIds: string[];
}

function now(): string {
  return new Date().toISOString();
}

function toRow(
  document: InklessDocument,
  thumbnail: Blob | null,
  draft: DraftState | null,
): ProjectRow {
  const row: ProjectRow = {
    id: document.id,
    name: document.name,
    updatedAt: document.updatedAt,
    document,
    thumbnail,
  };
  if (draft !== null) row.draft = draft;
  return row;
}

/** A draft that is saved or renamed has been changed. */
function afterChange(draft: DraftState | null): DraftState | null {
  return draft === null ? null : 'edited';
}

export async function listProjects(): Promise<ProjectListing> {
  const rows = await db.projects.orderBy('updatedAt').reverse().toArray();
  const projects: ProjectSummary[] = [];
  const corruptIds: string[] = [];
  for (const row of rows) {
    try {
      const { document, thumbnail } = parseProjectRow(row, row.id);
      projects.push({
        id: document.id,
        name: document.name,
        updatedAt: document.updatedAt,
        thumbnail,
        format: document.format,
      });
    } catch (error) {
      if (!(error instanceof CorruptProjectError)) throw error;
      corruptIds.push(error.projectId);
      console.error(error);
    }
  }
  return { projects, corruptIds };
}

/** Like `getProject` but `undefined` when missing (for live queries). */
export async function findProject(id: string): Promise<InklessDocument | undefined> {
  const row = await db.projects.get(id);
  return row === undefined ? undefined : parseProjectRow(row, id).document;
}

export async function getProject(id: string): Promise<InklessDocument> {
  const document = await findProject(id);
  if (document === undefined) throw new ProjectNotFoundError(id);
  return document;
}

/**
 * Stores a new design. `draft`: a design the user just made and has not chosen to keep yet; the
 * editor asks the first time it is left (`isDraftProject`, `keepProject`).
 */
export async function createProject(
  content: DocumentContent,
  options: { draft?: boolean } = {},
): Promise<InklessDocument> {
  const timestamp = now();
  const document = migrateDocument({
    ...migrateDocumentContent(content),
    id: crypto.randomUUID(),
    createdAt: timestamp,
    updatedAt: timestamp,
  });
  await db.projects.add(toRow(document, null, options.draft === true ? 'untouched' : null));
  return document;
}

/**
 * Saves an existing project and bumps `updatedAt`. `thumbnail`: a Blob replaces it, `null`
 * clears it, `undefined` keeps the stored one.
 */
export async function saveProject(
  document: InklessDocument,
  thumbnail?: Blob | null,
): Promise<InklessDocument> {
  const saved = migrateDocument({ ...document, updatedAt: now() });
  await db.transaction('rw', db.projects, async () => {
    const existing = await db.projects.get(saved.id);
    if (existing === undefined) throw new ProjectNotFoundError(saved.id);
    const parsed = parseProjectRow(existing, saved.id);
    const kept = thumbnail === undefined ? parsed.thumbnail : thumbnail;
    await db.projects.put(toRow(saved, kept, afterChange(parsed.draft)));
  });
  return saved;
}

export async function renameProject(id: string, name: string): Promise<InklessDocument> {
  return db.transaction('rw', db.projects, async () => {
    const row = await db.projects.get(id);
    if (row === undefined) throw new ProjectNotFoundError(id);
    const { document, thumbnail, draft } = parseProjectRow(row, id);
    const renamed = migrateDocument({ ...document, name, updatedAt: now() });
    await db.projects.put(toRow(renamed, thumbnail, afterChange(draft)));
    return renamed;
  });
}

export async function duplicateProject(id: string): Promise<InklessDocument> {
  return db.transaction('rw', db.projects, async () => {
    const row = await db.projects.get(id);
    if (row === undefined) throw new ProjectNotFoundError(id);
    const { document, thumbnail } = parseProjectRow(row, id);
    const timestamp = now();
    const copy = migrateDocument({
      ...document,
      id: crypto.randomUUID(),
      // Leave room for the suffix within the 100 character name limit.
      name: `${document.name.slice(0, 95)} copy`,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    await db.projects.add(toRow(copy, thumbnail, null));
    return copy;
  });
}

/**
 * `kept` for an ordinary design; for a new one the user has not chosen to keep yet, whether it
 * was changed since it was made.
 */
export async function getDraftState(id: string): Promise<DraftState | 'kept'> {
  const row = await db.projects.get(id);
  if (row === undefined) throw new ProjectNotFoundError(id);
  return parseProjectRow(row, id).draft ?? 'kept';
}

/** The user chose to keep a new design: it is an ordinary design from now on. */
export async function keepProject(id: string): Promise<void> {
  await db.transaction('rw', db.projects, async () => {
    const row = await db.projects.get(id);
    if (row === undefined) throw new ProjectNotFoundError(id);
    const { document, thumbnail } = parseProjectRow(row, id);
    await db.projects.put(toRow(document, thumbnail, null));
  });
}

export async function deleteProject(id: string): Promise<void> {
  await db.transaction('rw', db.projects, async () => {
    if ((await db.projects.get(id)) === undefined) throw new ProjectNotFoundError(id);
    await db.projects.delete(id);
  });
}
