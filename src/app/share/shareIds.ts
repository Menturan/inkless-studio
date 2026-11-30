/** The Cache Storage cache the service worker puts shared images in (`sw/sw.ts`). */
export const SHARE_CACHE = 'inkless-share';

/** The shared images are not in the cache (already imported, or the cache was cleared). */
export class SharedImagesMissingError extends Error {
  constructor() {
    super('The shared images are not in the cache');
    this.name = 'SharedImagesMissingError';
  }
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
