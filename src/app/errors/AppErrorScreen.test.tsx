import { MantineProvider } from '@mantine/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { theme } from '../../theme';
import { AppErrorScreen } from './AppErrorScreen';

const reload = vi.hoisted(() => ({ reloadPage: vi.fn<() => void>() }));
vi.mock('../../lib/reloadPage', () => reload);

function Broken(): never {
  throw new Error('internal detail');
}

describe('AppErrorScreen', () => {
  it('replaces a screen that fails, without showing the error, and offers a reload', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const router = createMemoryRouter([
      { path: '*', element: <Broken />, errorElement: <AppErrorScreen /> },
    ]);
    render(
      <MantineProvider theme={theme} env="test">
        <RouterProvider router={router} />
      </MantineProvider>,
    );
    expect(await screen.findByText('Something went wrong')).toBeInTheDocument();
    expect(screen.queryByText(/internal detail/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(reload.reloadPage).toHaveBeenCalledTimes(1);
    logged.mockRestore();
  });
});
