import { Button, Center, Loader, Stack, Text, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { documentContentSchema, type InklessDocument } from '../document/schema';
import { setUpdateBlocker } from '../lib/appUpdate';
import { findProject, saveProject } from '../storage';
import type { EditorPageProps } from './api';
import type { CanvasHandle } from './canvas/EditorCanvas';
import { EditorShell } from './EditorShell';
import { createAutosaver, type Autosaver } from './state/autosave';
import { createEditorStore } from './state/editorStore';
import { EditorStoreProvider } from './state/EditorStoreProvider';
import { SaveDraftDialog } from './ui/SaveDraftDialog';
import { useNewDesignGuard } from './useNewDesignGuard';

type LoadState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'unreadable' }
  | { status: 'ready'; document: InklessDocument };

function Notice({ title, text }: { title: string; text: string }) {
  return (
    <Center h="100dvh" p="lg">
      <Stack align="center" gap="sm" maw={420} ta="center">
        <Title order={2}>{title}</Title>
        <Text>{text}</Text>
        <Button component={Link} to="/" size="md">
          Back to my designs
        </Button>
      </Stack>
    </Center>
  );
}

function LoadedEditor({ document: stored }: { document: InklessDocument }) {
  const navigate = useNavigate();
  const [store] = useState(() => createEditorStore(stored.id, documentContentSchema.parse(stored)));
  const canvasRef = useRef<CanvasHandle>(null);
  const autosaverRef = useRef<Autosaver | null>(null);

  useEffect(() => {
    const autosaver = createAutosaver({
      store,
      base: stored,
      save: (document, thumbnail) => saveProject(document, thumbnail),
      getThumbnail: () => canvasRef.current?.captureThumbnail() ?? Promise.resolve(null),
      onError: () => {
        notifications.show({
          color: 'red',
          title: 'Not saved',
          message: 'Your changes could not be saved on this device. Try again in a moment.',
        });
      },
    });
    autosaverRef.current = autosaver;
    setUpdateBlocker(() => store.getState().saveStatus !== 'saved');
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') void autosaver.flush();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      setUpdateBlocker(() => false);
      // Best effort: the canvas may already be gone, then the old thumbnail is kept.
      void autosaver.flush();
      autosaver.dispose();
      autosaverRef.current = null;
    };
  }, [store, stored]);

  /** Saves, then leaves; stays here when saving failed so nothing is lost. */
  const leaveTo = async (path: string) => {
    await autosaverRef.current?.flush();
    if (store.getState().saveStatus === 'error') return;
    void navigate(path);
  };

  const saveDialog = useNewDesignGuard({ documentId: stored.id, store, autosaverRef });

  return (
    <EditorStoreProvider store={store}>
      <SaveDraftDialog {...saveDialog} />
      <EditorShell
        canvasRef={canvasRef}
        onBack={() => {
          void leaveTo('/');
        }}
        onPrint={() => {
          void leaveTo(`/print/${stored.id}`);
        }}
      />
    </EditorStoreProvider>
  );
}

/** The whole editor screen for one stored design (contract: `api.ts`). */
export function EditorPage({ documentId }: EditorPageProps) {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  useEffect(() => {
    let stale = false;
    findProject(documentId)
      .then((document) => {
        if (stale) return;
        setState(document === undefined ? { status: 'missing' } : { status: 'ready', document });
      })
      .catch((error: unknown) => {
        console.error(error);
        if (stale) return;
        setState({ status: 'unreadable' });
      });
    return () => {
      stale = true;
    };
  }, [documentId]);

  switch (state.status) {
    case 'loading':
      return (
        <Center h="100dvh">
          <Loader color="ink" aria-label="Loading design" />
        </Center>
      );
    case 'missing':
      return (
        <Notice
          title="This design no longer exists"
          text="It may have been deleted. You can start a new one from your designs."
        />
      );
    case 'unreadable':
      return (
        <Notice
          title="This design cannot be opened"
          text="Its data is damaged. You can delete it from your designs."
        />
      );
    case 'ready':
      return <LoadedEditor key={state.document.id} document={state.document} />;
  }
}
