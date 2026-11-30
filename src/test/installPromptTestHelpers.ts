import { act } from '@testing-library/react';
import { vi } from 'vitest';

const COARSE_POINTER = '(pointer: coarse)';
const baseMatchMedia = window.matchMedia.bind(window);

/** Makes `(pointer: coarse)` match (a phone) or not (a desktop); other queries are untouched. */
export function setTouchDevice(touch: boolean) {
  window.matchMedia = (query: string) => {
    const result = baseMatchMedia(query);
    if (query === COARSE_POINTER) {
      Object.defineProperty(result, 'matches', { value: touch });
    }
    return result;
  };
}

/**
 * Dispatches a fake Chromium `beforeinstallprompt` event on window, on a touch device unless
 * `touch` is false.
 */
export function fireInstallPrompt(outcome: 'accepted' | 'dismissed' = 'accepted', touch = true) {
  setTouchDevice(touch);
  const event = new Event('beforeinstallprompt', { cancelable: true });
  const prompt = vi.fn(() => Promise.resolve());
  Object.assign(event, { prompt, userChoice: Promise.resolve({ outcome }) });
  act(() => {
    window.dispatchEvent(event);
  });
  return { event, prompt };
}

export function fireAppInstalled() {
  act(() => {
    window.dispatchEvent(new Event('appinstalled'));
  });
}
