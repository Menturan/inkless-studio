import { reloadPage } from './reloadPage';

/** Replaced at build time by Vite's `define` (`vite.config.ts`): true only when `sw.js` is built. */
declare const __SERVICE_WORKER__: boolean;

/**
 * Updates of the installed app. A new service worker waits until the page asks it to take over
 * (`sw/sw.ts`). The page then shows a banner ("Reload" / "Later"), and reloads by itself when
 * the app is hidden, so an update never interrupts what is on screen.
 *
 * The silent reload can be suppressed with `setUpdateBlocker` (unsaved work): while the blocker
 * returns true nothing is reloaded silently, and the update is applied on the next hide after it
 * returns false. An explicit "Reload" from the user is never blocked.
 */

export interface AppUpdateSnapshot {
  /** A newer version is installed and waiting (or already active in another tab). */
  readonly available: boolean;
  /** The user chose "Later": the banner stays hidden, the silent reload still applies. */
  readonly dismissed: boolean;
}

/** The parts of a service worker this module uses. */
export interface WorkerLike {
  readonly state: string;
  postMessage(message: string): void;
  addEventListener(type: 'statechange', listener: () => void): void;
}

/** The parts of a service worker registration this module uses. */
export interface RegistrationLike {
  readonly waiting: WorkerLike | null;
  readonly installing: WorkerLike | null;
  update(): Promise<unknown>;
  addEventListener(type: 'updatefound', listener: () => void): void;
}

/** The parts of `navigator.serviceWorker` this module uses. */
export interface ContainerLike {
  readonly controller: object | null;
  register(
    url: string,
    options: { scope: string; updateViaCache: 'none' },
  ): Promise<RegistrationLike>;
  addEventListener(type: 'controllerchange', listener: () => void): void;
}

/** The parts of `document` this module uses. */
export interface DocumentLike {
  readonly visibilityState: string;
  addEventListener(type: 'visibilitychange', listener: () => void): void;
}

export interface AppUpdateDeps {
  container: ContainerLike;
  doc: DocumentLike;
  reload: () => void;
}

const INITIAL: AppUpdateSnapshot = { available: false, dismissed: false };

let snapshot: AppUpdateSnapshot = INITIAL;
const listeners = new Set<() => void>();
/** The installed worker that waits to take over; null when none is known. */
let waiting: WorkerLike | null = null;
/** The page asked the worker to take over, so the coming `controllerchange` must reload. */
let reloadRequested = false;
let reloaded = false;
/** Tells whether a silent reload would lose work (unsaved document); set by the editor. */
let updateBlocker: () => boolean = () => false;

/**
 * Suppresses the silent "take over when hidden". While `blocks()` returns true the update stays
 * pending; it is applied the next time the app is hidden after `blocks()` returned false.
 */
export function setUpdateBlocker(blocks: () => boolean): void {
  updateBlocker = blocks;
}

function setSnapshot(next: AppUpdateSnapshot): void {
  snapshot = next;
  listeners.forEach((listener) => {
    listener();
  });
}

export function subscribeAppUpdate(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAppUpdateSnapshot(): AppUpdateSnapshot {
  return snapshot;
}

/** Hides the banner. The update is still applied silently when the app is hidden. */
export function dismissAppUpdate(): void {
  setSnapshot({ ...snapshot, dismissed: true });
}

/** "Reload": lets the waiting version take over (the reload follows), or reloads at once. */
export function applyAppUpdate(): void {
  if (waiting === null) {
    // Another tab already activated the new version: this page only needs to reload.
    reloadPage();
    return;
  }
  reloadRequested = true;
  waiting.postMessage('SKIP_WAITING');
}

/** Registers the service worker and follows its updates. Separate from the wrapper for tests. */
export function startAppUpdates({ container, doc, reload }: AppUpdateDeps): void {
  // The first claim of a fresh install is not an update: only changes after that are.
  let controlled = container.controller !== null;

  function reloadOnce(): void {
    if (!reloaded) {
      reloaded = true;
      reload();
    }
  }

  /** The silent take-over: only when nothing unsaved would be lost. */
  function activate(): void {
    if (waiting !== null && !updateBlocker()) {
      reloadRequested = true;
      waiting.postMessage('SKIP_WAITING');
    }
  }

  function onWaiting(worker: WorkerLike): void {
    // Without a controller this is the first install, which is not an update.
    if (container.controller === null) {
      return;
    }
    waiting = worker;
    setSnapshot({ ...snapshot, available: true });
    if (doc.visibilityState === 'hidden') {
      activate();
    }
  }

  container.addEventListener('controllerchange', () => {
    if (!controlled) {
      controlled = true;
      return;
    }
    if (reloadRequested || (doc.visibilityState === 'hidden' && !updateBlocker())) {
      reloadOnce();
      return;
    }
    // Another tab activated the new version while this page is visible (or the reload is blocked
    // by unsaved work): keep the banner and let "Reload" reload directly.
    waiting = null;
    setSnapshot({ ...snapshot, available: true });
  });

  // `updateViaCache: 'none'`: GitHub Pages cannot send no-cache headers, so the browser must not
  // serve `sw.js` from the HTTP cache when it looks for a new version.
  const base = import.meta.env.BASE_URL;
  container.register(`${base}sw.js`, { scope: base, updateViaCache: 'none' }).then(
    (registration) => {
      function checkForUpdate(): void {
        registration.update().catch(() => {
          // Offline or the server is unreachable: the next start or show tries again.
        });
      }

      function follow(worker: WorkerLike): void {
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed') {
            onWaiting(worker);
          }
        });
      }

      if (registration.waiting !== null) {
        onWaiting(registration.waiting);
      }
      // The browser looks for a new version as soon as the page is requested, and installing it
      // takes seconds, so it can be installing already: its `updatefound` came before this.
      if (registration.installing !== null) {
        follow(registration.installing);
      }
      registration.addEventListener('updatefound', () => {
        if (registration.installing !== null) {
          follow(registration.installing);
        }
      });
      doc.addEventListener('visibilitychange', () => {
        if (doc.visibilityState === 'hidden') {
          activate();
          return;
        }
        // Looks for a new deploy each time the app is shown.
        checkForUpdate();
      });
      // And at start: the browser's own check after a navigation can come much later, so an app
      // started from closed would otherwise show the banner late. Not on the first install, and
      // not when a version is already waiting or installing.
      if (
        container.controller !== null &&
        registration.waiting === null &&
        registration.installing === null
      ) {
        checkForUpdate();
      }
    },
    (error: unknown) => {
      // No UI for this: the app works without a worker, only offline start and updates do not.
      console.error('Service worker registration failed', error);
    },
  );
}

/** Production entry point: registers the worker once the page has loaded. */
export function registerAppServiceWorker(): void {
  if (!__SERVICE_WORKER__ || !('serviceWorker' in navigator)) {
    return;
  }
  const start = () => {
    startAppUpdates({ container: navigator.serviceWorker, doc: document, reload: reloadPage });
  };
  if (document.readyState === 'complete') {
    start();
  } else {
    window.addEventListener('load', start, { once: true });
  }
}

/** Test isolation only: forgets all module state and listeners. */
export function resetAppUpdateForTests(): void {
  snapshot = INITIAL;
  waiting = null;
  reloadRequested = false;
  reloaded = false;
  updateBlocker = () => false;
  listeners.clear();
}
