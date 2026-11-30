import type { QrStyle } from '../../document/schema';

type ErrorCorrection = QrStyle['errorCorrection'];

/**
 * Byte-mode capacity in bytes for versions 1 to 40 (index 0 = version 1), per error
 * correction level. From the QR code standard (ISO/IEC 18004).
 */
const BYTE_CAPACITY: Record<ErrorCorrection, readonly number[]> = {
  // prettier-ignore
  L: [17, 32, 53, 78, 106, 134, 154, 192, 230, 271, 321, 367, 425, 458, 520, 586, 644, 718, 792, 858, 929, 1003, 1091, 1171, 1273, 1367, 1465, 1528, 1628, 1732, 1840, 1952, 2068, 2188, 2303, 2431, 2563, 2699, 2809, 2953],
  // prettier-ignore
  M: [14, 26, 42, 62, 84, 106, 122, 152, 180, 213, 251, 287, 331, 362, 412, 450, 504, 560, 624, 666, 711, 779, 857, 911, 997, 1059, 1125, 1190, 1264, 1370, 1452, 1538, 1628, 1722, 1809, 1911, 1989, 2099, 2213, 2331],
  // prettier-ignore
  Q: [11, 20, 32, 46, 60, 74, 86, 108, 130, 151, 177, 203, 241, 258, 292, 322, 364, 394, 442, 482, 509, 565, 611, 661, 715, 751, 805, 868, 908, 982, 1030, 1112, 1168, 1228, 1283, 1351, 1423, 1499, 1579, 1663],
  // prettier-ignore
  H: [7, 14, 24, 34, 44, 58, 64, 84, 98, 119, 137, 155, 177, 194, 220, 250, 280, 310, 338, 382, 403, 439, 461, 511, 535, 593, 625, 658, 698, 742, 790, 842, 898, 958, 983, 1051, 1093, 1139, 1219, 1273],
};

export type ScanVerdict = 'good' | 'risky' | 'too-small';

/** Smallest QR version (1 to 40) that holds the payload in byte mode. */
export function qrVersionFor(payload: string, errorCorrection: ErrorCorrection): number {
  const bytes = new TextEncoder().encode(payload).length;
  const index = BYTE_CAPACITY[errorCorrection].findIndex((capacity) => capacity >= bytes);
  if (index < 0) throw new RangeError('The content is too long for a QR code.');
  return index + 1;
}

/** Modules per side of the QR symbol (without quiet zone). */
export function estimateModuleCount(payload: string, errorCorrection: ErrorCorrection): number {
  return 17 + 4 * qrVersionFor(payload, errorCorrection);
}

/** Printer dots per module when the whole code, quiet zone (in modules) included, is `sizeDots`. */
export function dotsPerModule(
  sizeDots: number,
  moduleCount: number,
  marginModules: number,
): number {
  return sizeDots / (moduleCount + 2 * marginModules);
}

/** Quiet zone in dots for a code of `sizeDots`, so it is `marginModules` modules wide. */
export function marginDots(sizeDots: number, moduleCount: number, marginModules: number): number {
  return Math.round(dotsPerModule(sizeDots, moduleCount, marginModules) * marginModules);
}

export function scanVerdict(dotsPerModuleValue: number): ScanVerdict {
  if (dotsPerModuleValue >= 3) return 'good';
  if (dotsPerModuleValue >= 2) return 'risky';
  return 'too-small';
}
