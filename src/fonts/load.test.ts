import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const loaded: string[] = [];
vi.mock('./loaders', () => {
  const face = (key: string) => () => {
    loaded.push(key);
    return Promise.resolve();
  };
  return {
    FONT_LOADERS: {
      'caveat:400:normal': face('caveat:400:normal'),
      'caveat:700:normal': face('caveat:700:normal'),
      'inter:400:normal': face('inter:400:normal'),
      'inter:700:normal': face('inter:700:normal'),
      'ibm-plex-mono:400:normal': face('ibm-plex-mono:400:normal'),
      'ibm-plex-mono:400:italic': face('ibm-plex-mono:400:italic'),
      'pacifico:400:normal': face('pacifico:400:normal'),
      'noto-emoji:400:normal': face('noto-emoji:400:normal'),
    },
  };
});

let ensureFontsLoaded: typeof import('./load').ensureFontsLoaded;

beforeEach(async () => {
  loaded.length = 0;
  vi.resetModules();
  ({ ensureFontsLoaded } = await import('./load'));
});

afterEach(() => {
  Reflect.deleteProperty(document, 'fonts');
});

describe('ensureFontsLoaded', () => {
  it('resolves immediately where document.fonts is missing', async () => {
    await expect(ensureFontsLoaded(['Caveat'])).resolves.toBeUndefined();
    expect(loaded).toEqual([]);
  });

  it('loads every family in every style once, falling back for unknown families', async () => {
    const load = vi.fn<(font: string, text?: string) => Promise<FontFace[]>>(() =>
      Promise.resolve([]),
    );
    Object.defineProperty(document, 'fonts', { value: { load }, configurable: true });
    await ensureFontsLoaded(['Caveat', 'Caveat', 'Nope'], ['normal', 'bold italic']);
    expect(load.mock.calls.map(([font]) => font)).toEqual([
      'normal 400 16px "Caveat"',
      'italic 700 16px "Caveat"',
      'normal 400 16px "Inter Variable"',
      'italic 700 16px "Inter Variable"',
      'normal 400 16px "Noto Emoji"',
    ]);
  });

  it('imports only the requested faces and the emoji font', async () => {
    Object.defineProperty(document, 'fonts', {
      value: { load: () => Promise.resolve([]) },
      configurable: true,
    });
    await ensureFontsLoaded(['IBM Plex Mono'], ['italic', 'bold']);
    expect([...loaded].sort()).toEqual([
      'ibm-plex-mono:400:italic',
      'ibm-plex-mono:400:normal',
      'noto-emoji:400:normal',
    ]);
    expect(loaded).not.toContain('pacifico:400:normal');
  });

  it('imports a face once for concurrent calls', async () => {
    Object.defineProperty(document, 'fonts', {
      value: { load: () => Promise.resolve([]) },
      configurable: true,
    });
    await Promise.all([ensureFontsLoaded(['Pacifico']), ensureFontsLoaded(['Pacifico'])]);
    expect(loaded.filter((key) => key === 'pacifico:400:normal')).toHaveLength(1);
  });

  it('passes the text to the emoji font so its glyphs are fetched', async () => {
    const load = vi.fn<(font: string, text?: string) => Promise<FontFace[]>>(() =>
      Promise.resolve([]),
    );
    Object.defineProperty(document, 'fonts', { value: { load }, configurable: true });
    await ensureFontsLoaded(['Caveat'], ['normal'], 'hi 😀');
    expect(load).toHaveBeenLastCalledWith('normal 400 16px "Noto Emoji"', 'hi 😀');
  });

  it('waits for the browser to finish loading', async () => {
    let finish: () => void = () => undefined;
    const gate = new Promise<FontFace[]>((resolve) => {
      finish = () => {
        resolve([]);
      };
    });
    const load = vi.fn(() => gate);
    Object.defineProperty(document, 'fonts', { value: { load }, configurable: true });
    let done = false;
    const pending = ensureFontsLoaded(['Pacifico']).then(() => {
      done = true;
    });
    await vi.waitFor(() => {
      expect(load).toHaveBeenCalled();
    });
    expect(done).toBe(false);
    finish();
    await pending;
    expect(done).toBe(true);
  });
});
