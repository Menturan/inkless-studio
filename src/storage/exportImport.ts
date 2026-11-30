import { migrateDocument, migrateDocumentContent } from '../document/migrate';
import type { InklessDocument } from '../document/schema';
import { z } from '../lib/zod';
import { collectAssetIds } from './assetReferences';
import { base64ToBytes, bytesToBase64 } from './base64';
import {
  BUNDLE_FORMAT,
  BUNDLE_VERSION,
  MAX_BUNDLE_BYTES,
  MAX_BUNDLE_IMAGES,
  bundleSchema,
  bundleVersionProbeSchema,
  type BundleImage,
} from './bundleSchema';
import { BundleTooLargeError, InvalidBundleError } from './errors';
import { sha256Hex } from './hash';
import { MAX_IMAGE_BYTES, getImage, putImage } from './images';
import { createProject, getProject } from './projects';

/** Builds a `.inkless` file for a project, with only the images it references. */
export async function exportProjectBundle(id: string): Promise<Blob> {
  const document = await getProject(id);
  const images: Record<string, BundleImage> = {};
  for (const assetId of collectAssetIds(document)) {
    const image = await getImage(assetId);
    images[assetId] = {
      mimeType: z
        .enum(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
        .parse(image.mimeType),
      width: image.width,
      height: image.height,
      data: bytesToBase64(new Uint8Array(await image.blob.arrayBuffer())),
    };
  }
  const json = JSON.stringify({
    format: BUNDLE_FORMAT,
    bundleVersion: BUNDLE_VERSION,
    exportedAt: new Date().toISOString(),
    document,
    images,
  });
  const bundle = new Blob([json], { type: 'application/json' });
  if (bundle.size > MAX_BUNDLE_BYTES) throw new BundleTooLargeError(bundle.size, MAX_BUNDLE_BYTES);
  return bundle;
}

async function readBundleJson(file: Blob): Promise<unknown> {
  if (file.size > MAX_BUNDLE_BYTES) throw new InvalidBundleError('too-large');
  try {
    return JSON.parse(await file.text());
  } catch {
    throw new InvalidBundleError('not-json');
  }
}

interface VerifiedImage {
  assetId: string;
  blob: Blob;
  width: number;
  height: number;
}

async function verifyImage(assetId: string, image: BundleImage): Promise<VerifiedImage> {
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    bytes = base64ToBytes(image.data);
  } catch {
    throw new InvalidBundleError('bad-image-data');
  }
  if (bytes.byteLength > MAX_IMAGE_BYTES) throw new InvalidBundleError('bad-image-data');
  if ((await sha256Hex(bytes)) !== assetId) throw new InvalidBundleError('hash-mismatch');
  return {
    assetId,
    blob: new Blob([bytes], { type: image.mimeType }),
    width: image.width,
    height: image.height,
  };
}

/**
 * Validates a `.inkless` file completely before storing anything, then stores its images
 * (deduplicated) and saves the design as a NEW project (new id, name kept, timestamps now).
 * Images no element references are ignored. Throws `InvalidBundleError` or
 * `InvalidDocumentError` / `UnsupportedDocumentVersionError` from the migration.
 */
export async function importProjectBundle(file: Blob): Promise<InklessDocument> {
  const json = await readBundleJson(file);

  const probe = bundleVersionProbeSchema.safeParse(json);
  if (probe.success && probe.data.bundleVersion !== BUNDLE_VERSION) {
    throw new InvalidBundleError('unsupported-version');
  }
  const parsed = bundleSchema.safeParse(json);
  if (!parsed.success) throw new InvalidBundleError('schema', parsed.error.issues);
  const bundle = parsed.data;
  if (Object.keys(bundle.images).length > MAX_BUNDLE_IMAGES) {
    throw new InvalidBundleError('too-many-images');
  }

  const document = migrateDocument(bundle.document);
  const verified: VerifiedImage[] = [];
  for (const assetId of collectAssetIds(document)) {
    const image = bundle.images[assetId];
    if (image === undefined) throw new InvalidBundleError('missing-image');
    verified.push(await verifyImage(assetId, image));
  }

  for (const { blob, width, height } of verified) {
    await putImage(blob, () => Promise.resolve({ width, height }));
  }
  return createProject(migrateDocumentContent(document));
}
