import { describe, expect, it, vi } from 'vitest';
import { TEST_NOW } from '../test/setup';
import { db } from './db';
import { CorruptProjectError, ProjectNotFoundError } from './errors';
import {
  createProject,
  deleteProject,
  duplicateProject,
  getProject,
  getDraftState,
  keepProject,
  listProjects,
  renameProject,
  saveProject,
} from './projects';
import { makeContent, makeDocument, setUpEmptyDatabase } from './testFixtures';

setUpEmptyDatabase();

describe('projects', () => {
  it('creates a project with a fresh id and now as timestamps', async () => {
    const doc = await createProject(makeContent());
    expect(doc.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(doc.createdAt).toBe(TEST_NOW.toISOString());
    expect(doc.updatedAt).toBe(TEST_NOW.toISOString());
    expect(await getProject(doc.id)).toEqual(doc);
  });

  it('gives each project its own id', async () => {
    const a = await createProject(makeContent());
    const b = await createProject(makeContent());
    expect(a.id).not.toBe(b.id);
  });

  it('saves changes, bumps updatedAt and keeps createdAt', async () => {
    const doc = await createProject(makeContent());
    const later = new Date(TEST_NOW.getTime() + 60_000);
    vi.setSystemTime(later);
    const saved = await saveProject({ ...doc, name: 'Renamed in editor' });
    expect(saved.updatedAt).toBe(later.toISOString());
    expect(saved.createdAt).toBe(doc.createdAt);
    expect((await getProject(doc.id)).name).toBe('Renamed in editor');
  });

  it('keeps, replaces and clears the thumbnail', async () => {
    const doc = await createProject(makeContent());
    const thumb = new Blob(['x'], { type: 'image/png' });
    await saveProject(doc, thumb);
    expect((await listProjects()).projects[0]?.thumbnail?.size).toBe(1);
    await saveProject(doc);
    expect((await listProjects()).projects[0]?.thumbnail?.size).toBe(1);
    await saveProject(doc, null);
    expect((await listProjects()).projects[0]?.thumbnail).toBeNull();
  });

  it('refuses to save a project that does not exist', async () => {
    await expect(saveProject(makeDocument())).rejects.toBeInstanceOf(ProjectNotFoundError);
  });

  it('lists newest first with summaries', async () => {
    const first = await createProject(makeContent({ name: 'First' }));
    vi.setSystemTime(new Date(TEST_NOW.getTime() + 1000));
    const second = await createProject(makeContent({ name: 'Second' }));
    vi.setSystemTime(new Date(TEST_NOW.getTime() + 2000));
    await saveProject(first);

    const { projects, corruptIds } = await listProjects();
    expect(corruptIds).toEqual([]);
    expect(projects.map((p) => p.id)).toEqual([first.id, second.id]);
    expect(projects[0]).toEqual({
      id: first.id,
      name: 'First',
      updatedAt: new Date(TEST_NOW.getTime() + 2000).toISOString(),
      thumbnail: null,
      format: first.format,
    });
  });

  it('renames', async () => {
    const doc = await createProject(makeContent());
    vi.setSystemTime(new Date(TEST_NOW.getTime() + 1000));
    const renamed = await renameProject(doc.id, 'New name');
    expect(renamed.name).toBe('New name');
    expect(renamed.updatedAt).not.toBe(doc.updatedAt);
    expect((await listProjects()).projects[0]?.name).toBe('New name');
  });

  it('duplicates with a new id and a "copy" suffix', async () => {
    const doc = await createProject(makeContent({ name: 'Label' }));
    const copy = await duplicateProject(doc.id);
    expect(copy.id).not.toBe(doc.id);
    expect(copy.name).toBe('Label copy');
    expect(copy.elements).toEqual(doc.elements);
    expect((await listProjects()).projects).toHaveLength(2);
  });

  it('keeps a duplicate name within the length limit', async () => {
    const doc = await createProject(makeContent({ name: 'n'.repeat(100) }));
    expect((await duplicateProject(doc.id)).name).toHaveLength(100);
  });

  it('deletes', async () => {
    const doc = await createProject(makeContent());
    await deleteProject(doc.id);
    await expect(getProject(doc.id)).rejects.toBeInstanceOf(ProjectNotFoundError);
    expect((await listProjects()).projects).toEqual([]);
  });

  it('reports missing projects', async () => {
    await expect(getProject('nope')).rejects.toBeInstanceOf(ProjectNotFoundError);
    await expect(renameProject('nope', 'x')).rejects.toBeInstanceOf(ProjectNotFoundError);
    await expect(duplicateProject('nope')).rejects.toBeInstanceOf(ProjectNotFoundError);
    await expect(deleteProject('nope')).rejects.toBeInstanceOf(ProjectNotFoundError);
  });

  describe('corrupt rows', () => {
    async function addCorruptRow(): Promise<void> {
      await db.projects.add({
        id: 'broken',
        name: 'Broken',
        updatedAt: new Date(TEST_NOW.getTime() + 5000).toISOString(),
        document: { schemaVersion: 1, nonsense: true },
        thumbnail: null,
      } as never);
    }

    it('lists the readable projects and reports the corrupt id', async () => {
      const good = await createProject(makeContent());
      await addCorruptRow();
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const { projects, corruptIds } = await listProjects();
      expect(projects.map((p) => p.id)).toEqual([good.id]);
      expect(corruptIds).toEqual(['broken']);
    });

    it('getProject throws CorruptProjectError and the row can still be deleted', async () => {
      await addCorruptRow();
      await expect(getProject('broken')).rejects.toBeInstanceOf(CorruptProjectError);
      await deleteProject('broken');
      expect(await db.projects.count()).toBe(0);
    });
  });

  describe('drafts', () => {
    it('stores a new design as an untouched draft only when asked', async () => {
      const plain = await createProject(makeContent());
      const draft = await createProject(makeContent(), { draft: true });
      expect(await getDraftState(plain.id)).toBe('kept');
      expect(await getDraftState(draft.id)).toBe('untouched');
    });

    it('becomes edited when saved or renamed, and stays a draft until kept', async () => {
      const saved = await createProject(makeContent(), { draft: true });
      await saveProject({ ...saved, name: 'Changed' });
      expect(await getDraftState(saved.id)).toBe('edited');
      const renamed = await createProject(makeContent(), { draft: true });
      await renameProject(renamed.id, 'Janne');
      expect(await getDraftState(renamed.id)).toBe('edited');
      await keepProject(renamed.id);
      expect(await getDraftState(renamed.id)).toBe('kept');
      expect((await getProject(renamed.id)).name).toBe('Janne');
      await saveProject(await getProject(renamed.id));
      expect(await getDraftState(renamed.id)).toBe('kept');
    });

    it('makes copies kept', async () => {
      const draft = await createProject(makeContent(), { draft: true });
      const copy = await duplicateProject(draft.id);
      expect(await getDraftState(copy.id)).toBe('kept');
    });

    it('reports a missing design', async () => {
      await expect(getDraftState('nope')).rejects.toBeInstanceOf(ProjectNotFoundError);
      await expect(keepProject('nope')).rejects.toBeInstanceOf(ProjectNotFoundError);
    });
  });
});
