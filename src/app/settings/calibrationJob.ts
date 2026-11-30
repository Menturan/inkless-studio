import { layoutCopies, mmToDots } from '../../media/geometry';
import { renderCalibrationRaster } from '../../media/calibration';
import type { MediaProfile } from '../../media/types';
import type { PrintGeometry, PrintJob } from '../print/buildPrintJob';

export const CALIBRATION_COPIES = 3;

/** The test pattern for a roll as a print job: three outlines, a ruler and the start offset. */
export function buildCalibrationJob(profile: MediaProfile, geometry: PrintGeometry): PrintJob {
  const { dotsPerMm, printableWidthDots } = geometry;
  const raster = renderCalibrationRaster(
    profile,
    CALIBRATION_COPIES,
    dotsPerMm,
    printableWidthDots,
  );
  const layout = layoutCopies(
    mmToDots(profile.heightMm, dotsPerMm),
    profile,
    profile.calibration,
    CALIBRATION_COPIES,
    dotsPerMm,
  );
  return {
    raster,
    retractDots: layout.retractDots,
    pitchMm:
      (mmToDots(profile.heightMm, dotsPerMm) +
        (profile.gapMm + profile.calibration.pitchAdjustMm) * dotsPerMm) /
      dotsPerMm,
    outlines: [],
  };
}
