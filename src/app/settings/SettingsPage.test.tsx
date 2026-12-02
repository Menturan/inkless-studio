import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createProject, getSettings, listStoredMediaProfiles } from '../../storage';
import { makeContent, storeFixtureImages } from '../../storage/testFixtures';
import { usePrinterStore } from '../printer/printerStore';
import { fakeClassicConnection, fakeConnection, renderScreen, setUpScreenTest } from '../testUtils';
import { SettingsPage } from './SettingsPage';

const notify = vi.hoisted(() => ({
  showSuccess: vi.fn<(message: string) => void>(),
  showError: vi.fn<(message: string) => void>(),
}));
vi.mock('../notify', () => notify);

setUpScreenTest();

afterEach(() => {
  Reflect.deleteProperty(navigator, 'storage');
});

beforeEach(() => {
  notify.showSuccess.mockReset();
  notify.showError.mockReset();
  usePrinterStore.setState({ connection: null, status: null, state: 'idle', error: null });
});

describe('SettingsPage', () => {
  it('has the six sections', () => {
    renderScreen(<SettingsPage />);
    for (const title of ['Printer', 'Paper rolls', 'Printing', 'Screen', 'Storage', 'About']) {
      expect(screen.getByRole('region', { name: title })).toBeInTheDocument();
    }
  });

  it('connects the demo printer and disconnects it again', async () => {
    renderScreen(<SettingsPage />);
    await userEvent.click(screen.getByRole('button', { name: /Demo printer/ }));
    expect(await screen.findByText('MXW01 (demo) connected')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    expect(await screen.findByText('No printer connected.')).toBeInTheDocument();
  });

  it('shows a connected printer with battery and temperature', () => {
    usePrinterStore.setState({
      connection: fakeConnection(),
      status: { activity: 'standby', batteryPercent: 82, temperatureC: 31, fault: 'no-paper' },
      state: 'connected',
    });
    renderScreen(<SettingsPage />);
    expect(screen.getByText('Battery 82% · 31 °C')).toBeInTheDocument();
    expect(screen.getByText('The printer is out of paper.')).toBeInTheDocument();
  });

  it('asks for a report on an untested printer, with its name filled in', () => {
    const connection = fakeClassicConnection();
    usePrinterStore.setState({ connection, status: connection.status, state: 'connected' });
    renderScreen(<SettingsPage />);
    expect(screen.getByText('Experimental')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      "This printer hasn't been tested with Inkless Studio yet.",
    );
    const link = screen.getByRole('link', { name: 'tell us how it went' });
    expect(link).toHaveAttribute('target', '_blank');
    const url = new URL(link.getAttribute('href') ?? '');
    expect(url.pathname).toBe('/Menturan/inkless-studio/issues/new');
    expect(url.searchParams.get('title')).toBe('Printer report: GB02');
  });

  it('shows no report notice for the tested MXW01', () => {
    usePrinterStore.setState({ connection: fakeConnection(), state: 'connected' });
    renderScreen(<SettingsPage />);
    expect(screen.queryByText('Experimental')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'tell us how it went' })).not.toBeInTheDocument();
  });

  it('lists the rolls and links to the editor and to "Add roll"', async () => {
    renderScreen(<SettingsPage />);
    const rolls = screen.getByRole('region', { name: 'Paper rolls' });
    expect(
      await within(rolls).findByRole('link', { name: /Sticker roll 57 × 25 mm/ }),
    ).toHaveAttribute('href', '/settings/rolls/sticker-57x25');
    expect(within(rolls).getByRole('link', { name: 'Add roll' })).toHaveAttribute(
      'href',
      '/settings/rolls/new',
    );
    expect(await listStoredMediaProfiles()).toEqual([]);
  });

  it('saves the printing options', async () => {
    renderScreen(<SettingsPage />);
    const upsideDown = screen.getByLabelText(/^Printer prints upside down/);
    await waitFor(() => {
      expect(upsideDown).toBeEnabled();
    });
    await userEvent.click(upsideDown);
    await userEvent.click(screen.getByLabelText(/^Heat protection/));
    await userEvent.click(screen.getByLabelText(/^Experimental: printer label mode/));
    await waitFor(async () => {
      expect(await getSettings()).toMatchObject({
        rotate180: true,
        heatProtection: false,
        experimentalLabelMode: true,
      });
    });
  });

  it('cleans up unused images and reports how many', async () => {
    await storeFixtureImages();
    await createProject(makeContent({ imageId: null, logoId: null }));
    renderScreen(<SettingsPage />);
    await userEvent.click(screen.getByRole('button', { name: 'Clean up unused images' }));
    await waitFor(() => {
      expect(notify.showSuccess).toHaveBeenCalledWith('Removed 2 unused images.');
    });
  });

  it('says whether the browser keeps the data, and can ask it to', async () => {
    const persist = vi.fn(() => Promise.resolve(true));
    Object.defineProperty(navigator, 'storage', {
      value: { persisted: () => Promise.resolve(false), persist },
      configurable: true,
    });
    renderScreen(<SettingsPage />);
    expect(await screen.findByText('Your data is not protected yet')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Keep my data' }));
    expect(await screen.findByText('Your data is protected')).toBeInTheDocument();
    expect(persist).toHaveBeenCalled();
  });

  it('credits the licence, the source and the sources of code and fonts', () => {
    renderScreen(<SettingsPage />);
    const about = screen.getByRole('region', { name: 'About' });
    expect(within(about).getByText(/AGPL-3.0/)).toBeInTheDocument();
    expect(within(about).getByRole('link', { name: 'Source code' })).toHaveAttribute(
      'href',
      'https://github.com/Menturan/inkless-studio',
    );
    expect(within(about).getByText(/mrinalghosh\/thermo/)).toBeInTheDocument();
    expect(within(about).getByText(/SIL Open Font License/)).toBeInTheDocument();
  });

  it('matches the screen for actual size and remembers it', async () => {
    renderScreen(<SettingsPage />);
    const section = screen.getByRole('region', { name: 'Screen' });
    expect(within(section).getByText(/Not matched on this device yet/)).toBeInTheDocument();
    const match = within(section).getByRole('button', { name: 'Match screen' });
    await waitFor(() => {
      expect(match).toBeEnabled();
    });
    await userEvent.click(match);
    const dialog = await screen.findByRole('dialog', { name: 'Match your screen' });
    // Starts from what browsers assume, 96 px per inch.
    expect(within(dialog).getByText('3.78 px per mm')).toBeInTheDocument();
    for (let i = 0; i < 3; i += 1) {
      await userEvent.click(within(dialog).getByRole('button', { name: 'Larger' }));
    }
    await userEvent.click(within(dialog).getByRole('button', { name: 'Smaller' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(async () => {
      expect((await getSettings()).screenPxPerMm).toBe(3.8);
    });
    expect(
      await within(section).findByText('Matched on this device · 3.80 px per mm'),
    ).toBeInTheDocument();
    expect(within(section).getByRole('button', { name: 'Match again' })).toBeInTheDocument();
  });
});
