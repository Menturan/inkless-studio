import { migrateDocument, migrateDocumentContent } from '../document/migrate';
import type { DocFormat, DocumentContent, InklessDocument } from '../document/schema';
import { db, type ProjectRow } from './db';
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

function toRow(document: InklessDocument, thumbnail: Blob | null): ProjectRow {
  return {
    id: document.id,
    name: document.name,
    updatedAt: document.updatedAt,
    document,
    thumbnail,
  };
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

export async function createProject(content: DocumentContent): Promise<InklessDocument> {
  const timestamp = now();
  const document = migrateDocument({
    ...migrateDocumentContent(content),
    id: crypto.randomUUID(),
    createdAt: timestamp,
    updatedAt: timestamp,
  });
  await db.projects.add(toRow(document, null));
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
    const kept =
      thumbnail === undefined ? parseProjectRow(existing, saved.id).thumbnail : thumbnail;
    await db.projects.put(toRow(saved, kept));
  });
  return saved;
}

export async function renameProject(id: string, name: string): Promise<InklessDocument> {
  return db.transaction('rw', db.projects, async () => {
    const row = await db.projects.get(id);
    if (row === undefined) throw new ProjectNotFoundError(id);
    const { document, thumbnail } = parseProjectRow(row, id);
    const renamed = migrateDocument({ ...document, name, updatedAt: now() });
    await db.projects.put(toRow(renamed, thumbnail));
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
    await db.projects.add(toRow(copy, thumbnail));
    return copy;
  });
}

export async function deleteProject(id: string): Promise<void> {
  await db.transaction('rw', db.projects, async () => {
    if ((await db.projects.get(id)) === undefined) throw new ProjectNotFoundError(id);
    await db.projects.delete(id);
  });
}
