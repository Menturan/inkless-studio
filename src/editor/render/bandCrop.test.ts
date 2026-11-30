import { describe, expect, it } from 'vitest';
import type { RgbaImage } from '../../raster/types';
import { clearOutsideMask, cropToBand, labelShapeMask } from './bandCrop';

function image(width: number, height: number, fill: (x: number, y: number) => number): RgbaImage {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      data[index] = fill(x, y);
      data[index + 3] = 255;
    }
  }
  return { width, height, data };
}

const red = (picture: RgbaImage, x: number, y: number) => picture.data[(y * picture.width + x) * 4];
const alpha = (picture: RgbaImage, x: number, y: number) =>
  picture.data[(y * picture.width + x) * 4 + 3];

describe('cropToBand', () => {
  it('cuts the band out of a wider label', () => {
    const result = cropToBand(
      image(10, 2, (x) => x),
      { leftDots: 3, widthDots: 4 },
    );
    expect(result.width).toBe(4);
    expect([0, 1, 2, 3].map((x) => red(result, x, 1))).toEqual([3, 4, 5, 6]);
  });

  it('pads a narrower label with transparent columns', () => {
    const result = cropToBand(
      image(4, 1, (x) => x + 1),
      { leftDots: -3, widthDots: 10 },
    );
    expect(result.width).toBe(10);
    expect([0, 1, 2].map((x) => alpha(result, x, 0))).toEqual([0, 0, 0]);
    expect([3, 4, 5, 6].map((x) => red(result, x, 0))).toEqual([1, 2, 3, 4]);
    expect(alpha(result, 7, 0)).toBe(0);
  });

  it('gives an empty image when the band misses the label', () => {
    const result = cropToBand(
      image(4, 1, () => 9),
      { leftDots: 10, widthDots: 4 },
    );
    expect(Array.from(result.data).every((value) => value === 0)).toBe(true);
  });
});

describe('labelShapeMask', () => {
  it('is fully opaque for a rectangle', () => {
    const mask = labelShapeMask(6, 4, 'rect', 0);
    expect(alpha(mask, 0, 0)).toBe(255);
    expect(alpha(mask, 5, 3)).toBe(255);
  });

  it('cuts the corners of a rounded label only', () => {
    const mask = labelShapeMask(20, 20, 'rounded', 8);
    expect(alpha(mask, 0, 0)).toBe(0);
    expect(alpha(mask, 19, 19)).toBe(0);
    expect(alpha(mask, 10, 0)).toBe(255);
    expect(alpha(mask, 0, 10)).toBe(255);
  });

  it('is an ellipse for a circle', () => {
    const mask = labelShapeMask(20, 20, 'circle', 0);
    expect(alpha(mask, 0, 0)).toBe(0);
    expect(alpha(mask, 10, 10)).toBe(255);
    expect(alpha(mask, 10, 0)).toBe(255);
  });
});

describe('clearOutsideMask', () => {
  it('makes pixels outside the mask transparent', () => {
    const mask = labelShapeMask(20, 20, 'circle', 0);
    const cleared = clearOutsideMask(
      image(20, 20, () => 0),
      mask,
    );
    expect(alpha(cleared, 0, 0)).toBe(0);
    expect(alpha(cleared, 10, 10)).toBe(255);
  });
});
