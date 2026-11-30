import { useCallback, useEffect, useState } from 'react';
import { requestPersistentStorage } from '../../lib/requestPersistentStorage';

/** `null` while unknown. */
export type PersistedState = boolean | null;

async function readPersisted(): Promise<PersistedState> {
  if (!('storage' in navigator)) return null;
  try {
    return await navigator.storage.persisted();
  } catch {
    return null;
  }
}

/** Whether the browser promised to keep this app's data, and a way to ask it to. */
export function usePersistedStorage(): { persisted: PersistedState; request: () => Promise<void> } {
  const [persisted, setPersisted] = useState<PersistedState>(null);
  useEffect(() => {
    let cancelled = false;
    void readPersisted().then((value) => {
      if (!cancelled) setPersisted(value);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const request = useCallback(async () => {
    setPersisted(await requestPersistentStorage());
  }, []);
  return { persisted, request };
}
