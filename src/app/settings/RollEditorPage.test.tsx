import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Route, Routes } from 'react-router';
import { listStoredMediaProfiles, saveMediaProfile } from '../../storage';
import { usePrinterStore } from '../printer/printerStore';
import {
  builtInRoll,
  fakeClassicConnection,
  fakeConnection,
  renderScreen,
  setUpScreenTest,
} from '../testUtils';
import { RollEditorPage } from './RollEditorPage';

setUpScreenTest();

beforeEach(() => {
  usePrinterStore.setState({ connection: null, status: null, state: 'idle', error: null });
});

function renderRoll(id: string) {
  return renderScreen(<RollEditorPage />, {
    path: '/settings/rolls/:id',
    route: `/settings/rolls/${id}`,
  });
}

describe('RollEditorPage: custom rolls', () => {
  it('validates the form before saving', async () => {
    renderScreen(<RollEditorPage isNew />, { path: '/settings/rolls/new' });
    await userEvent.click(await screen.findByRole('button', { name: 'Save' }));
    expect(
      await screen.findByText('Give the roll a name (up to 60 characters).'),
    ).toBeInTheDocument();
    expect(await listStoredMediaProfiles()).toEqual([]);
  });

  it('saves a new roll and opens it for calibration', async () => {
    renderScreen(
      <Routes>
        <Route path="/settings/rolls/new" element={<RollEditorPage isNew />} />
        <Route path="/settings/rolls/:id" element={<RollEditorPage />} />
      </Routes>,
      { path: '/*', route: '/settings/rolls/new' },
    );
    await userEvent.type(await screen.findByRole('textbox', { name: 'Name' }), 'Gift tags');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toMatch(/^\/settings\/rolls\/custom-/);
    });
    const [stored] = await listStoredMediaProfiles();
    expect(stored).toMatchObject({ name: 'Gift tags', kind: 'die-cut', builtIn: false });
    expect(
      await screen.findByRole('button', { name: /Connect printer to print test pattern/ }),
    ).toBeInTheDocument();
  });

  it('deletes a custom roll after confirmation', async () => {
    const custom = {
      ...builtInRoll('sticker-57x25'),
      id: 'custom-9',
      name: 'Mine',
      builtIn: false,
    };
    await saveMediaProfile(custom);
    renderRoll('custom-9');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete roll' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete this roll?' });
    expect(within(dialog).getByText(/can't be undone/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(async () => {
      expect(await listStoredMediaProfiles()).toEqual([]);
    });
    expect(screen.getByTestId('location')).toHaveTextContent('/settings');
  });
});

describe('RollEditorPage: calibration', () => {
  it('locks the geometry of a built-in roll and offers no delete', async () => {
    renderRoll('sticker-57x25');
    expect(await screen.findByRole('textbox', { name: 'Name' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'Width (mm)' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Delete roll' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset to default' })).toBeInTheDocument();
  });

  it('steps each value by 0.1 mm and saves a calibrated copy of a built-in roll', async () => {
    renderRoll('sticker-57x25');
    const start = await screen.findByRole('textbox', { name: 'Start offset' });
    expect(start).toHaveValue('0.0 mm');
    await userEvent.click(screen.getByRole('button', { name: 'Increase start offset by 0.1 mm' }));
    await userEvent.click(screen.getByRole('button', { name: 'Increase start offset by 0.1 mm' }));
    await userEvent.click(screen.getByRole('button', { name: 'Decrease pitch adjust by 0.1 mm' }));
    await userEvent.click(screen.getByRole('button', { name: 'Increase side offset by 0.1 mm' }));
    expect(start).toHaveValue('0.2 mm');
    expect(screen.getByRole('textbox', { name: 'Pitch adjust' })).toHaveValue('-0.1 mm');

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(async () => {
      expect(await listStoredMediaProfiles()).toHaveLength(1);
    });
    const [stored] = await listStoredMediaProfiles();
    expect(stored).toMatchObject({
      id: 'sticker-57x25',
      builtIn: true,
      widthMm: 57,
      calibration: { startOffsetMm: 0.2, pitchAdjustMm: -0.1, sideOffsetMm: 0.1 },
    });
  });

  it('shows the stored calibration and resets it to the default', async () => {
    await saveMediaProfile({
      ...builtInRoll('sticker-57x25'),
      calibration: { startOffsetMm: 1.5, pitchAdjustMm: 0, sideOffsetMm: 0 },
    });
    renderRoll('sticker-57x25');
    expect(await screen.findByRole('textbox', { name: 'Start offset' })).toHaveValue('1.5 mm');
    await userEvent.click(screen.getByRole('button', { name: 'Reset to default' }));
    await waitFor(async () => {
      expect(await listStoredMediaProfiles()).toEqual([]);
    });
    expect(screen.getByTestId('location')).toHaveTextContent('/settings');
  });

  it('prints the test pattern for the values being tried', async () => {
    const connection = fakeConnection();
    usePrinterStore.setState({ connection, state: 'connected' });
    renderRoll('sticker-57x25');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Increase start offset by 0.1 mm' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Print test pattern' }));
    await waitFor(() => {
      expect(connection.print).toHaveBeenCalledTimes(1);
    });
    const request = connection.print.mock.calls[0]?.[0];
    expect(request?.raster.width).toBe(384);
    // 3 stickers of 25 mm + 3 mm gap = 3 × 224 rows, after 0.1 mm = 1 row of start offset.
    expect(request?.raster.height).toBe(1 + 3 * 224);
  });

  it('keeps the start offset at 0 or above for a printer that cannot pull paper back', async () => {
    usePrinterStore.setState({ connection: fakeClassicConnection(), state: 'connected' });
    renderRoll('sticker-57x25');
    expect(
      await screen.findByText(/The connected printer can't pull paper back/),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Decrease start offset by 0.1 mm' })).toBeDisabled();
  });

  it('prints the test pattern from 0 mm on a printer that cannot retract', async () => {
    await saveMediaProfile({
      ...builtInRoll('sticker-57x25'),
      calibration: { startOffsetMm: -1.5, pitchAdjustMm: 0, sideOffsetMm: 0 },
    });
    const connection = fakeClassicConnection();
    const retract = vi.fn(() => Promise.resolve());
    usePrinterStore.setState({ connection: { ...connection, retract }, state: 'connected' });
    renderRoll('sticker-57x25');
    await userEvent.click(await screen.findByRole('button', { name: 'Print test pattern' }));
    await waitFor(() => {
      expect(connection.print).toHaveBeenCalledTimes(1);
    });
    expect(retract).not.toHaveBeenCalled();
    expect(connection.print.mock.calls[0]?.[0].raster.height).toBe(3 * 224);
  });

  it('tells the user in friendly words when printing the pattern fails', async () => {
    const { PrinterError } = await import('../../printer');
    const connection = fakeConnection();
    connection.print.mockRejectedValue(new PrinterError('x', 'no-paper'));
    usePrinterStore.setState({ connection, state: 'connected' });
    renderRoll('sticker-57x25');
    await userEvent.click(await screen.findByRole('button', { name: 'Print test pattern' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The printer is out of paper.');
  });

  it('says so for a roll that does not exist', async () => {
    renderRoll('nope');
    expect(await screen.findByText('Roll not found')).toBeInTheDocument();
  });
});
