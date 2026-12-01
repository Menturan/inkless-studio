import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Notifications } from '@mantine/notifications';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderScreen, setUpScreenTest } from '../testUtils';
import { PrintHelpSheet } from './PrintHelpSheet';

setUpScreenTest();

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  });
}

describe('PrintHelpSheet', () => {
  it('walks an iPhone visitor through Bluefy', async () => {
    renderScreen(<PrintHelpSheet opened kind="ios" onClose={vi.fn()} />);
    expect(await screen.findByText('Print from your iPhone')).toBeInTheDocument();
    expect(screen.getByText(/Apple doesn't let Safari/)).toBeInTheDocument();
    expect(screen.getByText('Get Bluefy from the App Store')).toBeInTheDocument();
    expect(screen.getByText('Open this address in Bluefy')).toBeInTheDocument();
    expect(screen.getByText('Turn on the printer and tap Print')).toBeInTheDocument();
    expect(screen.getByText(/Designs you made in Safari stay in Safari/)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Open the App Store' });
    expect(link).toHaveAttribute(
      'href',
      'https://apps.apple.com/app/bluefy-web-ble-browser/id1492822055',
    );
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows the address without scheme and trailing slash', async () => {
    renderScreen(<PrintHelpSheet opened kind="ios" onClose={vi.fn()} />);
    const shown = await screen.findByText(/^localhost(:\d+)?\/?/);
    expect(shown.textContent).not.toMatch(/^https?:/);
    expect(shown.textContent).not.toMatch(/\/$/);
  });

  it('has no App Store link for other browsers', async () => {
    renderScreen(<PrintHelpSheet opened kind="other-browser" onClose={vi.fn()} />);
    expect(await screen.findByText('Print from Chrome or Edge')).toBeInTheDocument();
    expect(screen.getByText('Open Chrome or Edge')).toBeInTheDocument();
    expect(screen.getByText('Open this address')).toBeInTheDocument();
    expect(screen.getByText(/Designs you made here stay in this browser/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Open the App Store' })).not.toBeInTheDocument();
  });

  it('copies the full address and says so', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());
    stubClipboard(writeText);
    renderScreen(<PrintHelpSheet opened kind="ios" onClose={vi.fn()} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Copy' }));
    expect(writeText).toHaveBeenCalledWith(
      new URL(import.meta.env.BASE_URL, window.location.origin).href,
    );
    expect(writeText.mock.calls[0]?.[0]).toMatch(/^https?:\/\//);
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
  });

  it('tells the user when copying fails', async () => {
    stubClipboard(() => Promise.reject(new Error('denied')));
    renderScreen(
      <>
        <Notifications />
        <PrintHelpSheet opened kind="ios" onClose={vi.fn()} />
      </>,
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Copy' }));
    await waitFor(() => {
      expect(screen.getByText(/couldn't be copied/)).toBeInTheDocument();
    });
    expect(screen.queryByText(/denied/)).not.toBeInTheDocument();
  });
});
