import { useSyncExternalStore } from 'react';

function visualViewport(): VisualViewport | null {
  return typeof window === 'undefined' ? null : window.visualViewport;
}

function subscribe(onChange: () => void): () => void {
  const viewport = visualViewport();
  if (viewport === null) return () => undefined;
  viewport.addEventListener('resize', onChange);
  viewport.addEventListener('scroll', onChange);
  return () => {
    viewport.removeEventListener('resize', onChange);
    viewport.removeEventListener('scroll', onChange);
  };
}

function hiddenBelow(): number {
  const viewport = visualViewport();
  if (viewport === null) return 0;
  return Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop));
}

/**
 * How many CSS pixels of the bottom of the layout viewport are hidden, usually by the on-screen
 * keyboard. Phone browsers shrink only the visual viewport when the keyboard opens, so anything
 * fixed to the bottom (a bottom sheet) would sit behind it; lift it by this much. 0 when not
 * `active`, where the Visual Viewport API is missing, or when nothing is hidden.
 */
export function useKeyboardInset(active = true): number {
  const inset = useSyncExternalStore(subscribe, hiddenBelow, () => 0);
  return active ? inset : 0;
}
