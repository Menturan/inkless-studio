import { describe, expect, it } from 'vitest';
import { isVerifiedMXW01 } from './connection';

describe('isVerifiedMXW01', () => {
  it('trusts only the MXW01 itself', () => {
    expect(isVerifiedMXW01('MXW01')).toBe(true);
    expect(isVerifiedMXW01('MXW01-1234')).toBe(true);
  });

  it('treats relatives and look-alikes as experimental', () => {
    for (const name of ['MXW010', 'MXW009', 'mxw01', 'X1', 'MX10', undefined]) {
      expect(isVerifiedMXW01(name)).toBe(false);
    }
  });
});
