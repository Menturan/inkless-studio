import { afterEach, describe, expect, it, vi } from 'vitest';
import { keepScreenOn } from './screenWakeLock';

class FakeSentinel extends EventTarget {
  released = false;
  readonly type = 'screen' as const;
  onrelease = null;
  release = vi.fn(() => {
    this.released = true;
    return Promise.resolve();
  });
}

function installWakeLock(request: () => Promise<FakeSentinel>) {
  const requestMock = vi.fn(request);
  vi.stubGlobal('navigator', { wakeLock: { request: requestMock } });
  return requestMock;
}

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  setVisibility('visible');
});

describe('keepScreenOn', () => {
  it('holds a screen wake lock until released', async () => {
    const sentinel = new FakeSentinel();
    const request = installWakeLock(() => Promise.resolve(sentinel));
    const release = keepScreenOn();
    await vi.waitFor(() => {
      expect(request).toHaveBeenCalledWith('screen');
    });
    await Promise.resolve();
    release();
    expect(sentinel.release).toHaveBeenCalledTimes(1);
  });

  it('asks again when the page comes back after the browser dropped the lock', async () => {
    const first = new FakeSentinel();
    const second = new FakeSentinel();
    const request = installWakeLock(vi.fn().mockResolvedValueOnce(first).mockResolvedValue(second));
    const release = keepScreenOn();
    await Promise.resolve();
    first.released = true;
    setVisibility('hidden');
    expect(request).toHaveBeenCalledTimes(1);
    setVisibility('visible');
    expect(request).toHaveBeenCalledTimes(2);
    await Promise.resolve();
    await Promise.resolve();
    release();
    expect(second.release).toHaveBeenCalledTimes(1);
    setVisibility('hidden');
    setVisibility('visible');
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('lets go of a lock granted after the job already ended', async () => {
    const sentinel = new FakeSentinel();
    let grant: (value: FakeSentinel) => void = () => undefined;
    installWakeLock(
      () =>
        new Promise((resolve) => {
          grant = resolve;
        }),
    );
    const release = keepScreenOn();
    release();
    grant(sentinel);
    await vi.waitFor(() => {
      expect(sentinel.release).toHaveBeenCalledTimes(1);
    });
  });

  it('carries on when the browser refuses or has no wake lock', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    installWakeLock(() => Promise.reject(new Error('battery saver')));
    const release = keepScreenOn();
    await vi.waitFor(() => {
      expect(warn).toHaveBeenCalledTimes(1);
    });
    release();
    vi.stubGlobal('navigator', {});
    expect(() => {
      keepScreenOn()();
    }).not.toThrow();
  });
});
