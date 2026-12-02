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
  unsupported:
    "This printer model isn't supported. Inkless Studio works with MXW01 and similar 58 mm cat printers.",
};

/** Short English copy for every way the printer layer can fail. */
export function friendlyPrinterError(failure: PrinterFailure): string {
  return COPY[failure];
}

const CONNECT_FAILED =
  "Couldn't talk to the printer. Close other printer apps on your phone (only one app can be connected), then try again.";

/**
 * Copy for a failed connection attempt. Most failures there mean the link never came up,
 * typically because another app holds the printer.
 */
export function friendlyConnectError(failure: PrinterFailure): string {
  return failure === 'unsupported' ? COPY.unsupported : CONNECT_FAILED;
}

/** The failure behind any thrown value; anything that is not a `PrinterError` is "unknown". */
export function toPrinterFailure(error: unknown): PrinterFailure {
  return error instanceof PrinterError ? error.reason : 'unknown';
}
