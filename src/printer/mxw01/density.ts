// Ported from mrinalghosh/thermo, packages/mxw01/src/density.ts (MIT License).
// Copyright (c) 2026 Mrinal Ghosh. Modifications for Inkless Studio.
// The MIT license text is reproduced in src/printer/mxw01/LICENSE-thermo.

// Darkness levels and heat protection. The lookup tables mirror the vendor app's
// behaviour as captured by TiMini-Print (Apache-2.0); see LICENSE-thermo.

import type { PrintMode } from '../../raster/types';
import { INTENSITY_BY_LEVEL } from './constants';
import type { HeadType } from './status';

export type DarknessLevel = 1 | 2 | 3 | 4 | 5;

export function intensityForLevel(level: DarknessLevel, mode: PrintMode): number {
  const intensity = INTENSITY_BY_LEVEL[mode][level - 1];
  if (intensity === undefined) throw new RangeError(`Unknown darkness level ${String(level)}`);
  return intensity;
}

/** Fraction of black dots in a 1bpp raster, used to back off intensity on dense jobs. */
export function coverageRatio(data: Uint8Array): number {
  if (data.length === 0) return 0;
  let black = 0;
  for (const byte of data) {
    let b = byte;
    while (b) {
      black += b & 1;
      b >>= 1;
    }
  }
  return black / (data.length * 8);
}

export interface HeatContext {
  mode: PrintMode;
  temperatureC: number;
  headType: HeadType;
  coverage: number;
}

/** Never raises intensity; lowers it when the head is hot. */
export function limitIntensityForHeat(intensity: number, ctx: HeatContext): number {
  const target = ctx.mode === '4bpp' ? grayTarget(intensity, ctx) : dotTarget(intensity, ctx);
  return Math.max(0, Math.min(intensity, target));
}

/** Settle time before the print request; dense jobs on high-voltage heads need longer. */
export function startDelayMs(ctx: HeatContext, intensityChanged: boolean): number {
  if (ctx.headType === 'high-voltage' && ctx.coverage > 0.4) return 200;
  return intensityChanged ? 60 : 0;
}

type Thresholds = readonly (readonly [number, number])[];

const GRAY_THRESHOLDS_HIGH_VOLTAGE: Thresholds = [
  [70, 56],
  [65, 65],
  [60, 75],
  [55, 80],
  [50, 85],
];
const GRAY_THRESHOLDS_LOW_VOLTAGE: Thresholds = [
  [70, 56],
  [65, 60],
  [60, 65],
  [55, 75],
  [50, 80],
];

function grayTarget(intensity: number, { temperatureC, headType }: HeatContext): number {
  const thresholds =
    headType === 'high-voltage' ? GRAY_THRESHOLDS_HIGH_VOLTAGE : GRAY_THRESHOLDS_LOW_VOLTAGE;
  for (const [threshold, value] of thresholds) {
    if (temperatureC >= threshold) return Math.min(intensity, value);
  }
  return intensity;
}

function dotTarget(intensity: number, { temperatureC, headType, coverage }: HeatContext): number {
  if (temperatureC <= 60) return intensity;
  const band = coverage <= 0.4 ? 0 : coverage < 0.5 ? 1 : coverage < 0.7 ? 2 : 3;
  let values: readonly number[];
  if (headType === 'high-voltage') {
    values =
      temperatureC < 65 ? [48, 15, 15, 10] : temperatureC < 70 ? [36, 9, 5, 5] : [22, 5, 3, 3];
  } else {
    values =
      temperatureC <= 65
        ? [60, 50, 50, 30]
        : temperatureC <= 70
          ? [50, 40, 40, 20]
          : [40, 30, 30, 10];
  }
  return Math.min(intensity, values[band] ?? intensity);
}
