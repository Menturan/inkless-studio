import { describe, expect, it, vi } from 'vitest';
import { db } from './db';
import { ImageNotFoundError, ImageTooLargeError } from './errors';
import { MAX_IMAGE_BYTES, deleteUnusedImages, getImage, getImageUrl, putImage } from './images';
import { createProject, deleteProject } from './projects';
import { makeContent, pngBlob, storeFixtureImages, setUpEmptyDatabase } from './testFixtures';

setUpEmptyDatabase();

const dimensions = () => Promise.resolve({ width: 4, height: 2 });
// SHA-256 of the ASCII bytes "abc" (FIPS 180 test vector).
const ABC_SHA256 = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';

describe('images', () => {
  it('uses the lowercase hex SHA-256 of the bytes as id', async () => {
    const blob = new Blob([new TextEncoder().encode('abc')], { type: 'image/png' });
    const info = await putImage(blob, dimensions);
    expect(info).toEqual({
      id: ABC_SHA256,
      mimeType: 'image/png',
      width: 4,
      height: 2,
      byteLength: 3,
    });
  });

  it('stores the same bytes once', async () => {
    const a = await putImage(pngBlob(), dimensions);
    const b = await putImage(pngBlob(), dimensions);
    expect(b.id).toBe(a.id);
    expect(await db.images.count()).toBe(1);
  });

  it('reads the image back', async () => {
    const info = await putImage(pngBlob(), dimensions);
    const image = await getImage(info.id);
    expect(image.byteLength).toBe(5);
    expect(new Uint8Array(await image.blob.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3, 4, 5]));
    await expect(getImage('missing')).rejects.toBeInstanceOf(ImageNotFoundError);
  });

  it('rejects images over 20 MB', async () => {
    const big = new Blob([new Uint8Array(MAX_IMAGE_BYTES + 1)], { type: 'image/png' });
    await expect(putImage(big, dimensions)).rejects.toBeInstanceOf(ImageTooLargeError);
    expect(await db.images.count()).toBe(0);
  });

  it('hands out object URLs that can be revoked', async () => {
    const create = vi.fn(() => 'blob:fake');
    const revoke = vi.fn();
    vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: revoke });
    const info = await putImage(pngBlob(), dimensions);
    const handle = await getImageUrl(info.id);
    expect(handle.url).toBe('blob:fake');
    handle.revoke();
    expect(revoke).toHaveBeenCalledWith('blob:fake');
  });

  describe('deleteUnusedImages', () => {
    it('keeps referenced images (including QR logos) and deletes the rest', async () => {
      const { imageId, logoId } = await storeFixtureImages();
      const orphan = await putImage(
        new Blob([new Uint8Array([42])], { type: 'image/png' }),
        dimensions,
      );
      await createProject(makeContent({ imageId, logoId }));

      expect(await deleteUnusedImages()).toBe(1);
      expect((await db.images.toCollection().primaryKeys()).toSorted()).toEqual(
        [imageId, logoId].toSorted(),
      );
      expect(await db.images.get(orphan.id)).toBeUndefined();
    });

    it('keeps an image referenced only by a QR logo', async () => {
      const { imageId, logoId } = await storeFixtureImages();
      await createProject(makeContent({ imageId: null, logoId }));
      expect(await deleteUnusedImages()).toBe(1);
      expect(await db.images.get(logoId)).toBeDefined();
      expect(await db.images.get(imageId)).toBeUndefined();
    });

    it('deletes everything once no project references the images', async () => {
      const { imageId, logoId } = await storeFixtureImages();
      const doc = await createProject(makeContent({ imageId, logoId }));
      await deleteProject(doc.id);
      expect(await deleteUnusedImages()).toBe(2);
      expect(await db.images.count()).toBe(0);
    });

    it('refuses to collect while a project is unreadable', async () => {
      await storeFixtureImages();
      await db.projects.add({
        id: 'broken',
        name: 'x',
        updatedAt: 'x',
        document: {},
        thumbnail: null,
      } as never);
      await expect(deleteUnusedImages()).rejects.toMatchObject({ name: 'CorruptProjectError' });
      expect(await db.images.count()).toBe(2);
    });
  });
});
