import { PrinterError, type PrinterFailure } from '../../printer';

const COPY: Record<PrinterFailure, string> = {
  'no-paper': 'The printer is out of paper.',
  overheated: 'The printer is too hot — let it cool for a minute.',
  'low-battery': "The printer's battery is too low. Charge it and try again.",
  unknown: 'The printer reported a problem. Switch it off and on, then try again.',
  busy: 'The printer is busy. Wait a moment and try again.',
  rejected: "The printer didn't accept the job. Try again.",
  timeout: "The printer stopped answering. Check that it's switched on and close by.",
  disconnected: 'The printer disconnected. Connect it again to continue.',
  aborted: 'Printing cancelled.',
  unsupported: "This printer isn't supported yet.",
};

/** Short English copy for every way the printer layer can fail. */
export function friendlyPrinterError(failure: PrinterFailure): string {
  return COPY[failure];
}

/** The failure behind any thrown value; anything that is not a `PrinterError` is "unknown". */
export function toPrinterFailure(error: unknown): PrinterFailure {
  return error instanceof PrinterError ? error.reason : 'unknown';
}
