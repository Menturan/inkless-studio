// Ported from mrinalghosh/thermo, packages/mxw01/src/commands.ts (MIT License).
// Copyright (c) 2026 Mrinal Ghosh. Modifications for Inkless Studio.
// The MIT license text is reproduced in src/printer/mxw01/LICENSE-thermo.

import type { PrintMode } from '../../raster/types';
import { Command, LABEL_MODE_BYTE, PRINT_MODE_BYTE } from './constants';
import { encodePacket } from './packet';

const u16 = (n: number): number[] => [n & 0xff, (n >> 8) & 0xff];

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

export const commands = {
  getStatus: () => encodePacket(Command.GetStatus, [0x00]),
  getVersion: () => encodePacket(Command.GetVersion, [0x00]),
  getPrintType: () => encodePacket(Command.GetPrintType, [0x00]),
  getBattery: () => encodePacket(Command.BatteryLevel, [0x00]),
  setIntensity: (value: number) => encodePacket(Command.SetIntensity, [clampByte(value)]),
  /**
   * Payload: line count (LE16), fixed 0x30, mode byte. `labelMode` selects the printer's
   * label mode (0x01) instead of the plain 1bpp mode; experimental, only meaningful for 1bpp.
   */
  printRequest: (lines: number, mode: PrintMode, labelMode = false) =>
    encodePacket(Command.Print, [
      ...u16(lines),
      0x30,
      labelMode && mode === '1bpp' ? LABEL_MODE_BYTE : PRINT_MODE_BYTE[mode],
    ]),
  /** Sent after the last raster chunk. */
  flush: () => encodePacket(Command.PrintDataFlush, [0x00]),
  cancel: () => encodePacket(Command.CancelPrint, [0x00]),
  feed: (lines: number) => encodePacket(Command.FeedPaper, u16(lines)),
  retract: (lines: number) => encodePacket(Command.RetractPaper, u16(lines)),
};
