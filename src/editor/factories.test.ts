import { describe, expect, it } from 'vitest';
import { documentContentSchema, elementSchema } from '../document/schema';
import {
  createDocumentContent,
  createImageElement,
  createLineElement,
  createQrElement,
  createShapeElement,
  createTextElement,
  qrDotsPerModule,
} from './factories';

const PAGE = { width: 384, height: 520 };

describe('factories', () => {
  it('creates a valid empty document for every format', () => {
    const formats = [
      { kind: 'strip', lengthDots: 400 },
      { kind: 'banner', lengthDots: 800 },
      {
        kind: 'label',
        mediaProfileId: 'sticker-57x25',
        widthMm: 57,
        heightMm: 25,
        shape: 'rounded',
        cornerRadiusMm: 2,
      },
    ] as const;
    for (const format of formats) {
      const content = createDocumentContent(format, 'Test');
      expect(documentContentSchema.safeParse(content).success).toBe(true);
      expect(content.elements).toEqual([]);
    }
  });

  it('creates elements that pass the element schema, centred, with unique ids', () => {
    const elements = [
      createTextElement(PAGE),
      createQrElement(PAGE),
      createShapeElement(PAGE),
      createLineElement(PAGE),
      createImageElement({
        assetId: 'a'.repeat(64),
        naturalWidth: 1000,
        naturalHeight: 500,
        pageWidth: PAGE.width,
        pageHeight: PAGE.height,
      }),
    ];
    for (const element of elements) expect(elementSchema.safeParse(element).success).toBe(true);
    expect(new Set(elements.map((element) => element.id)).size).toBe(elements.length);
    const shape = createShapeElement(PAGE);
    expect(shape.x + shape.width / 2).toBe(PAGE.width / 2);
    expect(shape.y + shape.height / 2).toBe(PAGE.height / 2);
  });

  it('fits an image to the page keeping its aspect ratio', () => {
    const image = createImageElement({
      assetId: 'a'.repeat(64),
      naturalWidth: 2000,
      naturalHeight: 1000,
      pageWidth: 384,
      pageHeight: 520,
    });
    expect(image.width).toBe(384);
    expect(image.height).toBe(192);
    expect(image.dither).toBe('atkinson');
    expect(image.threshold).toBe(128);
    expect(image.x).toBe(0);
    expect(image.y).toBe(164);
    const tall = createImageElement({
      assetId: 'a'.repeat(64),
      naturalWidth: 100,
      naturalHeight: 1000,
      pageWidth: 384,
      pageHeight: 200,
    });
    expect(tall.height).toBe(200);
    expect(tall.width).toBe(20);
  });

  it('sizes a QR code so it scans', () => {
    const empty = createQrElement(PAGE);
    expect(empty.content).toEqual({ kind: 'url', url: '' });
    const filled = createQrElement(PAGE, { kind: 'url', url: 'https://example.com/a/path' });
    expect(qrDotsPerModule(filled)).toBeGreaterThanOrEqual(3);
    const small = createQrElement(
      { width: 456, height: 200 },
      { kind: 'url', url: 'https://example.com' },
    );
    expect(small.size).toBeLessThanOrEqual(184);
  });
});
