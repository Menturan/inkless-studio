import { useEffect } from 'react';
import { requestPersistentStorage } from './requestPersistentStorage';
import { useIsStandalone } from './useIsStandalone';

/**
 * Requests persistent storage once at start, only for the installed (home-screen) app. A
 * browser tab keeps the default, evictable storage. Use in the Firebase build only: the
 * prototype stores nothing.
 */
export function usePersistentStorage(): void {
  const standalone = useIsStandalone();
  useEffect(() => {
    if (standalone) {
      void requestPersistentStorage();
    }
  }, [standalone]);
}
