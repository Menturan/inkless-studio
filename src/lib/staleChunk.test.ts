import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reloadPage } from './reloadPage';
import { installStaleChunkReload, isStaleChunkError, reloadOnceForStaleChunk } from './staleChunk';

vi.mock('./reloadPage');

beforeEach(() => {
  sessionStorage.clear();
  vi.mocked(reloadPage).mockClear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('isStaleChunkError', () => {
  it.each([
    'Failed to fetch dynamically imported module: https://x.se/assets/a.js',
    'Importing a module script failed.',
    'error loading dynamically imported module: https://x.se/assets/a.js',
  ])('recognises "%s"', (message) => {
    expect(isStaleChunkError(new TypeError(message))).toBe(true);
    expect(isStaleChunkError(message)).toBe(true);
  });

  it('ignores other errors', () => {
    expect(isStaleChunkError(new Error('Boom'))).toBe(false);
    expect(isStaleChunkError(undefined)).toBe(false);
    expect(isStaleChunkError({ message: 'Failed to fetch dynamically imported module' })).toBe(
      false,
    );
  });
});

describe('reloadOnceForStaleChunk', () => {
  it('reloads the first time and refuses the second', () => {
    expect(reloadOnceForStaleChunk()).toBe(true);
    expect(reloadOnceForStaleChunk()).toBe(false);
    expect(reloadPage).toHaveBeenCalledOnce();
  });

  it('does not reload when session storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Blocked');
    });
    expect(reloadOnceForStaleChunk()).toBe(false);
    expect(reloadPage).not.toHaveBeenCalled();
  });
});

describe('installStaleChunkReload', () => {
  it('reloads on a preload error, then clears the guard after a while', () => {
    vi.useFakeTimers();
    installStaleChunkReload();

    const first = new Event('vite:preloadError', { cancelable: true });
    window.dispatchEvent(first);
    expect(reloadPage).toHaveBeenCalledOnce();
    expect(first.defaultPrevented).toBe(true);

    window.dispatchEvent(new Event('vite:preloadError', { cancelable: true }));
    expect(reloadPage).toHaveBeenCalledOnce();

    vi.advanceTimersByTime(10_000);
    expect(sessionStorage.getItem('inkless-studio:stale-chunk-reload')).toBeNull();
  });
});
