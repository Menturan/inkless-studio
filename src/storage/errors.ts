/** Typed storage errors. Callers show their own user-facing text; `message` is for logs only. */
import type { z } from '../lib/zod';

export class ProjectNotFoundError extends Error {
  readonly projectId: string;

  constructor(projectId: string) {
    super(`Project not found: ${projectId}`);
    this.name = 'ProjectNotFoundError';
    this.projectId = projectId;
  }
}

/** A project row exists but cannot be read back (damaged or from an unsupported version). */
export class CorruptProjectError extends Error {
  readonly projectId: string;

  constructor(projectId: string, cause: unknown) {
    super(`Stored project is unreadable: ${projectId}`, { cause });
    this.name = 'CorruptProjectError';
    this.projectId = projectId;
  }
}

export class ImageNotFoundError extends Error {
  readonly imageId: string;

  constructor(imageId: string) {
    super(`Image not found: ${imageId}`);
    this.name = 'ImageNotFoundError';
    this.imageId = imageId;
  }
}

export class ImageTooLargeError extends Error {
  readonly byteLength: number;
  readonly maxBytes: number;

  constructor(byteLength: number, maxBytes: number) {
    super(`Image is ${String(byteLength)} bytes, the limit is ${String(maxBytes)}`);
    this.name = 'ImageTooLargeError';
    this.byteLength = byteLength;
    this.maxBytes = maxBytes;
  }
}

/** The image bytes could not be decoded to read their dimensions. */
export class ImageDecodeError extends Error {
  constructor(cause?: unknown) {
    super('Image could not be decoded', { cause });
    this.name = 'ImageDecodeError';
  }
}

export class BuiltInMediaProfileError extends Error {
  readonly profileId: string;

  constructor(profileId: string) {
    super(`Built-in media profile cannot be deleted: ${profileId}`);
    this.name = 'BuiltInMediaProfileError';
    this.profileId = profileId;
  }
}

export class InvalidMediaProfileError extends Error {
  readonly issues: readonly z.core.$ZodIssue[];

  constructor(issues: readonly z.core.$ZodIssue[]) {
    super('Invalid media profile');
    this.name = 'InvalidMediaProfileError';
    this.issues = issues;
  }
}

export class InvalidSettingsError extends Error {
  readonly issues: readonly z.core.$ZodIssue[];

  constructor(issues: readonly z.core.$ZodIssue[]) {
    super('Invalid settings');
    this.name = 'InvalidSettingsError';
    this.issues = issues;
  }
}

export type InvalidBundleReason =
  | 'too-large'
  | 'not-json'
  | 'unsupported-version'
  | 'schema'
  | 'too-many-images'
  | 'bad-image-data'
  | 'hash-mismatch'
  | 'missing-image';

/** A `.inkless` file that must not be imported. */
export class InvalidBundleError extends Error {
  readonly reason: InvalidBundleReason;
  readonly issues: readonly z.core.$ZodIssue[];

  constructor(reason: InvalidBundleReason, issues: readonly z.core.$ZodIssue[] = []) {
    super(`Invalid bundle: ${reason}`);
    this.name = 'InvalidBundleError';
    this.reason = reason;
    this.issues = issues;
  }
}

/** Export would exceed the bundle size limit (so it could not be imported again). */
export class BundleTooLargeError extends Error {
  readonly byteLength: number;
  readonly maxBytes: number;

  constructor(byteLength: number, maxBytes: number) {
    super(`Bundle is ${String(byteLength)} bytes, the limit is ${String(maxBytes)}`);
    this.name = 'BundleTooLargeError';
    this.byteLength = byteLength;
    this.maxBytes = maxBytes;
  }
}
