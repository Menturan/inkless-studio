import { migrateDocument } from '../document/migrate';
import { db, type ImageRow } from './db';
import { collectAssetIds } from './assetReferences';
import { blobSchema } from './blobSchema';
import {
  CorruptProjectError,
  ImageDecodeError,
  ImageNotFoundError,
  ImageTooLargeError,
} from './errors';
import { sha256Hex } from './hash';
import { z } from '../lib/zod';

export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

export interface ImageDimensions {
  width: number;
  height: number;
}

/** Reads pixel dimensions of an encoded image. Injectable so tests need no decoder. */
export type DimensionReader = (blob: Blob) => Promise<ImageDimensions>;

export const readImageDimensions: DimensionReader = async (blob) => {
  if (typeof createImageBitmap !== 'function') throw new ImageDecodeError();
  try {
    const bitmap = await createImageBitmap(blob);
    const dimensions = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return dimensions;
  } catch (error) {
    throw new ImageDecodeError(error);
  }
};

export interface StoredImageInfo {
  id: string;
  mimeType: string;
  width: number;
  height: number;
  byteLength: number;
}

export interface StoredImage extends StoredImageInfo {
  blob: Blob;
  createdAt: string;
}

const imageRowSchema = z.object({
  id: z.string().min(1),
  blob: blobSchema,
  mimeType: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  byteLength: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
});

function toInfo(image: StoredImageInfo): StoredImageInfo {
  return {
    id: image.id,
    mimeType: image.mimeType,
    width: image.width,
    height: image.height,
    byteLength: image.byteLength,
  };
}

/** Stores the image under its content hash. The same bytes are stored once. */
export async function putImage(
  blob: Blob,
  readDimensions: DimensionReader = readImageDimensions,
): Promise<StoredImageInfo> {
  if (blob.size > MAX_IMAGE_BYTES) throw new ImageTooLargeError(blob.size, MAX_IMAGE_BYTES);
  const bytes = await blob.arrayBuffer();
  const id = await sha256Hex(bytes);

  const existing = await db.images.get(id);
  if (existing !== undefined) return toInfo(imageRowSchema.parse(existing));

  const { width, height } = await readDimensions(blob);
  const row: ImageRow = {
    id,
    blob,
    mimeType: blob.type === '' ? 'application/octet-stream' : blob.type,
    width,
    height,
    byteLength: bytes.byteLength,
    createdAt: new Date().toISOString(),
  };
  // `add` keeps the first row if two puts of the same bytes race.
  await db.images.add(row).catch((error: unknown) => {
    if (!(error instanceof Error && error.name === 'ConstraintError')) throw error;
  });
  return toInfo(row);
}

export async function getImage(id: string): Promise<StoredImage> {
  const row = await db.images.get(id);
  if (row === undefined) throw new ImageNotFoundError(id);
  return imageRowSchema.parse(row);
}

export interface ImageUrl {
  url: string;
  /** Releases the object URL; call when the image is no longer shown. */
  revoke: () => void;
}

export async function getImageUrl(id: string): Promise<ImageUrl> {
  const { blob } = await getImage(id);
  const url = URL.createObjectURL(blob);
  return {
    url,
    revoke: () => {
      URL.revokeObjectURL(url);
    },
  };
}

/**
 * Deletes images that no project references (image elements and QR logos). Returns how many.
 * Refuses (throws `CorruptProjectError`) when a project cannot be read, because its references
 * are unknown; delete that project first.
 */
export async function deleteUnusedImages(): Promise<number> {
  return db.transaction('rw', db.projects, db.images, async () => {
    const used = new Set<string>();
    for (const row of await db.projects.toArray()) {
      let document;
      try {
        document = migrateDocument(row.document);
      } catch (error) {
        throw new CorruptProjectError(row.id, error);
      }
      for (const id of collectAssetIds(document)) used.add(id);
    }
    const unused = (await db.images.toCollection().primaryKeys()).filter((id) => !used.has(id));
    await db.images.bulkDelete(unused);
    return unused.length;
  });
}
