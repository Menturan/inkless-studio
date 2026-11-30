const KEY = 'inkless-studio:install-banner-dismissed';

/** Has the install banner been dismissed on this device? Storage can throw: then it is not. */
export function isInstallBannerDismissed(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissInstallBanner() {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    // Storage unavailable: the banner just comes back next time.
  }
}
