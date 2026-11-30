import type { DitherAlgorithm } from '../../raster/types';

export const DITHER_LABELS: Record<DitherAlgorithm, string> = {
  threshold: 'Threshold',
  'floyd-steinberg': 'Floyd–Steinberg',
  atkinson: 'Atkinson',
  stucki: 'Stucki',
  jarvis: 'Jarvis',
  sierra: 'Sierra',
  bayer4: 'Bayer 4×4',
  bayer8: 'Bayer 8×8',
  halftone: 'Halftone',
};

/** Algorithms whose result depends on the threshold slider. */
export function usesThreshold(algorithm: DitherAlgorithm): boolean {
  return algorithm === 'threshold' || algorithm === 'halftone';
}
