import type { PrinterStatus } from '../types';

/** Flag bits in the first byte of an A3 status reply. */
const NO_PAPER = 0x01;
const COVER_OPEN = 0x02;
const OVERHEATED = 0x04;
const LOW_BATTERY = 0x08;
// 0x10 means "paused" in some sources and "charging" in others, so it is ignored.
const BUSY = 0x80;

/** Map an A3 reply payload to the printer-independent status; null if it is empty. */
export function parseStatus(payload: Uint8Array): PrinterStatus | null {
  const flags = payload[0];
  if (flags === undefined) return null;
  let fault: PrinterStatus['fault'] = null;
  if (flags & NO_PAPER) fault = 'no-paper';
  else if (flags & OVERHEATED) fault = 'overheated';
  else if (flags & LOW_BATTERY) fault = 'low-battery';
  else if (flags & COVER_OPEN) fault = 'unknown';
  return {
    activity: flags & BUSY ? 'printing' : 'standby',
    batteryPercent: null,
    temperatureC: null,
    fault,
  };
}
