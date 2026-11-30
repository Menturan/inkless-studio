import { describe, expect, it } from 'vitest';
import { createImageElement } from '../../editor/factories';
import { applyImageEdits, editsOf } from './applyEdits';
import { gammaToSlider, sliderToGamma } from './gammaScale';

const element = createImageElement({
  assetId: 'a'.repeat(64),
  naturalWidth: 400,
  naturalHeight: 200,
  pageWidth: 384,
  pageHeight: 500,
});

describe('applyImageEdits', () => {
  it('keeps the size when the crop did not change', () => {
    const edited = applyImageEdits(
      element,
      { ...editsOf(element), flipX: true, dither: 'bayer4' },
      { width: 400, height: 200 },
    );
    expect(edited).toMatchObject({ width: 384, height: 192, flipX: true, dither: 'bayer4' });
  });

  it('keeps the width and takes the height of the new crop', () => {
    const edited = applyImageEdits(
      element,
      { ...editsOf(element), crop: { x: 0, y: 0, width: 100, height: 100 } },
      { width: 400, height: 200 },
    );
    expect(edited.width).toBe(384);
    expect(edited.height).toBe(384);
  });
});

describe('gamma scale', () => {
  it('maps 1 to the middle and round-trips', () => {
    expect(gammaToSlider(1)).toBe(0);
    expect(sliderToGamma(0)).toBe(1);
    expect(sliderToGamma(1)).toBe(5);
    expect(sliderToGamma(gammaToSlider(2))).toBe(2);
  });
});
