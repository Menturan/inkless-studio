import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { documentContentSchema } from '../../document/schema';
import type { RenderDocumentToLayers } from '../../editor/api';
import { formatForProfile } from '../../media/geometry';
import { PrinterError } from '../../printer';
import type { PageLayers } from '../../raster/types';
import { makeContent } from '../../storage/testFixtures';
import { usePrinterStore } from '../printer/printerStore';
import { builtInRoll, fakeConnection, renderScreen, setUpScreenTest } from '../testUtils';
import { PrintScreen } from './PrintScreen';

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
  RollPreview: () => <div data-testid="roll-preview" />,
}));

setUpScreenTest();

const PAGE_ROWS = 200;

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

const DESIGN = documentContentSchema.parse({
  ...makeContent({ imageId: null, logoId: null }),
  format: formatForProfile(builtInRoll('sticker-57x25')),
});

beforeEach(() => {
  renderLayers.mockReset();
  renderLayers.mockImplementation(() => Promise.resolve(page()));
  usePrinterStore.setState({ connection: null, status: null, state: 'idle', error: null });
});

function show(onPrinted: () => void) {
  renderScreen(
    <PrintScreen
      design={DESIGN}
      backTo="/back"
      backLabel="Back"
      initialPrintSettings={{ darkness: 3, mode: '1bpp', copies: 1 }}
      onRemember={() => undefined}
      onPrinted={onPrinted}
    />,
  );
}

describe('PrintScreen: onPrinted', () => {
  it('is called once after a print succeeded', async () => {
    const connection = fakeConnection();
    usePrinterStore.setState({ connection, state: 'connected' });
    const onPrinted = vi.fn();
    show(onPrinted);
    await userEvent.click(await screen.findByRole('button', { name: 'Print 1 copy' }));
    await waitFor(() => {
      expect(onPrinted).toHaveBeenCalledTimes(1);
    });
    expect(connection.print).toHaveBeenCalledTimes(1);
  });

  it('is not called when the print fails', async () => {
    const connection = fakeConnection();
    connection.print.mockRejectedValue(new PrinterError('hot', 'overheated'));
    usePrinterStore.setState({ connection, state: 'connected' });
    const onPrinted = vi.fn();
    show(onPrinted);
    await userEvent.click(await screen.findByRole('button', { name: 'Print 1 copy' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(onPrinted).not.toHaveBeenCalled();
  });
});
