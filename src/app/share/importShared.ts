import type { InklessDocument } from '../../document/schema';
import { createStripFromImages } from '../designs/stripFromImages';
import { SHARE_CACHE, SharedImagesMissingError } from './shareIds';

/** The part of `CacheStorage` the import needs (so tests can pass a small fake). */
export interface ShareCacheStorage {
  open: (name: string) => Promise<Pick<Cache, 'match' | 'delete'>>;
}

/**
 * Turns images shared to the app into one strip (stacked top to bottom) and clears them from
 * the share cache, whether or not the strip could be made.
 */
export async function importSharedImages(
  ids: readonly string[],
  cacheStorage: ShareCacheStorage | undefined = typeof caches === 'undefined' ? undefined : caches,
): Promise<InklessDocument> {
  if (cacheStorage === undefined || ids.length === 0) throw new SharedImagesMissingError();
  const cache = await cacheStorage.open(SHARE_CACHE);
  try {
    const blobs: Blob[] = [];
    for (const id of ids) {
      const response = await cache.match(id);
      if (response === undefined) throw new SharedImagesMissingError();
      blobs.push(await response.blob());
    }
    return await createStripFromImages(blobs, 'Shared photos');
  } finally {
    await Promise.all(ids.map((id) => cache.delete(id)));
  }
}
