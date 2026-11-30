/** Reloads the page; a seam for tests, since jsdom's `location.reload` cannot be replaced. */
export function reloadPage(): void {
  window.location.reload();
}
