import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyAppUpdate,
  dismissAppUpdate,
  getAppUpdateSnapshot,
  resetAppUpdateForTests,
  setUpdateBlocker,
  startAppUpdates,
  type ContainerLike,
  type DocumentLike,
  type RegistrationLike,
  type WorkerLike,
} from './appUpdate';
import { reloadPage } from './reloadPage';

vi.mock('./reloadPage', () => ({ reloadPage: vi.fn() }));

class FakeWorker extends EventTarget implements WorkerLike {
  state = 'installing';
  postMessage = vi.fn<(message: string) => void>();
}

class FakeRegistration extends EventTarget implements RegistrationLike {
  waiting: FakeWorker | null = null;
  installing: FakeWorker | null = null;
  update = vi.fn<() => Promise<unknown>>(() => Promise.resolve());
}

class FakeContainer extends EventTarget implements ContainerLike {
  controller: object | null = {};
  registration = new FakeRegistration();
  register = vi.fn<ContainerLike['register']>(() => Promise.resolve(this.registration));
}

class FakeDocument extends EventTarget implements DocumentLike {
  visibilityState = 'visible';
  show() {
    this.visibilityState = 'visible';
    this.dispatchEvent(new Event('visibilitychange'));
  }
  hide() {
    this.visibilityState = 'hidden';
    this.dispatchEvent(new Event('visibilitychange'));
  }
}

const reload = vi.fn<() => void>();
let container: FakeContainer;
let doc: FakeDocument;

async function start(): Promise<void> {
  startAppUpdates({ container, doc, reload });
  await vi.waitFor(() => {
    expect(container.register).toHaveBeenCalled();
  });
  await Promise.resolve();
}

/** A new worker is found, installs and waits. */
function installNewWorker(): FakeWorker {
  const worker = new FakeWorker();
  container.registration.installing = worker;
  container.registration.dispatchEvent(new Event('updatefound'));
  worker.state = 'installed';
  worker.dispatchEvent(new Event('statechange'));
  return worker;
}

beforeEach(() => {
  resetAppUpdateForTests();
  vi.mocked(reloadPage).mockClear();
  reload.mockClear();
  container = new FakeContainer();
  doc = new FakeDocument();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('startAppUpdates', () => {
  it('registers sw.js under the base path without the HTTP cache', async () => {
    vi.stubEnv('BASE_URL', '/inkless-studio/');
    await start();
    expect(container.register).toHaveBeenCalledWith('/inkless-studio/sw.js', {
      scope: '/inkless-studio/',
      updateViaCache: 'none',
    });
  });

  it('shows nothing on the first install (no controller)', async () => {
    container.controller = null;
    const waiting = new FakeWorker();
    container.registration.waiting = waiting;
    await start();
    installNewWorker();
    expect(getAppUpdateSnapshot().available).toBe(false);
  });

  it('reports an update for a worker already waiting', async () => {
    container.registration.waiting = new FakeWorker();
    await start();
    expect(getAppUpdateSnapshot()).toEqual({ available: true, dismissed: false });
  });

  it('reports an update when a found worker becomes installed', async () => {
    await start();
    expect(getAppUpdateSnapshot().available).toBe(false);
    installNewWorker();
    expect(getAppUpdateSnapshot().available).toBe(true);
  });

  it('follows a worker that is already installing at start', async () => {
    // The browser's own check found the version before the page registered: no updatefound.
    const worker = new FakeWorker();
    container.registration.installing = worker;
    await start();
    expect(getAppUpdateSnapshot().available).toBe(false);
    expect(container.registration.update).not.toHaveBeenCalled();

    worker.state = 'installed';
    worker.dispatchEvent(new Event('statechange'));

    expect(getAppUpdateSnapshot().available).toBe(true);
    applyAppUpdate();
    expect(worker.postMessage).toHaveBeenCalledWith('SKIP_WAITING');
  });

  it('updates silently when a worker installing at start finishes while the app is hidden', async () => {
    const worker = new FakeWorker();
    container.registration.installing = worker;
    await start();
    doc.hide();

    worker.state = 'installed';
    worker.dispatchEvent(new Event('statechange'));

    expect(worker.postMessage).toHaveBeenCalledWith('SKIP_WAITING');
  });

  it('applyAppUpdate asks the worker to take over and reloads once on controllerchange', async () => {
    await start();
    const worker = installNewWorker();
    applyAppUpdate();
    expect(worker.postMessage).toHaveBeenCalledWith('SKIP_WAITING');
    expect(reload).not.toHaveBeenCalled();
    container.dispatchEvent(new Event('controllerchange'));
    container.dispatchEvent(new Event('controllerchange'));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('dismissing hides the banner but a hidden app still updates silently', async () => {
    await start();
    const worker = installNewWorker();
    dismissAppUpdate();
    expect(getAppUpdateSnapshot()).toEqual({ available: true, dismissed: true });
    doc.hide();
    expect(worker.postMessage).toHaveBeenCalledWith('SKIP_WAITING');
    container.dispatchEvent(new Event('controllerchange'));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('activates at once when the worker appears while the app is hidden', async () => {
    await start();
    doc.visibilityState = 'hidden';
    const worker = installNewWorker();
    expect(worker.postMessage).toHaveBeenCalledWith('SKIP_WAITING');
    container.dispatchEvent(new Event('controllerchange'));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('checks for a new version at start, without waiting for the browser', async () => {
    await start();
    expect(container.registration.update).toHaveBeenCalledTimes(1);
  });

  it('does not check at start on the first install or when a version already waits', async () => {
    container.controller = null;
    await start();
    expect(container.registration.update).not.toHaveBeenCalled();

    resetAppUpdateForTests();
    container = new FakeContainer();
    container.registration.waiting = new FakeWorker();
    await start();
    expect(container.registration.update).not.toHaveBeenCalled();
  });

  it('checks for a new version each time the app is shown', async () => {
    await start();
    container.registration.update.mockClear();
    doc.hide();
    doc.show();
    expect(container.registration.update).toHaveBeenCalledTimes(1);
  });

  it('ignores a failed update check (offline)', async () => {
    // An unhandled rejection would make Vitest fail the run.
    container.registration.update.mockRejectedValue(new Error('offline'));
    await start();
    doc.show();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(container.registration.update).toHaveBeenCalledTimes(2);
  });

  it('does not reload when another tab activated the version while visible; apply reloads directly', async () => {
    await start();
    installNewWorker();
    container.dispatchEvent(new Event('controllerchange'));
    expect(reload).not.toHaveBeenCalled();
    expect(getAppUpdateSnapshot().available).toBe(true);
    applyAppUpdate();
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });

  describe('update blocker', () => {
    it('does not take over silently while the blocker is true, even when hidden', async () => {
      setUpdateBlocker(() => true);
      await start();
      const worker = installNewWorker();
      doc.hide();
      expect(worker.postMessage).not.toHaveBeenCalled();
      expect(getAppUpdateSnapshot().available).toBe(true);
    });

    it('applies the update on the next hide once the blocker is false', async () => {
      let blocked = true;
      setUpdateBlocker(() => blocked);
      await start();
      const worker = installNewWorker();
      doc.hide();
      doc.show();
      expect(worker.postMessage).not.toHaveBeenCalled();

      blocked = false;
      doc.hide();
      expect(worker.postMessage).toHaveBeenCalledWith('SKIP_WAITING');
      container.dispatchEvent(new Event('controllerchange'));
      expect(reload).toHaveBeenCalledTimes(1);
    });

    it('does not reload on a controllerchange while hidden and blocked', async () => {
      await start();
      installNewWorker();
      setUpdateBlocker(() => true);
      doc.visibilityState = 'hidden';
      container.dispatchEvent(new Event('controllerchange'));
      expect(reload).not.toHaveBeenCalled();
    });

    it('never blocks an explicit reload from the banner', async () => {
      setUpdateBlocker(() => true);
      await start();
      const worker = installNewWorker();
      applyAppUpdate();
      expect(worker.postMessage).toHaveBeenCalledWith('SKIP_WAITING');
      container.dispatchEvent(new Event('controllerchange'));
      expect(reload).toHaveBeenCalledTimes(1);
    });
  });

  it('reports a failed registration once and keeps working', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    container.register.mockRejectedValue(new Error('blocked'));
    startAppUpdates({ container, doc, reload });
    await vi.waitFor(() => {
      expect(error).toHaveBeenCalledTimes(1);
    });
    expect(getAppUpdateSnapshot().available).toBe(false);
  });
});
