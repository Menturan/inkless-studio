import { describe, expect, it } from 'vitest';
import { templateLocale } from './locale';

describe('templateLocale', () => {
  it('picks Swedish for sv and sv-SE', () => {
    expect(templateLocale(['sv-SE'])).toBe('sv');
    expect(templateLocale(['sv'])).toBe('sv');
  });

  it('picks English for other languages', () => {
    expect(templateLocale(['en-US'])).toBe('en');
    expect(templateLocale(['fi'])).toBe('en');
    expect(templateLocale(['svk'])).toBe('en');
  });

  it('picks Swedish when it is anywhere in the preference list', () => {
    expect(templateLocale(['fi', 'sv'])).toBe('sv');
  });

  it('picks English for an empty list', () => {
    expect(templateLocale([])).toBe('en');
  });
});
