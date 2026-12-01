import { describe, expect, it } from 'vitest';
import { emojiCandidates } from './emojiText';

describe('emojiCandidates', () => {
  it('keeps characters beyond Latin, each once', () => {
    expect(emojiCandidates(['Hemmagjord sylt 🍓', 'Kök 🍳🍓', '❤️'])).toBe('🍓🍳❤️');
  });

  it('is empty for Latin text, including Swedish letters', () => {
    expect(emojiCandidates(['Åsa äter ölkorv', 'café'])).toBe('');
  });
});
