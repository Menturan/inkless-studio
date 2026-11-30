import { InvalidDocumentError, UnsupportedDocumentVersionError } from '../../document/migrate';
import {
  BuiltInMediaProfileError,
  BundleTooLargeError,
  CorruptProjectError,
  ImageDecodeError,
  ImageNotFoundError,
  ImageTooLargeError,
  InvalidBundleError,
  InvalidMediaProfileError,
  ProjectNotFoundError,
  type InvalidBundleReason,
} from '../../storage';
import { friendlyPrinterError, toPrinterFailure } from './friendlyPrinterError';
import { PrinterError } from '../../printer';
import { StripTooLargeError } from '../designs/stripFromImages';
import { NoSharedImageError, SharedImagesMissingError } from '../share/shareIds';

const BUNDLE_COPY: Record<InvalidBundleReason, string> = {
  'too-large': 'This file is too large to import.',
  'not-json': "This file isn't an Inkless Studio design.",
  'unsupported-version': 'This file was made with a newer version of Inkless Studio.',
  schema: "This file isn't a valid Inkless Studio design.",
  'too-many-images': 'This design has too many images to import.',
  'bad-image-data': 'An image in this file is damaged.',
  'hash-mismatch': 'An image in this file is damaged.',
  'missing-image': 'An image is missing from this file.',
};

const GENERIC = 'Something went wrong. Please try again.';

/**
 * Friendly English copy for an error thrown by storage, the document layer or the printer.
 * The technical message is never shown; it stays in the console for the developer.
 */
export function friendlyError(error: unknown): string {
  if (error instanceof PrinterError) return friendlyPrinterError(toPrinterFailure(error));
  if (error instanceof InvalidBundleError) return BUNDLE_COPY[error.reason];
  if (error instanceof BundleTooLargeError) return 'This design is too large to export.';
  if (error instanceof StripTooLargeError) return 'These images are too tall to fit on one strip.';
  if (error instanceof NoSharedImageError) {
    return 'No picture came with the share. Share it again as an image.';
  }
  if (error instanceof SharedImagesMissingError) {
    return 'The shared images are gone. Share them again from the other app.';
  }
  if (error instanceof ImageTooLargeError) return 'This image is too large. Try a smaller one.';
  if (error instanceof ImageDecodeError) return "This image couldn't be read.";
  if (error instanceof ImageNotFoundError) return 'An image of this design is missing.';
  if (error instanceof ProjectNotFoundError) return "This design doesn't exist any more.";
  if (error instanceof CorruptProjectError) return "This design can't be opened.";
  if (error instanceof InvalidDocumentError || error instanceof UnsupportedDocumentVersionError) {
    return "This design can't be opened.";
  }
  if (error instanceof InvalidMediaProfileError) return 'Check the roll details and try again.';
  if (error instanceof BuiltInMediaProfileError) return "Built-in rolls can't be deleted.";
  console.error(error);
  return GENERIC;
}

/** True when the user closed a file or share dialog instead of choosing something. */
export function isUserCancel(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}
