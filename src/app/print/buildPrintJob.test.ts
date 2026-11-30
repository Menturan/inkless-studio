import { describe, expect, it, vi } from 'vitest';
import { makeContent } from '../../storage/testFixtures';
import type { Calibration } from '../../media/types';
import { builtInRoll } from '../testUtils';
import { createRasterServiceImpl } from '../../raster';
import type { OrientationOptions, PageLayers, PrintMode } from '../../raster/types';
import {
  DEFAULT_GEOMETRY,
  composePrintJob,
  geometryFor,
  renderPrintPage,
  type PrintPageDeps,
} from './buildPrintJob';

const NEUTRAL: Calibration = { startOffsetMm: 0, pitchAdjustMm: 0, sideOffsetMm: 0 };
const STICKER = builtInRoll('sticker-57x25');

/** A page of `height` rows with one black dot in the top-left corner of the vector layer. */
function layers(width: number, height: number): PageLayers {
  const vector = new Uint8ClampedArray(width * height * 4);
  vector.set([0, 0, 0, 255], 0);
  return {
    width,
    height,
    imageLayers: [],
    vectorLayer: { width, height, data: vector },
  };
}

function fakeDeps(height: number, width = 384) {
  const renderLayers = vi.fn<PrintPageDeps['renderLayers']>(() =>
    Promise.resolve(layers(width, height)),
  );
  const service = createRasterServiceImpl();
  const renderPage = vi.fn<PrintPageDeps['renderPage']>((pageLayers, mode, orientation) =>
    Promise.resolve(service.renderPage(pageLayers, mode, orientation)),
  );
  return { renderLayers, renderPage };
}

const loadAsset = () => Promise.resolve(new Blob());

async function renderPage(
  overrides: { mode?: PrintMode; rotate180?: boolean; kind?: 'strip' | 'banner' } = {},
) {
  const deps = fakeDeps(40);
  const content = {
    ...makeContent(),
    format: { kind: overrides.kind ?? 'strip', lengthDots: 40 } as const,
  };
  const raster = await renderPrintPage(
    {
      content,
      geometry: DEFAULT_GEOMETRY,
      calibration: { ...NEUTRAL, sideOffsetMm: 1.5 },
      mode: overrides.mode ?? '1bpp',
      rotate180: overrides.rotate180 ?? false,
      loadAsset,
    },
    deps,
  );
  return { raster, deps, content };
}

describe('renderPrintPage', () => {
  it('renders with the printer geometry and calibration, then rasterises', async () => {
    const { raster, deps, content } = await renderPage({ mode: '4bpp' });
    expect(deps.renderLayers).toHaveBeenCalledWith(content, {
      printableWidthDots: 384,
      dotsPerMm: 8,
      calibration: { ...NEUTRAL, sideOffsetMm: 1.5 },
      loadAsset,
    });
    expect(deps.renderPage.mock.calls[0]?.[1]).toBe('4bpp');
    expect(raster).toMatchObject({ mode: '4bpp', width: 384, height: 40 });
  });

  it('rotates banners 90 degrees and strips not', async () => {
    const banner = await renderPage({ kind: 'banner' });
    expect(banner.deps.renderPage.mock.calls[0]?.[2]).toEqual<OrientationOptions>({
      rotate90: true,
      rotate180: false,
    });
    const strip = await renderPage({ rotate180: true });
    expect(strip.deps.renderPage.mock.calls[0]?.[2]).toEqual<OrientationOptions>({
      rotate90: false,
      rotate180: true,
    });
  });
});

describe('composePrintJob', () => {
  it('stacks the copies with the roll gap: height = copies layout', async () => {
    const { raster } = await renderPage();
    const job = composePrintJob(raster, STICKER, NEUTRAL, 3, 8);
    // 40 rows + 3 mm gap (24 rows) per copy.
    expect(job.raster.height).toBe(3 * 64);
    expect(job.raster.width).toBe(384);
    expect(job.retractDots).toBe(0);
    expect(job.pitchMm).toBe(8);
    expect(job.outlines.map((outline) => outline.y)).toEqual([0, 64, 128]);
    // The first dot of every copy is printed, the rows between copies stay blank.
    const rowBytes = 48;
    expect(job.raster.data[0]).toBe(1);
    expect(job.raster.data[64 * rowBytes]).toBe(1);
    expect(job.raster.data[40 * rowBytes]).toBe(0);
  });

  it('adds blank rows for a positive start offset', async () => {
    const { raster } = await renderPage();
    const job = composePrintJob(raster, STICKER, { ...NEUTRAL, startOffsetMm: 2 }, 1, 8);
    expect(job.raster.height).toBe(16 + 64);
    expect(job.raster.data[0]).toBe(0);
    expect(job.raster.data[16 * 48]).toBe(1);
  });

  it('retracts the paper first for a negative start offset', async () => {
    const { raster } = await renderPage();
    const job = composePrintJob(raster, STICKER, { ...NEUTRAL, startOffsetMm: -2 }, 2, 8);
    expect(job.retractDots).toBe(16);
    expect(job.raster.height).toBe(2 * 64);
  });

  it('applies the pitch adjustment and tells the pitch in millimetres', async () => {
    const { raster } = await renderPage();
    const job = composePrintJob(raster, STICKER, { ...NEUTRAL, pitchAdjustMm: 0.5 }, 2, 8);
    expect(job.pitchMm).toBe(8.5);
    expect(job.outlines[1]?.y).toBe(68);
  });

  it('draws no sticker outlines on continuous paper', async () => {
    const { raster } = await renderPage();
    const continuous = builtInRoll('continuous-58');
    expect(composePrintJob(raster, continuous, NEUTRAL, 2, 8).outlines).toEqual([]);
  });

  it('centres the outlines on the printable band, moved by the side offset', async () => {
    const { raster } = await renderPage();
    const centred = composePrintJob(raster, STICKER, NEUTRAL, 1, 8).outlines[0];
    // 57 mm = 456 dots, band 384: the label starts 36 dots left of the band.
    expect(centred).toMatchObject({ x: -36, width: 456, height: 200, shape: 'rounded' });
    const shifted = composePrintJob(raster, STICKER, { ...NEUTRAL, sideOffsetMm: 1 }, 1, 8);
    expect(shifted.outlines[0]?.x).toBe(-44);
  });
});

describe('geometryFor', () => {
  it('falls back to 384 dots at 8 per mm without a printer', () => {
    expect(geometryFor(null)).toEqual({ printableWidthDots: 384, dotsPerMm: 8 });
  });
});
