import {
  Command,
  LATTICE_END,
  LATTICE_START,
  MODE_IMAGE,
  NEW_START_PREFIX,
  QUALITY_DEFAULT,
  SPEED_MIN,
} from './constants';
import { encodePacket } from './packet';

const u16 = (n: number): number[] => [n & 0xff, (n >> 8) & 0xff];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

export const commands = {
  getStatus: () => encodePacket(Command.GetStatus, [0x00]),
  /** The status frame that opens a job; some models want a 0x12 byte in front. */
  startJob: (newStartPacket: boolean) => {
    const status = encodePacket(Command.GetStatus, [0x00]);
    if (!newStartPacket) return status;
    const prefixed = new Uint8Array(status.length + 1);
    prefixed[0] = NEW_START_PREFIX;
    prefixed.set(status, 1);
    return prefixed;
  },
  setQuality: () => encodePacket(Command.SetQuality, [QUALITY_DEFAULT]),
  latticeStart: () => encodePacket(Command.Lattice, LATTICE_START),
  latticeEnd: () => encodePacket(Command.Lattice, LATTICE_END),
  /** Heating energy, little-endian 16-bit; higher is darker. */
  setEnergy: (energy: number) => encodePacket(Command.SetEnergy, u16(clamp(energy, 0, 0xffff))),
  setImageMode: () => encodePacket(Command.SetMode, [MODE_IMAGE]),
  /** Higher is slower; never below 4, where the paper stops moving. */
  setSpeed: (speed: number) => encodePacket(Command.SetSpeed, [clamp(speed, SPEED_MIN, 0xff)]),
  applySettings: () => encodePacket(Command.ApplySettings, [0x00]),
  /** One packed 1bpp row (48 bytes, leftmost dot in bit 0, 1 = black). */
  drawRow: (row: Uint8Array) => encodePacket(Command.DrawRow, row),
  feed: (lines: number) => encodePacket(Command.Feed, u16(clamp(lines, 0, 0xffff))),
};
