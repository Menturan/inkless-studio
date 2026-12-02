import { describe, expect, it } from 'vitest';
import { NEUTRAL_CALIBRATION } from '../../media/types';
import { fakeClassicConnection, fakeConnection } from '../testUtils';
import { printableCalibration, startOffsetWarning } from './startOffset';

const PULL_BACK = { ...NEUTRAL_CALIBRATION, startOffsetMm: -1.5 };

describe('printableCalibration', () => {
  it('keeps a negative offset for a printer that can retract', () => {
    expect(printableCalibration(PULL_BACK, fakeConnection())).toBe(PULL_BACK);
    expect(startOffsetWarning(PULL_BACK, fakeConnection())).toBeNull();
  });

  it('starts at 0 mm on a printer that cannot retract, and says so', () => {
    const connection = fakeClassicConnection();
    expect(printableCalibration(PULL_BACK, connection)).toEqual({
      ...PULL_BACK,
      startOffsetMm: 0,
    });
    expect(startOffsetWarning(PULL_BACK, connection)).toBe(
      "This roll's start offset is −1.5 mm, but GB02 can't pull paper back. It prints from 0 mm.",
    );
  });

  it('leaves a positive offset alone', () => {
    const blank = { ...NEUTRAL_CALIBRATION, startOffsetMm: 2 };
    expect(printableCalibration(blank, fakeClassicConnection())).toBe(blank);
    expect(startOffsetWarning(blank, fakeClassicConnection())).toBeNull();
  });

  it('changes nothing while no printer is connected', () => {
    expect(printableCalibration(PULL_BACK, null)).toBe(PULL_BACK);
  });
});
