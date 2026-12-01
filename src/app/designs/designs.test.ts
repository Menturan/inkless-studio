import { describe, expect, it } from 'vitest';
import { templatesFor } from '../../templates';
import { listProjects, getProject, getImage } from '../../storage';
import { setUpEmptyDatabase, pngBlob } from '../../storage/testFixtures';
import { builtInRoll } from '../testUtils';
import { createBanner, createFromTemplate, createLabel, createStrip } from './createDesign';
import {
  createStripFromImages,
  fitHeightDots,
  IMAGE_GAP_DOTS,
  StripTooLargeError,
} from './stripFromImages';
import { uniqueName } from './uniqueName';

setUpEmptyDatabase();

describe('uniqueName', () => {
  it('keeps a free name and numbers a taken one', () => {
    expect(uniqueName('Strip', [])).toBe('Strip');
    expect(uniqueName('Strip', ['Strip'])).toBe('Strip 2');
    expect(uniqueName('Strip', ['Strip', 'Strip 2', 'Banner'])).toBe('Strip 3');
  });
});

describe('creating designs', () => {
  it('creates a 60 mm strip, a 300 mm banner and a label for a roll with unique names', async () => {
    const first = await createStrip();
    const second = await createStrip();
    const banner = await createBanner();
    const label = await createLabel(builtInRoll('sticker-57x25'));
    expect([first.name, second.name, banner.name, label.name]).toEqual([
      'Strip',
      'Strip 2',
      'Banner',
      'Label',
    ]);
    expect(first.format).toEqual({ kind: 'strip', lengthDots: 480 });
    expect(banner.format).toEqual({ kind: 'banner', lengthDots: 2400 });
    expect(label.format).toMatchObject({ kind: 'label', mediaProfileId: 'sticker-57x25' });
    expect((await listProjects()).projects).toHaveLength(4);
  });

  it('creates a design from a template under a unique name', async () => {
    const template = templatesFor('en')[0];
    if (template === undefined) throw new Error('No templates');
    const one = await createFromTemplate(template);
    const two = await createFromTemplate(template);
    expect(one.name).toBe(template.content.name);
    expect(two.name).toBe(`${template.content.name} 2`);
    expect(two.elements).toHaveLength(template.content.elements.length);
  });
});

describe('createStripFromImages', () => {
  const size = (width: number, height: number) => () => Promise.resolve({ width, height });

  it('fits one photo to the strip width', async () => {
    const strip = await createStripFromImages([pngBlob()], 'Photo', size(100, 50));
    expect(strip.name).toBe('Photo');
    expect(strip.format).toEqual({ kind: 'strip', lengthDots: 192 });
    expect(strip.elements.filter((element) => element.type === 'image')).toHaveLength(1);
    const stored = await getProject(strip.id);
    expect(stored.format).toEqual(strip.format);
  });

  it('clamps the length of a very wide or very tall photo', () => {
    expect(fitHeightDots(100_000, 10)).toBe(8);
    expect(fitHeightDots(10, 100_000)).toBe(65_535);
    expect(fitHeightDots(384, 100)).toBe(100);
  });

  it('stacks several images 16 dots apart and sums the length', async () => {
    const strip = await createStripFromImages(
      [pngBlob(new Uint8Array([1])), pngBlob(new Uint8Array([2]))],
      'Shared photos',
      size(384, 100),
    );
    expect(strip.format).toEqual({ kind: 'strip', lengthDots: 100 + IMAGE_GAP_DOTS + 100 });
    const ys = strip.elements.filter((element) => element.type === 'image').map((e) => e.y);
    expect(ys[1]).toBe((ys[0] ?? 0) + 100 + IMAGE_GAP_DOTS);
  });

  it('refuses images that together exceed the strip limit', async () => {
    await expect(
      createStripFromImages(
        [pngBlob(new Uint8Array([1])), pngBlob(new Uint8Array([2]))],
        'Too long',
        size(384, 40_000),
      ),
    ).rejects.toBeInstanceOf(StripTooLargeError);
    expect((await listProjects()).projects).toHaveLength(0);
  });

  it('stores the images', async () => {
    const strip = await createStripFromImages([pngBlob()], 'Photo', size(10, 10));
    const image = strip.elements.find((element) => element.type === 'image');
    if (image?.type !== 'image') throw new Error('No image element');
    expect((await getImage(image.assetId)).width).toBe(10);
  });
});
