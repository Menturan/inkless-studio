/** Test-only helpers: a valid document factory and storage setup for fake-indexeddb. */
import { afterEach, beforeEach, vi } from 'vitest';
import { Blob as NodeBlob } from 'node:buffer';
import type { DocumentContent, InklessDocument } from '../document/schema';
import { DEFAULT_PRINT_SETTINGS, SCHEMA_VERSION } from '../document/schema';
import { db } from './db';
import { sha256Hex } from './hash';
import { putImage } from './images';

const BASE_ELEMENT = { x: 0, y: 0, rotation: 0, locked: false, hidden: false };

export const IMAGE_BYTES = new Uint8Array([1, 2, 3, 4, 5]);
export const LOGO_BYTES = new Uint8Array([9, 8, 7]);

export function pngBlob(bytes: Uint8Array<ArrayBuffer> = IMAGE_BYTES): Blob {
  return new Blob([bytes], { type: 'image/png' });
}

/** Stores both fixture images (fixed dimensions, no decoder needed) and returns their ids. */
export async function storeFixtureImages(): Promise<{ imageId: string; logoId: string }> {
  const dims = () => Promise.resolve({ width: 4, height: 2 });
  const image = await putImage(pngBlob(IMAGE_BYTES), dims);
  const logo = await putImage(pngBlob(LOGO_BYTES), dims);
  return { imageId: image.id, logoId: logo.id };
}

export async function fixtureAssetIds(): Promise<{ imageId: string; logoId: string }> {
  return { imageId: await sha256Hex(IMAGE_BYTES), logoId: await sha256Hex(LOGO_BYTES) };
}

/** One text, one image and one QR element with a logo. */
export function makeContent(
  overrides: { name?: string; imageId?: string | null; logoId?: string | null } = {},
): DocumentContent {
  const imageId = overrides.imageId === undefined ? 'a'.repeat(64) : overrides.imageId;
  const logoId = overrides.logoId === undefined ? 'b'.repeat(64) : overrides.logoId;
  return {
    schemaVersion: SCHEMA_VERSION,
    name: overrides.name ?? 'Test design',
    format: { kind: 'strip', lengthDots: 200 },
    elements: [
      {
        ...BASE_ELEMENT,
        id: 'text-1',
        name: 'Title',
        type: 'text',
        text: 'Hello',
        fontFamily: 'Roboto',
        fontSize: 32,
        fontStyle: 'normal',
        underline: false,
        align: 'left',
        lineHeight: 1,
        letterSpacing: 0,
        width: 300,
        fill: 'black',
        background: null,
        padding: 0,
      },
      ...(imageId === null
        ? []
        : [
            {
              ...BASE_ELEMENT,
              id: 'image-1',
              name: 'Photo',
              type: 'image' as const,
              assetId: imageId,
              crop: null,
              width: 100,
              height: 50,
              flipX: false,
              flipY: false,
              adjustments: { brightness: 0, contrast: 0, gamma: 1, sharpen: 0, invert: false },
              dither: 'floyd-steinberg' as const,
              threshold: 128,
            },
          ]),
      {
        ...BASE_ELEMENT,
        id: 'qr-1',
        name: 'QR',
        type: 'qr',
        content: { kind: 'url', url: 'https://example.com' },
        style: {
          dotType: 'square',
          cornerSquareType: 'square',
          cornerDotType: 'square',
          errorCorrection: 'H',
          logoAssetId: logoId,
          margin: 1,
        },
        size: 120,
      },
    ],
    printSettings: DEFAULT_PRINT_SETTINGS,
  };
}

export function makeDocument(
  overrides: Partial<InklessDocument> = {},
  contentOverrides: Parameters<typeof makeContent>[0] = {},
): InklessDocument {
  return {
    ...makeContent(contentOverrides),
    id: 'doc-1',
    createdAt: '2026-03-11T09:00:00.000Z',
    updatedAt: '2026-03-11T09:00:00.000Z',
    ...overrides,
  };
}

/**
 * Registers hooks that give each test an empty database. jsdom's `Blob` cannot be stored by
 * fake-indexeddb (structured clone turns it into a plain object), so Node's `Blob`, which
 * structured-clones correctly, replaces it for the test.
 */
export function setUpEmptyDatabase(): void {
  beforeEach(async () => {
    vi.stubGlobal('Blob', NodeBlob);
    await db.delete();
    await db.open();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
}
