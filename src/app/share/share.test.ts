import { describe, expect, it, vi } from 'vitest';
import { getProject } from '../../storage';
import { setUpEmptyDatabase } from '../../storage/testFixtures';
import { importSharedImages } from './importShared';
import { isEmptyShare, parseShareIds, SHARE_CACHE, SharedImagesMissingError } from './shareIds';

setUpEmptyDatabase();

describe('isEmptyShare', () => {
  it('recognises the worker\'s "no file" redirect', () => {
    expect(isEmptyShare('?empty=1')).toBe(true);
    expect(isEmptyShare('?ids=a')).toBe(false);
    expect(isEmptyShare('')).toBe(false);
  });
});

describe('parseShareIds', () => {
  it('splits on commas and decodes each key', () => {
    const keys = ['/inkless-studio/__shared__/1-0', '/inkless-studio/__shared__/1-1'];
    const search = `?ids=${keys.map(encodeURIComponent).join(',')}`;
    expect(parseShareIds(search)).toEqual(keys);
  });

  it('returns nothing without ids or with broken encoding', () => {
    expect(parseShareIds('')).toEqual([]);
    expect(parseShareIds('?ids=')).toEqual([]);
    expect(parseShareIds('?other=1')).toEqual([]);
    expect(parseShareIds('?ids=%E0%A4%A')).toEqual([]);
  });
});

function fakeCache(entries: Record<string, Blob>) {
  const cache = {
    match: vi.fn((key: string) => {
      const blob = entries[key];
      return Promise.resolve(blob === undefined ? undefined : new Response(blob));
    }),
    delete: vi.fn<Cache['delete']>(() => Promise.resolve(true)),
  };
  const open = vi.fn((name: string) => {
    expect(name).toBe(SHARE_CACHE);
    return Promise.resolve(cache);
  });
  return { cache, storage: { open } };
}

describe('importSharedImages', () => {
  it('stacks the shared images into one strip and clears the cache entries', async () => {
    const { cache, storage } = fakeCache({
      a: new Blob([new Uint8Array([1, 2])], { type: 'image/png' }),
      b: new Blob([new Uint8Array([3, 4])], { type: 'image/png' }),
    });
    // jsdom cannot decode images: every image reads as 384 × 50.
    vi.stubGlobal('createImageBitmap', () =>
      Promise.resolve({ width: 384, height: 50, close: () => undefined }),
    );
    const strip = await importSharedImages(['a', 'b'], storage);
    expect(strip.format).toEqual({ kind: 'strip', lengthDots: 50 + 16 + 50 });
    expect((await getProject(strip.id)).elements.filter((e) => e.type === 'image')).toHaveLength(2);
    expect(cache.delete.mock.calls.map((call) => call[0])).toEqual(['a', 'b']);
  });

  it('reports missing cache entries, and still clears what is there', async () => {
    const { cache, storage } = fakeCache({ a: new Blob([new Uint8Array([1])]) });
    await expect(importSharedImages(['a', 'gone'], storage)).rejects.toBeInstanceOf(
      SharedImagesMissingError,
    );
    expect(cache.delete).toHaveBeenCalledTimes(2);
  });

  it('returns the strip a share already became when the page runs the import again', async () => {
    const { cache, storage } = fakeCache({
      a: new Blob([new Uint8Array([1, 2])], { type: 'image/png' }),
    });
    vi.stubGlobal('createImageBitmap', () =>
      Promise.resolve({ width: 384, height: 50, close: () => undefined }),
    );
    const stored = new Map<string, string>();
    const memory = {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => {
        stored.set(key, value);
      },
    };
    const first = await importSharedImages(['a'], storage, memory);
    // The cache entry is gone now; a second run (after a reload) must not fail.
    const again = await importSharedImages(['a'], storage, memory);
    expect(again.id).toBe(first.id);
    expect(cache.match).toHaveBeenCalledTimes(1);
  });

  it('imports again when the remembered strip was deleted', async () => {
    const { storage } = fakeCache({});
    const memory = { getItem: () => 'deleted-project', setItem: vi.fn() };
    await expect(importSharedImages(['a'], storage, memory)).rejects.toBeInstanceOf(
      SharedImagesMissingError,
    );
  });

  it('reports a share without ids or without a cache', async () => {
    await expect(importSharedImages([], fakeCache({}).storage)).rejects.toBeInstanceOf(
      SharedImagesMissingError,
    );
    await expect(importSharedImages(['a'], undefined, undefined)).rejects.toBeInstanceOf(
      SharedImagesMissingError,
    );
  });
});
