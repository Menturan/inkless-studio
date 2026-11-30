import type { InklessDocument } from '../../document/schema';
import { getProject, ProjectNotFoundError } from '../../storage';
import { createStripFromImages } from '../designs/stripFromImages';
import { SHARE_CACHE, SharedImagesMissingError } from './shareIds';

/** The part of `CacheStorage` the import needs (so tests can pass a small fake). */
export interface ShareCacheStorage {
  open: (name: string) => Promise<Pick<Cache, 'match' | 'delete'>>;
}

/** Where a finished import is remembered for the tab (`sessionStorage`, survives a reload). */
export type ShareMemory = Pick<Storage, 'getItem' | 'setItem'>;

const MEMORY_PREFIX = 'inkless-share:';

function sessionMemory(): ShareMemory | undefined {
  try {
    return typeof sessionStorage === 'undefined' ? undefined : sessionStorage;
  } catch {
    return undefined;
  }
}

function recall(memory: ShareMemory | undefined, key: string): string | null {
  try {
    return memory?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function remember(memory: ShareMemory | undefined, key: string, id: string): void {
  try {
    memory?.setItem(key, id);
  } catch {
    // Without storage a reload of this page reports the images as gone; nothing is lost.
  }
}

/**
 * The strip a share already became, if this tab imported it before (the page was reloaded
 * after the import, for example by an app update).
 */
async function alreadyImported(
  memory: ShareMemory | undefined,
  key: string,
): Promise<InklessDocument | null> {
  const id = recall(memory, key);
  if (id === null) return null;
  try {
    return await getProject(id);
  } catch (error) {
    if (error instanceof ProjectNotFoundError) return null;
    throw error;
  }
}

/**
 * Turns images shared to the app into one strip (stacked top to bottom) and clears them from
 * the share cache, whether or not the strip could be made. Importing the same share again in
 * this tab returns the strip it already became.
 */
export async function importSharedImages(
  ids: readonly string[],
  cacheStorage: ShareCacheStorage | undefined = typeof caches === 'undefined' ? undefined : caches,
  memory: ShareMemory | undefined = sessionMemory(),
): Promise<InklessDocument> {
  if (ids.length === 0) throw new SharedImagesMissingError();
  const memoryKey = `${MEMORY_PREFIX}${ids.join(',')}`;
  const previous = await alreadyImported(memory, memoryKey);
  if (previous !== null) return previous;
  if (cacheStorage === undefined) throw new SharedImagesMissingError();
  const cache = await cacheStorage.open(SHARE_CACHE);
  try {
    const blobs: Blob[] = [];
    for (const id of ids) {
      const response = await cache.match(id);
      if (response === undefined) throw new SharedImagesMissingError();
      blobs.push(await response.blob());
    }
    const strip = await createStripFromImages(blobs, 'Shared photos');
    remember(memory, memoryKey, strip.id);
    return strip;
  } finally {
    await Promise.all(ids.map((id) => cache.delete(id)));
  }
}
