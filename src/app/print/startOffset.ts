import type { Calibration } from '../../media/types';
import type { PrinterConnection } from '../../printer';

/** A negative start offset pulls paper back first; a printer that can't retract starts at 0. */
export function printableCalibration(
  calibration: Calibration,
  connection: PrinterConnection | null,
): Calibration {
  if (connection === null || connection.capabilities.canRetract) return calibration;
  if (calibration.startOffsetMm >= 0) return calibration;
  return { ...calibration, startOffsetMm: 0 };
}

/** The print-sheet warning when the roll's negative start offset can't be honoured, else null. */
export function startOffsetWarning(
  calibration: Calibration,
  connection: PrinterConnection | null,
): string | null {
  if (printableCalibration(calibration, connection) === calibration) return null;
  const offset = calibration.startOffsetMm.toFixed(1).replace('-', '−');
  const name = connection?.name ?? 'This printer';
  return `This roll's start offset is ${offset} mm, but ${name} can't pull paper back. It prints from 0 mm.`;
}
