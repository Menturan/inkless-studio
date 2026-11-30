import { describe, expect, it } from 'vitest';
import { renderPage } from './page';
import { unpack1bpp, unpack4bpp } from './pack';
import { previewImage } from './preview';
import { imageLayerDots } from './layer';
import { dotsToRgba } from './page';
import { rgbaFrom, solidRgba, type Rgba } from './testImages';
import {
  NEUTRAL_ADJUSTMENTS,
  type ImageTreatment,
  type OrientationOptions,
  type PageLayers,
  type RgbaImage,
} from './types';

const TREATMENT: ImageTreatment = {
  adjustments: NEUTRAL_ADJUSTMENTS,
  dither: 'threshold',
  threshold: 128,
};
const NO_ROTATION: OrientationOptions = { rotate90: false, rotate180: false };
const CLEAR: Rgba = [0, 0, 0, 0];
const BLACK: Rgba = [0, 0, 0, 255];
const WHITE: Rgba = [255, 255, 255, 255];

function page(
  width: number,
  height: number,
  parts: { image?: RgbaImage; vector?: RgbaImage; mask?: RgbaImage },
): PageLayers {
  return {
    width,
    height,
    imageLayers: parts.image ? [{ rgba: parts.image, treatment: TREATMENT }] : [],
    vectorLayer: parts.vector ?? solidRgba(width, height, CLEAR),
    ...(parts.mask ? { mask: parts.mask } : {}),
  };
}

function dots(layers: PageLayers, orientation = NO_ROTATION): number[] {
  const { raster } = renderPage(layers, '1bpp', orientation);
  return Array.from(unpack1bpp(raster.data, raster.width, raster.height).data);
}

describe('renderPage', () => {
  it('dithers image layers and combines layers with OR', () => {
    const image = rgbaFrom(8, 1, [BLACK, BLACK, WHITE, WHITE, WHITE, WHITE, WHITE, WHITE]);
    const vector = rgbaFrom(8, 1, [CLEAR, CLEAR, CLEAR, BLACK, CLEAR, CLEAR, CLEAR, CLEAR]);
    expect(dots(page(8, 1, { image, vector }))).toEqual([1, 1, 0, 1, 0, 0, 0, 0]);
  });

  it('thresholds anti-aliased vector pixels at 50 %', () => {
    const vector = rgbaFrom(8, 1, [
      [0, 0, 0, 102], // 0.4 -> paper
      [0, 0, 0, 153], // 0.6 -> black
      [0, 0, 0, 127],
      [0, 0, 0, 128],
      CLEAR,
      CLEAR,
      CLEAR,
      CLEAR,
    ]);
    expect(dots(page(8, 1, { vector }))).toEqual([0, 1, 0, 1, 0, 0, 0, 0]);
  });

  it('treats dark colours as black ink', () => {
    const vector = rgbaFrom(8, 1, [
      [200, 0, 0, 255],
      [255, 255, 0, 255],
      CLEAR,
      CLEAR,
      CLEAR,
      CLEAR,
      CLEAR,
      CLEAR,
    ]);
    expect(dots(page(8, 1, { vector })).slice(0, 2)).toEqual([1, 0]);
  });

  it('white vector ink stays paper on its own and clears image dots beneath it', () => {
    const image = solidRgba(8, 1, BLACK);
    const vector = rgbaFrom(8, 1, [
      WHITE, // opaque white over a black image: knock-out
      [255, 255, 255, 102], // 40 % white: too faint to clear
      [255, 255, 255, 153], // 60 % white: clears
      CLEAR,
      CLEAR,
      CLEAR,
      CLEAR,
      CLEAR,
    ]);
    expect(dots(page(8, 1, { image, vector }))).toEqual([0, 1, 0, 1, 1, 1, 1, 1]);
    // Without an image the white pixel is simply paper.
    expect(dots(page(8, 1, { vector }))).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('white ink wins over an image but black ink in the same layer wins over white elsewhere', () => {
    const image = solidRgba(8, 1, BLACK);
    const vector = rgbaFrom(8, 1, [WHITE, BLACK, CLEAR, CLEAR, CLEAR, CLEAR, CLEAR, CLEAR]);
    expect(dots(page(8, 1, { image, vector })).slice(0, 3)).toEqual([0, 1, 1]);
  });

  it('clears dots where the mask is transparent', () => {
    const image = solidRgba(8, 1, BLACK);
    const vector = solidRgba(8, 1, BLACK);
    const mask = rgbaFrom(8, 1, [
      BLACK,
      BLACK,
      BLACK,
      BLACK,
      CLEAR,
      CLEAR,
      [0, 0, 0, 1],
      [9, 9, 9, 200],
    ]);
    expect(dots(page(8, 1, { image, vector, mask }))).toEqual([1, 1, 1, 1, 0, 0, 1, 1]);
  });

  it('leaves no dots where an image layer is transparent', () => {
    const image = rgbaFrom(8, 1, [BLACK, CLEAR, CLEAR, CLEAR, CLEAR, CLEAR, CLEAR, CLEAR]);
    const layers = page(8, 1, { image });
    layers.imageLayers = layers.imageLayers.map((layer) => ({
      ...layer,
      treatment: { ...TREATMENT, dither: 'floyd-steinberg' },
    }));
    expect(dots(layers)).toEqual([1, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('rotates a banner so the output width equals the original height', () => {
    // 16 wide, 8 tall landscape page with one black dot top-left
    const vector = solidRgba(16, 8, CLEAR);
    vector.data.set(BLACK, 0);
    const rendered = renderPage(page(16, 8, { vector }), '1bpp', {
      rotate90: true,
      rotate180: false,
    });
    expect([rendered.raster.width, rendered.raster.height]).toEqual([8, 16]);
    expect(rendered.preview.width).toBe(8);
    expect(rendered.preview.height).toBe(16);
    const bitmap = unpack1bpp(rendered.raster.data, 8, 16);
    // top-left moves to top-right after a clockwise turn
    expect(bitmap.data[7]).toBe(1);
    expect(bitmap.data.reduce((sum, dot) => sum + dot, 0)).toBe(1);
  });

  it('rotates by 180° after the quarter turn', () => {
    const vector = solidRgba(8, 8, CLEAR);
    vector.data.set(BLACK, 0);
    const both = dots(page(8, 8, { vector }), { rotate90: true, rotate180: true });
    // top-left -> top-right (90°) -> bottom-left (180°)
    expect(both[7 * 8]).toBe(1);
    expect(both.reduce((sum, dot) => sum + dot, 0)).toBe(1);
  });

  it('packs 4bpp at width / 2 bytes per row with grey levels and pure vector ink', () => {
    const image = rgbaFrom(8, 2, [
      ...Array.from({ length: 8 }, (): Rgba => [128, 128, 128, 255]),
      ...Array.from({ length: 8 }, (): Rgba => [255, 255, 255, 255]),
    ]);
    const vector = solidRgba(8, 2, CLEAR);
    vector.data.set(BLACK, 0); // dot (0, 0)
    vector.data.set([0, 0, 0, 153], 4); // dot (1, 0)
    const rendered = renderPage(page(8, 2, { image, vector }), '4bpp', NO_ROTATION);
    expect(rendered.raster.mode).toBe('4bpp');
    expect(rendered.raster.data.length).toBe((8 / 2) * 2);
    const levels = unpack4bpp(rendered.raster.data, 8, 2);
    expect(Array.from(levels.data.slice(0, 8))).toEqual([15, 15, 7, 7, 7, 7, 7, 7]);
    expect(Array.from(levels.data.slice(8))).toEqual(new Array<number>(8).fill(0));
    // preview maps levels to greys: 15 -> 0, 7 -> 136, 0 -> 255
    expect(
      Array.from(rendered.preview.data.slice(0, 12 + 4).filter((_, i) => i % 4 === 0)),
    ).toEqual([0, 0, 136, 136]);
  });

  it('draws a preview that is exactly the packed result in pure black and white', () => {
    const vector = rgbaFrom(8, 1, [BLACK, CLEAR, BLACK, CLEAR, CLEAR, CLEAR, CLEAR, CLEAR]);
    const { raster, preview } = renderPage(page(8, 1, { vector }), '1bpp', NO_ROTATION);
    const bitmap = unpack1bpp(raster.data, 8, 1);
    expect(preview).toEqual(dotsToRgba(bitmap, '1bpp'));
    expect(Array.from(preview.data.slice(0, 8))).toEqual([0, 0, 0, 255, 255, 255, 255, 255]);
  });

  it('rejects layers that do not match the page size', () => {
    expect(() =>
      renderPage(page(8, 2, { vector: solidRgba(8, 1, CLEAR) }), '1bpp', NO_ROTATION),
    ).toThrow(RangeError);
  });

  it('rejects widths the printer cannot take', () => {
    expect(() => renderPage(page(12, 1, {}), '1bpp', NO_ROTATION)).toThrow(RangeError);
  });
});

describe('previewImage', () => {
  it('equals the dithered dots rendered as black-on-white RGBA', () => {
    const pixels: Rgba[] = Array.from({ length: 16 * 4 }, (_, i): Rgba => {
      const v = Math.round(((i % 16) / 15) * 255);
      return [v, v, v, 255];
    });
    const rgba = rgbaFrom(16, 4, pixels);
    for (const dither of ['threshold', 'floyd-steinberg', 'bayer8', 'halftone'] as const) {
      const treatment: ImageTreatment = { ...TREATMENT, dither };
      const preview = previewImage(rgba, treatment);
      expect(preview).toEqual(dotsToRgba(imageLayerDots(rgba, treatment), '1bpp'));
      expect(preview.data.length).toBe(16 * 4 * 4);
      for (let i = 0; i < preview.data.length; i += 4) {
        const grey = preview.data[i];
        expect(grey === 0 || grey === 255).toBe(true);
        expect(preview.data[i + 3]).toBe(255);
      }
    }
  });
});
