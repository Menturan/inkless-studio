/** The Cache Storage cache the service worker puts shared images in (`sw/sw.ts`). */
export const SHARE_CACHE = 'inkless-share';

/** The shared images are not in the cache (already imported, or the cache was cleared). */
export class SharedImagesMissingError extends Error {
  constructor() {
    super('The shared images are not in the cache');
    this.name = 'SharedImagesMissingError';
  }
}

/** The other app shared something, but no file came with it. */
export class NoSharedImageError extends Error {
  constructor() {
    super('The share contained no file');
    this.name = 'NoSharedImageError';
  }
}

/** True when the service worker found no file in the share (`?empty=1`). */
export function isEmptyShare(search: string): boolean {
  return search.replace(/^\?/, '').split('&').includes('empty=1');
}

/**
 * The cache keys in a `?ids=a,b,c` query string: split on commas, then each one decoded (the
 * service worker encodes every key before joining them).
 */
export function parseShareIds(search: string): string[] {
  const raw = search
    .replace(/^\?/, '')
    .split('&')
    .find((pair) => pair.startsWith('ids='))
    ?.slice('ids='.length);
  if (raw === undefined || raw === '') return [];
  try {
    return raw
      .split(',')
      .filter((part) => part !== '')
      .map((part) => decodeURIComponent(part));
  } catch {
    return [];
  }
}
