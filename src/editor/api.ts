/**
 * Contract between the editor package (`src/editor/**`) and the app shell (`src/app/**`).
 * The editor implements these exactly; the app imports them from the modules named here and
 * never reaches into other editor files.
 *
 * - `src/editor/factories.ts` exports `createDocumentContent: CreateDocumentContent` and
 *   `createImageElement: CreateImageElement`.
 * - `src/editor/render/renderDocument.ts` exports `renderDocumentToLayers: RenderDocumentToLayers`.
 * - `src/editor/EditorPage.tsx` exports `EditorPage` (props `EditorPageProps`), the whole
 *   editor screen. It loads the project from storage, autosaves (debounced) with a thumbnail,
 *   blocks silent app updates while unsaved (`setUpdateBlocker` in `src/lib/appUpdate.ts`),
 *   and navigates with react-router: back → `/`, Print → `/print/:id` (after saving).
 */
import type { Calibration } from '../media/types';
import type { DocFormat, DocumentContent, ImageElement } from '../document/schema';
import type { PageLayers } from '../raster/types';

export interface RenderDocumentOptions {
  /** Printer geometry (`PrinterCapabilities`); defaults 384 / 8 when no printer is known. */
  printableWidthDots: number;
  dotsPerMm: number;
  /** Only `sideOffsetMm` matters here (where the printable band sits on a label). */
  calibration: Calibration;
  /** Resolves an image asset by content hash (storage `getImage(id).blob`). */
  loadAsset: (assetId: string) => Promise<Blob>;
}

/**
 * Renders a design off-screen at 1 dot per pixel into the raster pipeline's input. Fonts and
 * images are loaded first. Hidden elements are skipped.
 * - strip:  `width` = printableWidthDots, `height` = lengthDots.
 * - banner: landscape as designed (`width` = lengthDots, `height` = printableWidthDots); the
 *           caller prints it with `rotate90: true`.
 * - label:  the label is rendered at full size, then cropped to the printable band, so `width`
 *           = printableWidthDots and `height` = label height; `mask` is the label shape within
 *           the band (outside the label = transparent).
 */
export type RenderDocumentToLayers = (
  content: DocumentContent,
  options: RenderDocumentOptions,
) => Promise<PageLayers>;

/** A new, empty design for a format, with default print settings. */
export type CreateDocumentContent = (format: DocFormat, name: string) => DocumentContent;

export interface NewImageElementInput {
  assetId: string;
  /** Pixel size of the stored image. */
  naturalWidth: number;
  naturalHeight: number;
  /** Page size in dots (see `pageSizeDots` in `src/media/geometry.ts`). */
  pageWidth: number;
  pageHeight: number;
}

/**
 * An image element scaled to fit the page (keeping aspect ratio), centred, with neutral
 * adjustments and Atkinson dithering.
 */
export type CreateImageElement = (input: NewImageElementInput) => ImageElement;

export interface EditorPageProps {
  documentId: string;
}
