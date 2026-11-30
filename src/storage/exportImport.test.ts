import { describe, expect, it } from 'vitest';
import { InvalidDocumentError, migrateDocumentContent } from '../document/migrate';
import { z } from '../lib/zod';
import { base64ToBytes, bytesToBase64 } from './base64';
import { MAX_BUNDLE_BYTES } from './bundleSchema';
import { db } from './db';
import { ImageNotFoundError, type InvalidBundleReason } from './errors';
import { exportProjectBundle, importProjectBundle } from './exportImport';
import { putImage } from './images';
import { createProject, deleteProject, listProjects } from './projects';
import {
  IMAGE_BYTES,
  fixtureAssetIds,
  makeContent,
  setUpEmptyDatabase,
  storeFixtureImages,
} from './testFixtures';

setUpEmptyDatabase();

const looseImageSchema = z.looseObject({
  mimeType: z.string(),
  width: z.number(),
  height: z.number(),
  data: z.string(),
});
const looseBundleSchema = z.looseObject({ images: z.record(z.string(), looseImageSchema) });
type LooseImage = z.infer<typeof looseImageSchema>;
type LooseBundle = z.infer<typeof looseBundleSchema>;

async function parseBundle(blob: Blob): Promise<LooseBundle> {
  return looseBundleSchema.parse(JSON.parse(await blob.text()));
}

async function exportFixture(): Promise<{ bundle: LooseBundle; sourceId: string }> {
  const { imageId, logoId } = await storeFixtureImages();
  const source = await createProject(makeContent({ imageId, logoId }));
  const blob = await exportProjectBundle(source.id);
  expect(blob.type).toBe('application/json');
  return { bundle: await parseBundle(blob), sourceId: source.id };
}

/** Copy of `bundle` with the main fixture image changed. */
async function withImage(bundle: LooseBundle, patch: Partial<LooseImage>): Promise<LooseBundle> {
  const { imageId } = await fixtureAssetIds();
  const original = bundle.images[imageId];
  if (original === undefined) throw new Error('fixture image missing');
  return { ...bundle, images: { ...bundle.images, [imageId]: { ...original, ...patch } } };
}

function asBlob(json: unknown): Blob {
  return new Blob([JSON.stringify(json)], { type: 'application/json' });
}

async function expectReason(file: Blob, reason: InvalidBundleReason): Promise<void> {
  await expect(importProjectBundle(file)).rejects.toMatchObject({
    name: 'InvalidBundleError',
    reason,
  });
}

describe('base64', () => {
  it('round-trips bytes', () => {
    const bytes = new Uint8Array(70_000).map((_, i) => i % 256);
    expect(base64ToBytes(bytesToBase64(bytes))).toEqual(bytes);
  });
});

describe('export and import', () => {
  it('round-trips a project with its images as a new project', async () => {
    const { bundle, sourceId } = await exportFixture();
    const { imageId, logoId } = await fixtureAssetIds();
    expect(Object.keys(bundle.images).toSorted()).toEqual([imageId, logoId].toSorted());

    // Fresh device: no projects, no images.
    await deleteProject(sourceId);
    await db.images.clear();

    const imported = await importProjectBundle(asBlob(bundle));
    expect(imported.id).not.toBe(sourceId);
    expect(imported.name).toBe('Test design');
    expect(migrateDocumentContent(imported)).toEqual(makeContent({ imageId, logoId }));
    expect((await listProjects()).projects.map((p) => p.id)).toEqual([imported.id]);

    const restored = await db.images.get(imageId);
    expect(restored?.width).toBe(4);
    expect(restored?.mimeType).toBe('image/png');
    expect(
      new Uint8Array(await (restored?.blob.arrayBuffer() ?? Promise.resolve(new ArrayBuffer(0)))),
    ).toEqual(IMAGE_BYTES);
    expect(await db.images.get(logoId)).toBeDefined();
  });

  it('importing twice creates two projects and one copy of each image', async () => {
    const { bundle } = await exportFixture();
    const a = await importProjectBundle(asBlob(bundle));
    const b = await importProjectBundle(asBlob(bundle));
    expect(a.id).not.toBe(b.id);
    expect(await db.images.count()).toBe(2);
  });

  it('exports only the images the document references', async () => {
    const { imageId, logoId } = await storeFixtureImages();
    await putImage(new Blob([new Uint8Array([77])], { type: 'image/png' }), () =>
      Promise.resolve({ width: 1, height: 1 }),
    );
    const doc = await createProject(makeContent({ imageId, logoId }));
    const bundle = await parseBundle(await exportProjectBundle(doc.id));
    expect(Object.keys(bundle.images)).toHaveLength(2);
  });

  it('fails to export when a referenced image is missing', async () => {
    const doc = await createProject(makeContent());
    await expect(exportProjectBundle(doc.id)).rejects.toBeInstanceOf(ImageNotFoundError);
  });

  it('rejects an image whose bytes do not match its hash', async () => {
    const { bundle } = await exportFixture();
    await db.images.clear();
    const tampered = await withImage(bundle, { data: bytesToBase64(new Uint8Array([6, 6, 6])) });
    await expectReason(asBlob(tampered), 'hash-mismatch');
    expect(await db.images.count()).toBe(0);
    expect(await db.projects.count()).toBe(1);
  });

  it('rejects a disallowed mime type', async () => {
    const { bundle } = await exportFixture();
    await expectReason(asBlob(await withImage(bundle, { mimeType: 'image/svg+xml' })), 'schema');
  });

  it('rejects malformed base64', async () => {
    const { bundle } = await exportFixture();
    await expectReason(
      asBlob(await withImage(bundle, { data: '***not base64***' })),
      'bad-image-data',
    );
  });

  it('rejects a referenced image that is not in the bundle', async () => {
    const { bundle } = await exportFixture();
    const { imageId } = await fixtureAssetIds();
    const images = Object.fromEntries(
      Object.entries(bundle.images).filter(([id]) => id !== imageId),
    );
    await expectReason(asBlob({ ...bundle, images }), 'missing-image');
  });

  it('rejects an image over 20 MB', async () => {
    const { bundle } = await exportFixture();
    const huge = await withImage(bundle, {
      data: bytesToBase64(new Uint8Array(20 * 1024 * 1024 + 3)),
    });
    await expectReason(asBlob(huge), 'schema');
  });

  it('rejects more than 200 images', async () => {
    const { bundle } = await exportFixture();
    const extra = { mimeType: 'image/png', width: 1, height: 1, data: bytesToBase64(IMAGE_BYTES) };
    const images = { ...bundle.images };
    for (let i = 0; i < 200; i += 1) images[`extra-${String(i)}`] = extra;
    await expectReason(asBlob({ ...bundle, images }), 'too-many-images');
  });

  it('rejects bundles over 60 MB', async () => {
    await expectReason(new Blob([new Uint8Array(MAX_BUNDLE_BYTES + 1)]), 'too-large');
  });

  it('rejects non-JSON, wrong format and newer bundle versions', async () => {
    await expectReason(new Blob(['not json']), 'not-json');
    await expectReason(asBlob({ format: 'other' }), 'schema');
    const { bundle } = await exportFixture();
    await expectReason(asBlob({ ...bundle, bundleVersion: 2 }), 'unsupported-version');
  });

  it('rejects an invalid document with InvalidDocumentError', async () => {
    const { bundle } = await exportFixture();
    await expect(
      importProjectBundle(asBlob({ ...bundle, document: { schemaVersion: 1 } })),
    ).rejects.toBeInstanceOf(InvalidDocumentError);
  });
});
