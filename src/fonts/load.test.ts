import { afterEach, describe, expect, it, vi } from 'vitest';
import { ensureFontsLoaded } from './load';

afterEach(() => {
  Reflect.deleteProperty(document, 'fonts');
});

describe('ensureFontsLoaded', () => {
  it('resolves immediately where document.fonts is missing', async () => {
    await expect(ensureFontsLoaded(['Caveat'])).resolves.toBeUndefined();
  });

  it('loads every family in every style once, falling back for unknown families', async () => {
    const load = vi.fn<(font: string) => Promise<FontFace[]>>(() => Promise.resolve([]));
    Object.defineProperty(document, 'fonts', { value: { load }, configurable: true });
    await ensureFontsLoaded(['Caveat', 'Caveat', 'Nope'], ['normal', 'bold italic']);
    expect(load.mock.calls.map(([font]) => font)).toEqual([
      'normal 400 16px "Caveat"',
      'italic 700 16px "Caveat"',
      'normal 400 16px "Inter Variable"',
      'italic 700 16px "Inter Variable"',
    ]);
  });

  it('waits for the browser to finish loading', async () => {
    let finish: () => void = () => undefined;
    const load = vi.fn(
      () =>
        new Promise<FontFace[]>((resolve) => {
          finish = () => {
            resolve([]);
          };
        }),
    );
    Object.defineProperty(document, 'fonts', { value: { load }, configurable: true });
    let done = false;
    const pending = ensureFontsLoaded(['Pacifico']).then(() => {
      done = true;
    });
    await Promise.resolve();
    expect(done).toBe(false);
    finish();
    await pending;
    expect(done).toBe(true);
  });
});
