import { z } from '../lib/zod';
import { MAX_IMAGE_BYTES } from './images';

export const BUNDLE_FORMAT = 'inkless';
export const BUNDLE_VERSION = 1;
export const MAX_BUNDLE_BYTES = 60 * 1024 * 1024;
export const MAX_BUNDLE_IMAGES = 200;
export const BUNDLE_IMAGE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
] as const;

/** Upper bound of the base64 text for a payload of MAX_IMAGE_BYTES. */
const MAX_BASE64_LENGTH = Math.ceil(MAX_IMAGE_BYTES / 3) * 4;

export const bundleImageSchema = z.object({
  mimeType: z.enum(BUNDLE_IMAGE_MIME_TYPES),
  width: z.number().int().positive().max(100_000),
  height: z.number().int().positive().max(100_000),
  data: z.string().max(MAX_BASE64_LENGTH),
});
export type BundleImage = z.infer<typeof bundleImageSchema>;

/** `document` stays `unknown` here; it is validated and migrated by `migrateDocument`. */
export const bundleSchema = z.object({
  format: z.literal(BUNDLE_FORMAT),
  bundleVersion: z.literal(BUNDLE_VERSION),
  exportedAt: z.iso.datetime(),
  document: z.unknown(),
  images: z.record(z.string().min(1).max(64), bundleImageSchema),
});

/** Reads the version first so a newer file is reported as such, not as a schema error. */
export const bundleVersionProbeSchema = z.object({
  format: z.literal(BUNDLE_FORMAT),
  bundleVersion: z.number().int(),
});
