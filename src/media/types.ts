/**
 * Contract for paper ("media"): continuous rolls and pre-cut sticker rolls.
 *
 * Geometry, all in millimetres (converted with the printer's dots per mm, 8 on MXW01):
 *
 *   ┌──────────── paper width (57/58 mm roll) ────────────┐
 *   │      ┌──── label widthMm (may exceed printable) ───┐ │
 *   │      │   ┌──── printable band (384 dots = 48 mm) ┐ │ │
 *   │      │   │ centred on the label + sideOffsetMm   │ │ │
 *
 * - `continuous`: plain or adhesive roll. A "label" on it is just a fixed length; `gapMm` is
 *   blank paper left between copies for tearing.
 * - `die-cut`: pre-cut stickers on a liner. `gapMm` is the liner between stickers. The MXW01
 *   has no gap sensor, so the app positions each copy by distance and the user calibrates.
 */
import { z } from '../lib/zod';

export const LABEL_SHAPES = ['rect', 'rounded', 'circle'] as const;
export type LabelShape = (typeof LABEL_SHAPES)[number];

/** Per-roll corrections found with the calibration print, in millimetres. */
export const calibrationSchema = z.object({
  /** Blank paper before the first copy (positive) or paper to retract first (negative). */
  startOffsetMm: z.number().min(-20).max(50),
  /** Added to every copy's pitch (height + gap) to stop drift over many stickers. */
  pitchAdjustMm: z.number().min(-5).max(5),
  /** Moves the printable band sideways on the label (positive = right). */
  sideOffsetMm: z.number().min(-10).max(10),
});
export type Calibration = z.infer<typeof calibrationSchema>;

export const NEUTRAL_CALIBRATION: Calibration = {
  startOffsetMm: 0,
  pitchAdjustMm: 0,
  sideOffsetMm: 0,
};

export const mediaProfileSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(60),
  kind: z.enum(['continuous', 'die-cut']),
  widthMm: z.number().min(5).max(80),
  heightMm: z.number().min(5).max(500),
  gapMm: z.number().min(0).max(30),
  shape: z.enum(LABEL_SHAPES),
  /** Only used when `shape` is "rounded". */
  cornerRadiusMm: z.number().min(0).max(40),
  calibration: calibrationSchema,
  /** Built-in presets can be calibrated but not renamed or deleted. */
  builtIn: z.boolean(),
});
export type MediaProfile = z.infer<typeof mediaProfileSchema>;

/** Where the printable band sits on a label, in dots relative to the label's left edge. */
export interface PrintableBand {
  /** Left edge of the band on the label (may be negative if the label is narrower). */
  leftDots: number;
  widthDots: number;
}

/** A label laid out for printing `copies` times on this media. */
export interface CopyLayout {
  /** Blank rows before the first copy (0 when the start offset is negative). */
  leadingBlankDots: number;
  /** Rows to retract before printing (from a negative start offset), else 0. */
  retractDots: number;
  /** Row where each copy starts, relative to the first copy. */
  copyStartsDots: number[];
  /** Total rows of the composed job including trailing gap. */
  totalDots: number;
}
