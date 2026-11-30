import { describe, expect, it } from 'vitest';
import { PrinterError, type PrinterFailure } from '../../printer';
import { friendlyPrinterError, toPrinterFailure } from './friendlyPrinterError';

const EXPECTED: Record<PrinterFailure, string> = {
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

function isFailure(key: string): key is PrinterFailure {
  return key in EXPECTED;
}

describe('friendlyPrinterError', () => {
  const ALL = Object.keys(EXPECTED).filter(isFailure);

  it('covers every failure the printer layer knows', () => {
    expect(ALL).toHaveLength(Object.keys(EXPECTED).length);
  });

  it.each(ALL)('maps %s to short English copy', (failure) => {
    expect(friendlyPrinterError(failure)).toBe(EXPECTED[failure]);
  });

  it('never shows a technical message', () => {
    for (const failure of ALL) {
      expect(friendlyPrinterError(failure)).not.toMatch(/error|exception/i);
    }
  });

  it('reads the reason of a PrinterError and calls anything else unknown', () => {
    expect(toPrinterFailure(new PrinterError('x', 'no-paper'))).toBe('no-paper');
    expect(toPrinterFailure(new Error('boom'))).toBe('unknown');
    expect(toPrinterFailure('nope')).toBe('unknown');
  });
});
