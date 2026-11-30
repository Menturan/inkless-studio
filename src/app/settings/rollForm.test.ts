import { describe, expect, it } from 'vitest';
import { NEUTRAL_CALIBRATION } from '../../media/types';
import { NEW_ROLL_VALUES, validateRoll, valuesFromProfile, type RollFormValues } from './rollForm';
import { builtInRoll } from '../testUtils';

const IDENTITY = { id: 'custom-1', calibration: NEUTRAL_CALIBRATION, builtIn: false };
const VALID: RollFormValues = { ...NEW_ROLL_VALUES, name: 'My stickers' };

describe('validateRoll', () => {
  it('accepts a complete form and builds a profile', () => {
    const result = validateRoll(VALID, IDENTITY);
    expect(result).toEqual({
      ok: true,
      profile: {
        id: 'custom-1',
        name: 'My stickers',
        kind: 'die-cut',
        widthMm: 57,
        heightMm: 25,
        gapMm: 3,
        shape: 'rounded',
        cornerRadiusMm: 2,
        calibration: NEUTRAL_CALIBRATION,
        builtIn: false,
      },
    });
  });

  it('reads numbers typed as text and trims the name', () => {
    const result = validateRoll(
      { ...VALID, name: '  Roll ', widthMm: '40.5', gapMm: '2' },
      IDENTITY,
    );
    expect(result.ok && result.profile).toMatchObject({ name: 'Roll', widthMm: 40.5, gapMm: 2 });
  });

  it('explains every invalid field in plain words', () => {
    const result = validateRoll(
      { ...VALID, name: ' ', widthMm: 200, heightMm: '', gapMm: 99, cornerRadiusMm: -1 },
      IDENTITY,
    );
    expect(result).toEqual({
      ok: false,
      errors: {
        name: 'Give the roll a name (up to 60 characters).',
        widthMm: 'Width must be between 5 and 80 mm.',
        heightMm: 'Height must be between 5 and 500 mm.',
        gapMm: 'Gap must be between 0 and 30 mm.',
        cornerRadiusMm: 'Corner radius must be between 0 and 40 mm.',
      },
    });
  });

  it('makes continuous paper a plain rectangle and ignores the radius unless rounded', () => {
    const continuous = validateRoll({ ...VALID, kind: 'continuous', shape: 'circle' }, IDENTITY);
    expect(continuous.ok && continuous.profile).toMatchObject({ shape: 'rect', cornerRadiusMm: 0 });
    const circle = validateRoll({ ...VALID, shape: 'circle', cornerRadiusMm: 99 }, IDENTITY);
    expect(circle.ok && circle.profile).toMatchObject({ shape: 'circle', cornerRadiusMm: 0 });
  });

  it('keeps a built-in roll as it is when its values are untouched', () => {
    const roll = builtInRoll('sticker-57x25');
    const result = validateRoll(valuesFromProfile(roll), {
      id: roll.id,
      calibration: roll.calibration,
      builtIn: true,
    });
    expect(result).toEqual({ ok: true, profile: roll });
  });
});
