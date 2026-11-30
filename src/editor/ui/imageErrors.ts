import { ImageDecodeError, ImageTooLargeError, MAX_IMAGE_BYTES } from '../../storage';

/** Friendly text for a failed image import; never the error's own message. */
export function describeImageError(error: unknown): string {
  if (error instanceof ImageTooLargeError) {
    return `That image is too large. The limit is ${String(MAX_IMAGE_BYTES / (1024 * 1024))} MB.`;
  }
  if (error instanceof ImageDecodeError) {
    return 'That file could not be opened as an image. Try a PNG or JPEG.';
  }
  return 'The image could not be added. Try again.';
}
