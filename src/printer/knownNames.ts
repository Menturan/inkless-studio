/**
 * Advertised names that cat printers of either protocol family use, for the browser's device
 * chooser. Facts taken from the vendor app's model data as compiled by Dejniel/TiMini-Print
 * (Apache-2.0) and from NaitLee/Cat-Printer's model list (CC0). The name does not tell the
 * protocol (the same names exist in both families), so the registry asks the device.
 *
 * Web Bluetooth name filters are case-sensitive.
 */

/** Prefixes; "MX" covers MXW01, MXTP, MX05 … MX13 and the classic MXW009/MXW010. */
export const KNOWN_NAME_PREFIXES: readonly string[] = [
  'MX',
  'GB',
  'GT0',
  'YT0',
  'BQ',
  'PD01',
  'SC03',
];

/** Names too short or too generic for a prefix filter, matched exactly. */
export const KNOWN_EXACT_NAMES: readonly string[] = [
  'X1',
  'X2',
  'X5',
  'X6',
  'C17',
  'KERUI',
  'REKA',
  'INSTANTPRINTPLUS',
  'PORTABLEPRINTER',
  'HDMDT-00',
  'AZ-P2108X',
  'KP-IM606',
  'GV-MA211',
  'CYLOBTPRINTER',
  'EWTTOET-Z0499',
  'XOPOPPY',
];
