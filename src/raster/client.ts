import * as Comlink from 'comlink';
import type { PageLayers, RasterService } from './types';

let service: Comlink.Remote<RasterService> | undefined;

/** The raster service running in a Web Worker, created on first use. */
export function getRasterService(): Comlink.Remote<RasterService> {
  service ??= Comlink.wrap<RasterService>(
    new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
  );
  return service;
}

/**
 * Marks every pixel buffer of the page as transferable (zero-copy to the worker). The buffers
 * are unusable on this side afterwards.
 */
export function transferPageLayers(layers: PageLayers): PageLayers {
  const images = [
    ...layers.imageLayers.map((layer) => layer.rgba),
    layers.vectorLayer,
    ...(layers.mask ? [layers.mask] : []),
  ];
  const buffers = new Set<ArrayBuffer>();
  for (const image of images) {
    if (image.data.buffer instanceof ArrayBuffer) buffers.add(image.data.buffer);
  }
  return Comlink.transfer(layers, [...buffers]);
}
