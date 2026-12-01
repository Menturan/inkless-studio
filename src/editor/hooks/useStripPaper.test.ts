import { describe, expect, it } from 'vitest';
import { BUILT_IN_MEDIA_PROFILES } from '../../media/presets';
import type { MediaProfile } from '../../media/types';
import { continuousRolls, pickStripPaper } from './useStripPaper';

const builtIn = BUILT_IN_MEDIA_PROFILES.find((profile) => profile.id === 'continuous-58');
if (builtIn === undefined) throw new Error('built-in roll missing');
const custom: MediaProfile = {
  ...builtIn,
  id: 'custom-1',
  name: 'Roll 56',
  widthMm: 56,
  builtIn: false,
};
const profiles = [...BUILT_IN_MEDIA_PROFILES, custom];

describe('pickStripPaper', () => {
  it('uses the built-in roll by default', () => {
    expect(pickStripPaper(profiles, null)?.id).toBe('continuous-58');
  });
  it('uses a chosen continuous roll', () => {
    expect(pickStripPaper(profiles, 'custom-1')?.widthMm).toBe(56);
  });
  it('falls back for an unknown id and for a die-cut roll', () => {
    expect(pickStripPaper(profiles, 'gone')?.id).toBe('continuous-58');
    expect(pickStripPaper(profiles, 'sticker-57x25')?.id).toBe('continuous-58');
  });
  it('lists only continuous rolls', () => {
    expect(continuousRolls(profiles).map((roll) => roll.id)).toEqual(['continuous-58', 'custom-1']);
  });
});
