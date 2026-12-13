/**
 * Blocks the browser's page zoom on iOS Safari, which ignores `maximum-scale` and `user-scalable`
 * and reports a pinch through the non-standard `gesturestart` and `gesturechange` events.
 * Returns a function that removes the listeners.
 */
export function installPageZoomBlock(target: Document = document): () => void {
  const block = (event: Event): void => {
    event.preventDefault();
  };
  target.addEventListener('gesturestart', block, { passive: false });
  target.addEventListener('gesturechange', block, { passive: false });
  return () => {
    target.removeEventListener('gesturestart', block);
    target.removeEventListener('gesturechange', block);
  };
}
