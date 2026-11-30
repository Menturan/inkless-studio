import { describe, expect, it, vi } from 'vitest';
import { requestPersistentStorage } from './requestPersistentStorage';

function storageManager(persisted: boolean, grants: boolean) {
  return {
    persisted: vi.fn(() => Promise.resolve(persisted)),
    persist: vi.fn(() => Promise.resolve(grants)),
  };
}

describe('requestPersistentStorage', () => {
  it('asks when storage is not persistent yet', async () => {
    const storage = storageManager(false, true);

    expect(await requestPersistentStorage(storage)).toBe(true);
    expect(storage.persist).toHaveBeenCalledOnce();
  });

  it('does not ask again when storage is already persistent', async () => {
    const storage = storageManager(true, true);

    expect(await requestPersistentStorage(storage)).toBe(true);
    expect(storage.persist).not.toHaveBeenCalled();
  });

  it('treats a refusal as an ordinary answer', async () => {
    const storage = storageManager(false, false);

    expect(await requestPersistentStorage(storage)).toBe(false);
  });

  it('does nothing in a browser without the Storage API', async () => {
    expect(await requestPersistentStorage()).toBe(false);
  });

  it('swallows a rejected request', async () => {
    const storage = {
      persisted: vi.fn(() => Promise.reject(new Error('blocked'))),
      persist: vi.fn(() => Promise.resolve(true)),
    };

    expect(await requestPersistentStorage(storage)).toBe(false);
  });
});
