import { useMemo, useSyncExternalStore } from 'react';
import { isIosDevice } from './isIosDevice';
import { useIsStandalone } from './useIsStandalone';

/** Not in lib.dom: the Chromium install prompt event (only what we use). */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallOutcome = 'accepted' | 'dismissed';

export type InstallPrompt =
  { kind: 'prompt'; install: () => Promise<InstallOutcome> } | { kind: 'ios' } | { kind: 'none' };

function isInstallPromptEvent(event: Event): event is BeforeInstallPromptEvent {
  return 'prompt' in event && typeof event.prompt === 'function' && 'userChoice' in event;
}

let savedEvent: BeforeInstallPromptEvent | null = null;
let capturing = false;
const listeners = new Set<() => void>();

function setSavedEvent(event: BeforeInstallPromptEvent | null) {
  savedEvent = event;
  listeners.forEach((listener) => {
    listener();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Starts listening for the install events. Call once at startup: `beforeinstallprompt` can fire
 * before React mounts. The default mini-infobar is replaced by our own banner and menu item.
 */
export function installInstallPromptCapture() {
  if (capturing) return;
  capturing = true;
  window.addEventListener('beforeinstallprompt', (event) => {
    if (!isInstallPromptEvent(event)) return;
    event.preventDefault();
    setSavedEvent(event);
  });
  window.addEventListener('appinstalled', () => {
    setSavedEvent(null);
  });
}

function getSavedEvent() {
  return savedEvent;
}

/**
 * Desktop Chromium fires the event too, but the banner speaks of the home screen and desktop has
 * its own install icon in the address bar: only touch devices get our prompt.
 */
function isTouchDevice(): boolean {
  return window.matchMedia('(pointer: coarse)').matches;
}

/** How this device can install the app: native prompt (Chromium), manual steps (iOS) or not at all. */
export function useInstallPrompt(): InstallPrompt {
  const standalone = useIsStandalone();
  const event = useSyncExternalStore(subscribe, getSavedEvent);

  return useMemo((): InstallPrompt => {
    if (standalone) return { kind: 'none' };
    if (event && isTouchDevice()) {
      return {
        kind: 'prompt',
        install: async () => {
          // Must run inside the click handler (user gesture). An event can be used only once.
          await event.prompt();
          const { outcome } = await event.userChoice;
          if (savedEvent === event) setSavedEvent(null);
          return outcome;
        },
      };
    }
    return isIosDevice(navigator) ? { kind: 'ios' } : { kind: 'none' };
  }, [standalone, event]);
}
