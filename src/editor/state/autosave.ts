import type { DocumentContent, InklessDocument } from '../../document/schema';
import type { EditorStore } from './editorStore';

export const AUTOSAVE_DELAY_MS = 800;

export interface AutosaverOptions {
  store: EditorStore;
  /** The stored document the editor opened (identity and timestamps). */
  base: Pick<InklessDocument, 'id' | 'createdAt' | 'updatedAt'>;
  /** Persists the document; a `Blob` thumbnail replaces the stored one, `undefined` keeps it. */
  save: (document: InklessDocument, thumbnail: Blob | undefined) => Promise<unknown>;
  /** A small picture of the page, or `null` when none can be made right now. */
  getThumbnail: () => Promise<Blob | null>;
  /** Called when saving failed (the editor tells the user). */
  onError: () => void;
  delayMs?: number;
}

export interface Autosaver {
  /** Saves now if there is anything unsaved; resolves when the document is stored. */
  flush: () => Promise<void>;
  dispose: () => void;
}

/**
 * Saves the document ~800 ms after the last change and keeps `saveStatus` in the store up to
 * date. A change made while saving is picked up by the next round.
 */
export function createAutosaver({
  store,
  base,
  save,
  getThumbnail,
  onError,
  delayMs = AUTOSAVE_DELAY_MS,
}: AutosaverOptions): Autosaver {
  let savedContent: DocumentContent = store.getState().content;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | null = null;
  let failed = false;

  const isDirty = () => store.getState().content !== savedContent;

  const clearTimer = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };

  const run = async (): Promise<void> => {
    const content = store.getState().content;
    store.getState().setSaveStatus('saving');
    try {
      const thumbnail = await getThumbnail().catch((error: unknown) => {
        console.error(error);
        return null;
      });
      await save(
        {
          ...content,
          id: base.id,
          createdAt: base.createdAt,
          updatedAt: base.updatedAt,
        },
        thumbnail ?? undefined,
      );
      savedContent = content;
      failed = false;
    } catch (error) {
      console.error(error);
      failed = true;
      store.getState().setSaveStatus('error');
      onError();
      return;
    }
    store.getState().setSaveStatus(isDirty() ? 'unsaved' : 'saved');
    if (isDirty()) schedule();
  };

  const start = (): Promise<void> => {
    running ??= run().finally(() => {
      running = null;
    });
    return running;
  };

  function schedule(): void {
    clearTimer();
    timer = setTimeout(() => {
      timer = undefined;
      if (isDirty()) void start();
    }, delayMs);
  }

  const unsubscribe = store.subscribe((state, previous) => {
    if (state.content === previous.content) return;
    if (!isDirty()) {
      // Undone back to the saved state.
      clearTimer();
      if (running === null) state.setSaveStatus('saved');
      return;
    }
    if (state.saveStatus !== 'saving') state.setSaveStatus('unsaved');
    schedule();
  });

  return {
    flush: async () => {
      clearTimer();
      for (;;) {
        if (running !== null) await running;
        else if (isDirty()) await start();
        else return;
        if (failed) return;
      }
    },
    dispose: () => {
      clearTimer();
      unsubscribe();
    },
  };
}
