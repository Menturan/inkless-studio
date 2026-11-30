type PersistentStorage = Pick<StorageManager, 'persisted' | 'persist'>;

/**
 * Asks the browser not to evict this origin's storage (the sign-in and Firestore's offline
 * cache live in IndexedDB) when the device runs low on space. A refusal is normal, not an
 * error: nothing is shown or logged. Returns whether storage is persistent afterwards.
 * `storage` replaces the browser's own, for tests.
 */
export async function requestPersistentStorage(storage?: PersistentStorage): Promise<boolean> {
  const manager = storage ?? ('storage' in navigator ? navigator.storage : null);
  if (manager === null) {
    return false;
  }
  try {
    return (await manager.persisted()) || (await manager.persist());
  } catch {
    return false;
  }
}
