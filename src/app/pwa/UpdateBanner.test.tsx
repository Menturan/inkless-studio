import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test/renderWithProviders';
import {
  resetAppUpdateForTests,
  startAppUpdates,
  type ContainerLike,
  type RegistrationLike,
  type WorkerLike,
} from '../../lib/appUpdate';
import { UpdateBanner } from './UpdateBanner';

class FakeWorker extends EventTarget implements WorkerLike {
  state = 'installed';
  postMessage = vi.fn<(message: string) => void>();
}

beforeEach(() => {
  resetAppUpdateForTests();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('UpdateBanner', () => {
  it('is hidden without an update and offers Reload and Later when one waits', async () => {
    const worker = new FakeWorker();
    const registration = Object.assign(new EventTarget(), {
      waiting: worker,
      installing: null,
      update: () => Promise.resolve(),
    }) as RegistrationLike;
    const container = Object.assign(new EventTarget(), {
      controller: {},
      register: () => Promise.resolve(registration),
    }) as ContainerLike;

    renderWithProviders(<UpdateBanner />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    startAppUpdates({
      container,
      doc: Object.assign(new EventTarget(), { visibilityState: 'visible' }),
      reload: vi.fn(),
    });
    expect(await screen.findByRole('status')).toHaveTextContent('New version');

    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(worker.postMessage).toHaveBeenCalledWith('SKIP_WAITING');

    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Later' }));
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
