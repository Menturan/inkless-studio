import { describe, expect, it } from 'vitest';
import { appAddress, displayAddress } from './appAddress';

describe('appAddress', () => {
  it('joins the base path onto the origin', () => {
    expect(appAddress('/inkless-studio/', 'https://menturan.github.io')).toBe(
      'https://menturan.github.io/inkless-studio/',
    );
  });
});

describe('displayAddress', () => {
  it('drops the scheme and the trailing slash', () => {
    expect(displayAddress('https://menturan.github.io/inkless-studio/')).toBe(
      'menturan.github.io/inkless-studio',
    );
    expect(displayAddress('http://localhost:5173/')).toBe('localhost:5173');
  });
});
