import { describe, expect, it } from 'vitest';
import type { Raster } from '../raster/types';
import { renderCalibrationRaster } from './calibration';
import { BUILT_IN_MEDIA_PROFILES } from './presets';
import { NEUTRAL_CALIBRATION, type MediaProfile } from './types';

function profileById(id: string, change: Partial<MediaProfile> = {}): MediaProfile {
  const profile = BUILT_IN_MEDIA_PROFILES.find((candidate) => candidate.id === id);
  if (!profile) throw new Error(`Unknown profile ${id}`);
  return { ...profile, ...change };
}

function isBlack(raster: Raster, x: number, y: number): boolean {
  const byte = raster.data[y * (raster.width / 8) + (x >> 3)] ?? 0;
  return ((byte >> (x & 7)) & 1) === 1;
}

describe('renderCalibrationRaster', () => {
  it('is a 1bpp raster of the full job height', () => {
    const raster = renderCalibrationRaster(profileById('continuous-58'));
    // 3 copies of (30 mm + 4 mm gap) = 3 * 272 dots.
    expect(raster.mode).toBe('1bpp');
    expect(raster.width).toBe(384);
    expect(raster.height).toBe(816);
    expect(raster.data.length).toBe(48 * 816);
  });

  it('draws the outline of each copy and a centre cross, nothing in the gap', () => {
    const raster = renderCalibrationRaster(profileById('continuous-58'));
    for (const top of [0, 272, 544]) {
      expect(isBlack(raster, 200, top)).toBe(true); // top edge
      expect(isBlack(raster, 200, top + 1)).toBe(true);
      expect(isBlack(raster, 200, top + 239)).toBe(true); // bottom edge
      expect(isBlack(raster, 192, top + 120)).toBe(true); // centre
      expect(isBlack(raster, 192, top + 112)).toBe(true); // cross, vertical arm
      expect(isBlack(raster, 200, top + 112)).toBe(false); // away from the cross
      expect(isBlack(raster, 200, top + 100)).toBe(false); // inside, empty
    }
    expect(isBlack(raster, 200, 250)).toBe(false); // gap between copies
    // The label is wider than the band, so no side edges show.
    expect(isBlack(raster, 383, 100)).toBe(false);
  });

  it('draws side edges when the label is narrower than the band', () => {
    const raster = renderCalibrationRaster(profileById('sticker-40x30', { shape: 'rect' }), 1);
    // 320 wide label in a 384 band: left edge at x = 32, right edge at x = 351.
    expect(isBlack(raster, 32, 100)).toBe(true);
    expect(isBlack(raster, 33, 100)).toBe(true);
    expect(isBlack(raster, 351, 100)).toBe(true);
    expect(isBlack(raster, 31, 100)).toBe(false);
    expect(isBlack(raster, 352, 100)).toBe(false);
  });

  it('moves the outline with the side offset', () => {
    const calibration = { ...NEUTRAL_CALIBRATION, sideOffsetMm: 1 };
    const raster = renderCalibrationRaster(
      profileById('sticker-40x30', { shape: 'rect', calibration }),
      1,
    );
    // Band moves 8 dots right on the label, so the label edge moves 8 dots left in the band.
    expect(isBlack(raster, 24, 100)).toBe(true);
    expect(isBlack(raster, 32, 100)).toBe(false);
  });

  it('rounds the corners of rounded labels', () => {
    const raster = renderCalibrationRaster(profileById('sticker-40x30'), 1);
    // Radius 2 mm = 16 dots: the very corner (32, 0) is cut away, the straight edge is not.
    expect(isBlack(raster, 32, 0)).toBe(false);
    expect(isBlack(raster, 32 + 16, 0)).toBe(true);
    expect(isBlack(raster, 32, 16)).toBe(true);
  });

  it('draws circles touching the label box at the middle of each side', () => {
    const raster = renderCalibrationRaster(profileById('sticker-round-30'), 1);
    // 240 dots wide, centred: spans x = 72 … 311.
    expect(isBlack(raster, 72, 120)).toBe(true);
    expect(isBlack(raster, 311, 120)).toBe(true);
    expect(isBlack(raster, 192, 0)).toBe(true);
    expect(isBlack(raster, 192, 239)).toBe(true);
    expect(isBlack(raster, 72, 0)).toBe(false); // box corner is outside the circle
    expect(isBlack(raster, 192, 100)).toBe(false);
  });

  it('draws mm ticks on the left edge, longer every 5 mm', () => {
    const raster = renderCalibrationRaster(profileById('sticker-round-30'), 1);
    expect(isBlack(raster, 20, 0)).toBe(true); // 0 mm: long tick
    expect(isBlack(raster, 20, 40)).toBe(true); // 5 mm: long tick
    expect(isBlack(raster, 20, 8)).toBe(false); // 1 mm: short tick does not reach x = 20
    expect(isBlack(raster, 8, 8)).toBe(true);
    expect(isBlack(raster, 8, 12)).toBe(false); // between ticks
  });

  it('places later copies at the calibrated pitch and start offset', () => {
    const calibration = { ...NEUTRAL_CALIBRATION, startOffsetMm: 1, pitchAdjustMm: 0.5 };
    const raster = renderCalibrationRaster(
      profileById('sticker-57x30', { calibration, shape: 'rect' }),
      2,
    );
    // Pitch = 240 + 3 mm * 8 + 0.5 mm * 8 = 268; first copy after 8 blank rows.
    expect(isBlack(raster, 200, 7)).toBe(false);
    expect(isBlack(raster, 200, 8)).toBe(true);
    expect(isBlack(raster, 200, 8 + 268)).toBe(true);
    expect(isBlack(raster, 200, 8 + 267)).toBe(false);
    expect(raster.height).toBe(8 + 2 * 268);
  });

  it('rejects a width that is not a whole number of bytes', () => {
    expect(() => renderCalibrationRaster(profileById('continuous-58'), 1, 8, 100)).toThrow(
      RangeError,
    );
  });
});
