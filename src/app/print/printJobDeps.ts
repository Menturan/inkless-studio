import { renderDocumentToLayers } from '../../editor/render/renderDocument';
import { getRasterService, transferPageLayers } from '../../raster';
import type { PrintPageDeps } from './buildPrintJob';

/** The real renderer (editor) and the raster worker. */
export const printPageDeps: PrintPageDeps = {
  renderLayers: renderDocumentToLayers,
  renderPage: (layers, mode, orientation) =>
    getRasterService().renderPage(transferPageLayers(layers), mode, orientation),
};
