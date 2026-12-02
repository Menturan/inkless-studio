import type { PrinterConnection } from '../../printer';
import type { PrintMode } from '../../raster/types';

/** The mode to print in: the chosen one when the printer offers it, otherwise black and white. */
export function effectiveMode(mode: PrintMode, connection: PrinterConnection | null): PrintMode {
  if (connection === null || connection.capabilities.modes.includes(mode)) return mode;
  return '1bpp';
}
