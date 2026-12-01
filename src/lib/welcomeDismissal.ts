const KEY = 'inkless-studio:welcome-dismissed';

/** Has the welcome card been closed on this device? Storage can throw: then it is not. */
export function isWelcomeDismissed(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissWelcome() {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    // Storage unavailable: the card just comes back next time.
  }
}
