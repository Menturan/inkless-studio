// Ported from mrinalghosh/thermo, packages/mxw01/src/status.ts (MIT License).
// Copyright (c) 2026 Mrinal Ghosh. Modifications for Inkless Studio.
// The MIT license text is reproduced in src/printer/mxw01/LICENSE-thermo.

import type { PrinterFault } from '../types';

export type MXW01State = 'standby' | 'printing' | 'feeding' | 'retracting' | 'unknown';

export interface MXW01Status {
  state: MXW01State;
  /** Raw state byte, useful when `state` is "unknown". */
  stateCode: number;
  /** Approximate; the scale is not documented. */
  batteryLevel: number;
  temperatureC: number;
  ok: boolean;
  error: PrinterFault | null;
  errorCode: number;
}

const STATES: Record<number, MXW01State> = {
  0x00: 'standby',
  0x01: 'printing',
  0x02: 'feeding',
  0x03: 'retracting',
};

const ERRORS: Record<number, PrinterFault> = {
  0x01: 'no-paper',
  0x09: 'no-paper',
  0x04: 'overheated',
  0x08: 'low-battery',
};

/**
 * Parse the payload of an A1 status notification.
 * Offsets: [0] state, [3] battery, [4] temperature, [6] error flag, [7] error code.
 */
export function parseStatus(payload: Uint8Array): MXW01Status | null {
  const [stateCode, , , batteryLevel, temperatureC, , errorFlag, errorCode = 0] = payload;
  if (
    stateCode === undefined ||
    batteryLevel === undefined ||
    temperatureC === undefined ||
    errorFlag === undefined
  ) {
    return null;
  }
  const ok = errorFlag === 0;
  return {
    state: STATES[stateCode] ?? 'unknown',
    stateCode,
    batteryLevel,
    temperatureC,
    ok,
    error: ok ? null : (ERRORS[errorCode] ?? 'unknown'),
    errorCode,
  };
}

export type HeadType = 'high-voltage' | 'low-voltage' | 'unknown';

/** The last character of the firmware string encodes the print head type. */
export function headTypeFromFirmware(firmware: string): HeadType {
  const marker = firmware.trim().slice(-1);
  if (marker === '2') return 'high-voltage';
  if (marker === '1') return 'low-voltage';
  return 'unknown';
}
