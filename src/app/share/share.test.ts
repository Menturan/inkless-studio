import { describe, expect, it, vi } from 'vitest';
import { getProject } from '../../storage';
import { setUpEmptyDatabase } from '../../storage/testFixtures';
import { importSharedImages } from './importShared';
import { parseShareIds, SHARE_CACHE, SharedImagesMissingError } from './shareIds';

setUpEmptyDatabase();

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

  it('reports a share without ids or without a cache', async () => {
    await expect(importSharedImages([], fakeCache({}).storage)).rejects.toBeInstanceOf(
      SharedImagesMissingError,
    );
    await expect(importSharedImages(['a'], undefined)).rejects.toBeInstanceOf(
      SharedImagesMissingError,
    );
  });
});
