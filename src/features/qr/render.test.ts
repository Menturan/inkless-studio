import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { QrStyle } from '../../document/schema';
import { DEFAULT_QR_STYLE } from './defaults';
import { renderQrCode } from './render';

// jsdom has no canvas, so the library is replaced; these tests cover how it is configured.
const mocks = vi.hoisted((): { constructed: Record<string, unknown>[]; png: Blob | null } => ({
  constructed: [],
  png: null,
}));

vi.mock('qr-code-styling', () => ({
  default: class {
    constructor(options: Record<string, unknown>) {
      mocks.constructed.push(options);
    }
    getRawData(): Promise<Blob | null> {
      return Promise.resolve(mocks.png);
    }
  },
}));

const url = { kind: 'url', url: 'https://example.com' } as const;
const createObjectURL = vi.fn(() => 'blob:logo');
const revokeObjectURL = vi.fn();

beforeEach(() => {
  mocks.constructed.length = 0;
  mocks.png = new Blob(['png'], { type: 'image/png' });
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
});

afterEach(() => {
  createObjectURL.mockClear();
  revokeObjectURL.mockClear();
});

function lastOptions(): Record<string, unknown> {
  const options = mocks.constructed.at(-1);
  if (!options) throw new Error('QRCodeStyling was not constructed');
  return options;
}

describe('renderQrCode', () => {
  it('returns the PNG with black-on-white canvas options and the style mapped through', async () => {
    const style: QrStyle = {
      ...DEFAULT_QR_STYLE,
      dotType: 'rounded',
      cornerSquareType: 'extra-rounded',
      cornerDotType: 'dot',
      errorCorrection: 'Q',
    };
    const png = await renderQrCode({ content: url, style, sizeDots: 290 });
    expect(png).toBe(mocks.png);
    expect(lastOptions()).toMatchObject({
      type: 'canvas',
      width: 290,
      height: 290,
      data: 'https://example.com',
      qrOptions: { errorCorrectionLevel: 'Q' },
      dotsOptions: { type: 'rounded', color: '#000000' },
      cornersSquareOptions: { type: 'extra-rounded', color: '#000000' },
      cornersDotOptions: { type: 'dot', color: '#000000' },
      backgroundOptions: { color: '#ffffff' },
    });
  });

  it('sizes the quiet zone to style.margin modules', async () => {
    // "https://example.com" at M is 25 modules; 290 / (25 + 4) = 10 dots per module.
    await renderQrCode({ content: url, style: DEFAULT_QR_STYLE, sizeDots: 290 });
    expect(lastOptions()).toMatchObject({ margin: 20 });
    await renderQrCode({ content: url, style: { ...DEFAULT_QR_STYLE, margin: 0 }, sizeDots: 290 });
    expect(lastOptions()).toMatchObject({ margin: 0 });
  });

  it('forces error correction H and passes the logo when one is given', async () => {
    const logo = new Blob(['x'], { type: 'image/png' });
    await renderQrCode({ content: url, style: DEFAULT_QR_STYLE, sizeDots: 300, logo });
    expect(lastOptions()).toMatchObject({
      image: 'blob:logo',
      qrOptions: { errorCorrectionLevel: 'H' },
      imageOptions: { hideBackgroundDots: true },
    });
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:logo');
  });

  it('sets no image without a logo', async () => {
    await renderQrCode({ content: url, style: DEFAULT_QR_STYLE, sizeDots: 300, logo: null });
    expect(lastOptions()).toMatchObject({ image: undefined });
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('rejects empty content and a failed render, and still revokes the logo', async () => {
    await expect(
      renderQrCode({ content: { kind: 'url', url: ' ' }, style: DEFAULT_QR_STYLE, sizeDots: 100 }),
    ).rejects.toThrow();
    mocks.png = null;
    await expect(
      renderQrCode({
        content: url,
        style: DEFAULT_QR_STYLE,
        sizeDots: 100,
        logo: new Blob(['x']),
      }),
    ).rejects.toThrow();
    expect(revokeObjectURL).toHaveBeenCalledTimes(1);
  });
});
