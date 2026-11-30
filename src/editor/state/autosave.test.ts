import { afterEach, describe, expect, it, vi } from 'vitest';
import { setUpdateBlocker, resetAppUpdateForTests } from '../../lib/appUpdate';
import { createProject, getProject, saveProject } from '../../storage';
import { setUpEmptyDatabase } from '../../storage/testFixtures';
import { createDocumentContent, createShapeElement } from '../factories';
import { AUTOSAVE_DELAY_MS, createAutosaver } from './autosave';
import { createEditorStore } from './editorStore';

setUpEmptyDatabase();

async function setup(save = saveProject) {
  const stored = await createProject(
    createDocumentContent({ kind: 'strip', lengthDots: 500 }, 'Saved'),
  );
  const store = createEditorStore(stored.id, createDocumentContent(stored.format, stored.name));
  const onError = vi.fn();
  // Only the debounce timer is faked; fake-indexeddb keeps running on real scheduling.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const autosaver = createAutosaver({
    store,
    base: stored,
    save: (document, thumbnail) => save(document, thumbnail),
    getThumbnail: () => Promise.resolve(null),
    onError,
  });
  return { stored, store, autosaver, onError };
}

describe('autosave', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('saves once, 800 ms after the last change', async () => {
    const { stored, store, autosaver } = await setup();
    store.getState().addElement(createShapeElement({ width: 384, height: 500 }));
    expect(store.getState().saveStatus).toBe('unsaved');
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS - 100);
    store.getState().rename('Second');
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS - 100);
    await vi.advanceTimersByTimeAsync(200);
    await vi.waitFor(() => {
      expect(store.getState().saveStatus).toBe('saved');
    });
    const document = await getProject(stored.id);
    expect(document.name).toBe('Second');
    expect(document.elements).toHaveLength(1);
    expect(store.getState().saveStatus).toBe('saved');
    autosaver.dispose();
  });

  it('flushes at once', async () => {
    const { stored, store, autosaver } = await setup();
    store.getState().rename('Now');
    const flushed = autosaver.flush();
    await flushed;
    expect((await getProject(stored.id)).name).toBe('Now');
    expect(store.getState().saveStatus).toBe('saved');
    autosaver.dispose();
  });

  it('shows an error and tells the user when saving fails, then retries on the next change', async () => {
    const save = vi
      .fn<typeof saveProject>()
      .mockRejectedValueOnce(new Error('disk full'))
      .mockResolvedValue(undefined as never);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { store, autosaver, onError } = await setup(save);
    store.getState().rename('A');
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS + 50);
    expect(store.getState().saveStatus).toBe('error');
    expect(onError).toHaveBeenCalledTimes(1);
    store.getState().rename('B');
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS + 50);
    expect(store.getState().saveStatus).toBe('saved');
    autosaver.dispose();
  });

  it('reports saved again when undone back to the stored state', async () => {
    const { store, autosaver } = await setup();
    store.getState().rename('Changed');
    store.getState().undo();
    expect(store.getState().saveStatus).toBe('saved');
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS + 50);
    autosaver.dispose();
  });
});

describe('update blocker', () => {
  afterEach(() => {
    resetAppUpdateForTests();
  });

  it('blocks silent updates exactly while the status is not saved', async () => {
    const { store, autosaver } = await setup();
    const blocks = () => store.getState().saveStatus !== 'saved';
    setUpdateBlocker(blocks);
    expect(blocks()).toBe(false);
    store.getState().rename('Edit');
    expect(blocks()).toBe(true);
    const flushed = autosaver.flush();
    await flushed;
    expect(blocks()).toBe(false);
    autosaver.dispose();
  });
});
