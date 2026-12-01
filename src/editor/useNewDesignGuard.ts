import { notifications } from '@mantine/notifications';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useBlocker } from 'react-router';
import { deleteProject, getDraftState, keepProject } from '../storage';
import { suggestedDesignName } from './draftName';
import type { Autosaver } from './state/autosave';
import type { EditorStore } from './state/editorStore';

function showError(message: string) {
  notifications.show({ color: 'red', title: 'That did not work', message });
}

/**
 * Leaving a new design (a draft) asks whether to keep it, by every way back: the app's back
 * arrow, the phone's back gesture and the browser's back button (`useBlocker`). Going to Print
 * does not ask. A draft left without any change is deleted without asking. Returns what the
 * save dialog needs.
 */
export function useNewDesignGuard({
  documentId,
  store,
  autosaverRef,
}: {
  documentId: string;
  store: EditorStore;
  autosaverRef: RefObject<Autosaver | null>;
}) {
  // `null` until the stored flag is read; leaving before then saves silently as before.
  const [draft, setDraft] = useState<boolean | null>(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [suggestedName, setSuggestedName] = useState('');
  // A different name when leaving means the user renamed the design; the dialog keeps it.
  const [openedName] = useState(() => store.getState().content.name);
  const handling = useRef(false);

  useEffect(() => {
    let stale = false;
    getDraftState(documentId)
      .then((state) => {
        if (!stale) setDraft(state !== 'kept');
      })
      .catch((error: unknown) => {
        console.error(error);
      });
    return () => {
      stale = true;
    };
  }, [documentId]);

  const blocker = useBlocker(
    ({ nextLocation }) => draft === true && !nextLocation.pathname.startsWith('/print/'),
  );

  /** Deletes the draft; the autosaver is stopped first so nothing writes the row back. */
  const discard = useCallback(async () => {
    autosaverRef.current?.dispose();
    await deleteProject(documentId);
  }, [documentId, autosaverRef]);

  useEffect(() => {
    if (blocker.state !== 'blocked' || handling.current) return;
    handling.current = true;
    const decide = async () => {
      await autosaverRef.current?.flush();
      if (store.getState().saveStatus === 'error') {
        blocker.reset();
        return;
      }
      if ((await getDraftState(documentId)) === 'untouched') {
        const { name } = store.getState().content;
        await discard();
        notifications.show({ message: `Deleted "${name}". It had nothing in it.` });
        blocker.proceed();
        return;
      }
      setSuggestedName(suggestedDesignName(store.getState().content, openedName));
      setAsking(true);
    };
    decide()
      .catch((error: unknown) => {
        console.error(error);
        showError('The design could not be checked. Try again.');
        blocker.reset();
      })
      .finally(() => {
        handling.current = false;
      });
  }, [blocker, documentId, store, autosaverRef, discard, openedName]);

  const finish = (action: () => Promise<void>, failure: string) => {
    if (blocker.state !== 'blocked') return;
    setBusy(true);
    action()
      .then(() => {
        setAsking(false);
        setDraft(false);
        blocker.proceed();
      })
      .catch((error: unknown) => {
        console.error(error);
        showError(failure);
      })
      .finally(() => {
        setBusy(false);
      });
  };

  return {
    opened: asking,
    suggestedName,
    busy,
    onSave: (name: string) => {
      finish(async () => {
        store.getState().rename(name);
        await autosaverRef.current?.flush();
        if (store.getState().saveStatus === 'error') throw new Error('Saving failed');
        await keepProject(documentId);
      }, 'The design could not be saved. Try again.');
    },
    onDiscard: () => {
      finish(discard, 'The design could not be deleted. Try again.');
    },
    onKeepEditing: () => {
      setAsking(false);
      if (blocker.state === 'blocked') blocker.reset();
    },
  };
}
