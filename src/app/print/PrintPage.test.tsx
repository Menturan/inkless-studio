import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { documentContentSchema } from '../../document/schema';
import type { RenderDocumentToLayers } from '../../editor/api';
import { formatForProfile } from '../../media/geometry';
import {
  ImageNotFoundError,
  createProject,
  getProject,
  getSettings,
  saveMediaProfile,
} from '../../storage';
import { makeContent } from '../../storage/testFixtures';
import { PrinterError } from '../../printer';
import type { PageLayers, PrintMode } from '../../raster/types';
import { usePrinterStore } from '../printer/printerStore';
import {
  builtInRoll,
  fakeClassicConnection,
  fakeConnection,
  renderScreen,
  setUpScreenTest,
} from '../testUtils';
import type { PrintJob } from './buildPrintJob';
import { PrintPage } from './PrintPage';

const renderLayers = vi.hoisted(() => vi.fn<RenderDocumentToLayers>());

vi.mock('./printJobDeps', async () => {
  const { createRasterServiceImpl } = await import('../../raster');
  const service = createRasterServiceImpl();
  return {
    printPageDeps: {
      renderLayers: (...args: Parameters<RenderDocumentToLayers>) => renderLayers(...args),
      renderPage: (...args: Parameters<typeof service.renderPage>) =>
        Promise.resolve(service.renderPage(...args)),
    },
  };
});

vi.mock('./RollPreview', () => ({
  RollPreview: ({ job }: { job: PrintJob }) => (
    <div data-testid="roll-preview" data-height={job.raster.height} />
  ),
}));

setUpScreenTest();

const STICKER = builtInRoll('sticker-57x25');
/** A label page of 25 mm = 200 rows; the roll's 3 mm gap makes 224 rows per copy. */
const PAGE_ROWS = 200;
const COPY_ROWS = 224;

function page(): PageLayers {
  const vector = new Uint8ClampedArray(384 * PAGE_ROWS * 4);
  vector.set([0, 0, 0, 255], 0);
  return {
    width: 384,
    height: PAGE_ROWS,
    imageLayers: [],
    vectorLayer: { width: 384, height: PAGE_ROWS, data: vector },
  };
}

beforeEach(() => {
  renderLayers.mockReset();
  renderLayers.mockImplementation(() => Promise.resolve(page()));
  usePrinterStore.setState({ connection: null, status: null, state: 'idle', error: null });
});

async function openPrint(copies = 1, mode: PrintMode = '1bpp') {
  const content = documentContentSchema.parse({
    ...makeContent({ imageId: null, logoId: null }),
    format: formatForProfile(STICKER),
  });
  const created = await createProject({
    ...content,
    printSettings: { ...content.printSettings, copies, mode },
  });
  renderScreen(<PrintPage />, { path: '/print/:id', route: `/print/${created.id}` });
  await screen.findByTestId('roll-preview');
  return created;
}

function previewHeight(): number {
  return Number(screen.getByTestId('roll-preview').dataset.height);
}

describe('PrintPage: preview and settings', () => {
  it('previews the copies on the roll with the pitch', async () => {
    await openPrint(2);
    expect(previewHeight()).toBe(2 * COPY_ROWS);
    expect(within(screen.getByLabelText('Pitch')).getByText('28.0 mm')).toBeInTheDocument();
    expect(screen.getByText('Sticker roll 57 × 25 mm')).toBeInTheDocument();
    const [content, options] = renderLayers.mock.calls[0] ?? [];
    expect(content?.format.kind).toBe('label');
    expect(options).toMatchObject({ printableWidthDots: 384, dotsPerMm: 8 });
  });

  it('changes the copies, recomposes without re-rendering, and saves them in the design', async () => {
    const created = await openPrint();
    await userEvent.click(screen.getByRole('button', { name: 'More copies' }));
    await userEvent.click(screen.getByRole('button', { name: 'More copies' }));
    expect(screen.getByLabelText('Copies')).toHaveTextContent('3');
    await waitFor(() => {
      expect(previewHeight()).toBe(3 * COPY_ROWS);
    });
    expect(renderLayers).toHaveBeenCalledTimes(1);
    await waitFor(async () => {
      expect((await getProject(created.id)).printSettings.copies).toBe(3);
    });
  });

  it('keeps copies between 1 and 99', async () => {
    await openPrint(1);
    expect(screen.getByRole('button', { name: 'Fewer copies' })).toBeDisabled();
  });

  it('saves darkness and re-renders for the grey mode', async () => {
    const created = await openPrint();
    await userEvent.click(screen.getByRole('button', { name: /^Darkness 5/ }));
    await userEvent.click(screen.getByLabelText('Grey'));
    await waitFor(async () => {
      expect((await getProject(created.id)).printSettings).toMatchObject({
        darkness: 5,
        mode: '4bpp',
      });
    });
    await waitFor(() => {
      expect(renderLayers).toHaveBeenCalledTimes(2);
    });
    expect(screen.getByText('Darkest')).toBeInTheDocument();
  });

  it('lets the user choose another roll, warns about the size and remembers it', async () => {
    await openPrint();
    await userEvent.click(screen.getByRole('button', { name: /Roll: .* Change/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Sticker roll 57 × 30 mm/ }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      "This roll's labels are 57 × 30 mm, but the design is 57 × 25 mm.",
    );
    await waitFor(async () => {
      expect((await getSettings()).lastMediaProfileId).toBe('sticker-57x30');
    });
  });

  it('links to the calibration of the roll', async () => {
    await openPrint();
    expect(screen.getByRole('link', { name: /Calibrate this roll/ })).toHaveAttribute(
      'href',
      '/settings/rolls/sticker-57x25',
    );
  });

  it('shows a friendly message when the design cannot be rendered', async () => {
    renderLayers.mockRejectedValue(new ImageNotFoundError('abc'));
    const created = await createProject(makeContent());
    renderScreen(<PrintPage />, { path: '/print/:id', route: `/print/${created.id}` });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An image of this design is missing.',
    );
  });

  it('says so for a design that does not exist', async () => {
    renderScreen(<PrintPage />, { path: '/print/:id', route: '/print/nope' });
    expect(await screen.findByText('Design not found')).toBeInTheDocument();
  });
});

describe('PrintPage: printing', () => {
  it('asks to connect when there is no printer', async () => {
    await openPrint();
    await userEvent.click(screen.getByRole('button', { name: 'Connect printer' }));
    expect(await screen.findByRole('dialog', { name: 'Connect a printer' })).toBeInTheDocument();
  });

  it('prints the composed job and says how many stickers', async () => {
    const connection = fakeConnection();
    usePrinterStore.setState({ connection, state: 'connected', status: connection.status });
    await openPrint(3);
    expect(screen.getByText('MXW01 · 82% · 31 °C')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Print 3 stickers' }));
    await waitFor(() => {
      expect(connection.print).toHaveBeenCalledTimes(1);
    });
    const request = connection.print.mock.calls[0]?.[0];
    expect(request).toMatchObject({
      darkness: 3,
      heatProtection: true,
      labelMode: false,
      raster: { mode: '1bpp', width: 384, height: 3 * COPY_ROWS },
    });
  });

  it('prints a Grey design in black and white on a printer without grey, and says why', async () => {
    const connection = fakeClassicConnection();
    usePrinterStore.setState({ connection, state: 'connected', status: connection.status });
    await openPrint(1, '4bpp');
    expect(screen.getByText('GB02 · Experimental')).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'Grey' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Mode')).toHaveTextContent('1-bit');
    expect(
      screen.getByText('This printer prints black dots only, so there is no grey mode.'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Print 1 copy' }));
    await waitFor(() => {
      expect(connection.print).toHaveBeenCalledTimes(1);
    });
    expect(connection.print.mock.calls[0]?.[0].raster.mode).toBe('1bpp');
  });

  it('prints from 0 mm when the printer cannot pull back a negative start offset', async () => {
    await saveMediaProfile({
      ...STICKER,
      calibration: { startOffsetMm: -1.5, pitchAdjustMm: 0, sideOffsetMm: 0 },
    });
    const connection = fakeClassicConnection();
    const retract = vi.fn(() => Promise.resolve());
    usePrinterStore.setState({ connection: { ...connection, retract }, state: 'connected' });
    await openPrint(1);
    expect(screen.getByRole('status')).toHaveTextContent(
      "This roll's start offset is −1.5 mm, but GB02 can't pull paper back. It prints from 0 mm.",
    );
    await userEvent.click(screen.getByRole('button', { name: 'Print 1 copy' }));
    await waitFor(() => {
      expect(connection.print).toHaveBeenCalledTimes(1);
    });
    expect(retract).not.toHaveBeenCalled();
    expect(connection.print.mock.calls[0]?.[0].raster.height).toBe(COPY_ROWS);
  });

  it('calls a single print "1 copy"', async () => {
    const connection = fakeConnection();
    usePrinterStore.setState({ connection, state: 'connected' });
    await openPrint(1);
    expect(screen.getByRole('button', { name: 'Print 1 copy' })).toBeInTheDocument();
  });

  it('shows the printer failure in friendly words', async () => {
    const connection = fakeConnection();
    connection.print.mockRejectedValue(new PrinterError('hot', 'overheated'));
    usePrinterStore.setState({ connection, state: 'connected' });
    await openPrint();
    await userEvent.click(screen.getByRole('button', { name: 'Print 1 copy' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The printer is too hot — let it cool for a minute.',
    );
  });

  it('cancels a running print without an error', async () => {
    const connection = fakeConnection();
    connection.print.mockImplementation(
      (request) =>
        new Promise((_resolve, reject) => {
          request.onProgress?.(0.4);
          request.signal?.addEventListener('abort', () => {
            reject(new PrinterError('cancelled', 'aborted'));
          });
        }),
    );
    usePrinterStore.setState({ connection, state: 'connected' });
    await openPrint();
    await userEvent.click(screen.getByRole('button', { name: 'Print 1 copy' }));
    const progress = await screen.findByRole('progressbar', { name: 'Printing progress' });
    expect(progress).toHaveAttribute('aria-valuenow', '40');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(await screen.findByRole('button', { name: 'Print 1 copy' })).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
