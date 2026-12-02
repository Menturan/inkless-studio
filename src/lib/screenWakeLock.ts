/**
 * Keeps the screen on while something long runs, such as a print job. A phone that locks its
 * screen freezes the page, and a frozen page stops sending rows to the printer.
 *
 * The browser drops the lock whenever the page is hidden; it is asked for again when the page
 * comes back. Where the Screen Wake Lock API is missing or refuses (battery saver), nothing
 * else happens: the job still runs, only the screen may lock.
 *
 * Returns a function that lets the screen lock again.
 */
export function keepScreenOn(): () => void {
  if (!('wakeLock' in navigator)) return () => undefined;
  let active = true;
  let sentinel: WakeLockSentinel | null = null;

  const request = () => {
    navigator.wakeLock.request('screen').then(
      (granted) => {
        if (active) sentinel = granted;
        else void granted.release();
      },
      (error: unknown) => {
        console.warn('The screen may lock during printing', error);
      },
    );
  };
  const onVisibility = () => {
    if (document.visibilityState === 'visible' && (sentinel === null || sentinel.released)) {
      request();
    }
  };

  request();
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    active = false;
    document.removeEventListener('visibilitychange', onVisibility);
    if (sentinel !== null && !sentinel.released) void sentinel.release();
    sentinel = null;
  };
}
