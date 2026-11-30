import { reloadPage } from './reloadPage';

/** What the browsers say when a dynamically imported module cannot be loaded. */
const CHUNK_ERROR_PATTERNS = [
  /failed to fetch dynamically imported module/i,
  /importing a module script failed/i,
  /error loading dynamically imported module/i,
];

const RELOAD_FLAG = 'inkless-studio:stale-chunk-reload';
/**
 * How long the app must have been running before the reload flag is cleared. Clearing it any
 * earlier could let a chunk that is really gone reload the page in a loop.
 */
const CLEAR_FLAG_AFTER_MS = 10_000;

/**
 * After a deploy, a page that is already open still points at the old files, which no longer
 * exist. Importing them fails with one of a few browser-specific messages.
 */
export function isStaleChunkError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

/**
 * Reloads the page to pick up the new deploy, but only once per session until the flag is
 * cleared. Returns whether a reload was started. Without working session storage nothing can
 * guard against a loop, so nothing is reloaded.
 */
export function reloadOnceForStaleChunk(): boolean {
  try {
    if (sessionStorage.getItem(RELOAD_FLAG) !== null) {
      return false;
    }
    sessionStorage.setItem(RELOAD_FLAG, '1');
  } catch {
    return false;
  }
  reloadPage();
  return true;
}

function clearReloadFlag(): void {
  try {
    sessionStorage.removeItem(RELOAD_FLAG);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}

/** Reloads once when Vite reports a failed preload, and re-arms the guard once the app runs. */
export function installStaleChunkReload(): void {
  window.addEventListener('vite:preloadError', (event) => {
    if (reloadOnceForStaleChunk()) {
      event.preventDefault();
    }
  });
  setTimeout(clearReloadFlag, CLEAR_FLAG_AFTER_MS);
}
