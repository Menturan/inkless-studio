/**
 * The classic cat printer protocol ("51 78"): GB01–GB03, GT01, MX05–MX13, YT01 and relatives.
 * Written from protocol facts documented by NaitLee/Cat-Printer (CC0), rbaron/catprinter (MIT),
 * Dejniel/TiMini-Print (Apache-2.0) and opsecfreak/mini-thermal-printer-ble (Apache-2.0);
 * see docs/design/classic-printers.md. No code was copied.
 */

/** Every frame starts with this preamble. */
export const PREAMBLE = [0x51, 0x78] as const;

/** Print head width in dots (48 mm at 203 dpi) and bytes per packed 1bpp row. */
export const PRINT_WIDTH = 384;
export const BYTES_PER_LINE = PRINT_WIDTH / 8;

export const Command = {
  Retract: 0xa0,
  Feed: 0xa1,
  DrawRow: 0xa2,
  GetStatus: 0xa3,
  SetQuality: 0xa4,
  Lattice: 0xa6,
  GetDeviceInfo: 0xa8,
  ApplySettings: 0xa9,
  FlowControl: 0xae,
  SetEnergy: 0xaf,
  SetSpeed: 0xbd,
  SetMode: 0xbe,
} as const;

/** "Lattice" control frames that wrap the raster rows, as the vendor app sends them. */
export const LATTICE_START = [0xaa, 0x55, 0x17, 0x38, 0x44, 0x5f, 0x5f, 0x5f, 0x44, 0x38, 0x2c];
export const LATTICE_END = [0xaa, 0x55, 0x17, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x17];

/** A4 payload used by the vendor app ("200 dpi"). */
export const QUALITY_DEFAULT = 0x32;
/** BE payload: image mode. */
export const MODE_IMAGE = 0x00;
/** Speed for paper moves after the rows (higher = slower; below 4 the paper stops). */
export const SPEED_FEED = 25;
export const SPEED_MIN = 4;

/** Flow control payload bytes on the AE notification. */
export const FLOW_PAUSE = 0x10;
export const FLOW_READY = 0x00;

/** Byte some GB03 firmwares expect in front of the first status frame of a job. */
export const NEW_START_PREFIX = 0x12;
