import {
  DEFAULT_PRINT_SETTINGS,
  SCHEMA_VERSION,
  type DocFormat,
  type DocumentContent,
  type ImageElement,
  type LineElement,
  type QrContent,
  type QrElement,
  type ShapeElement,
  type SymbolElement,
  type TextElement,
} from '../document/schema';
import { DEFAULT_FONT_FAMILY } from '../fonts/catalogue';
import { DEFAULT_QR_STYLE } from '../features/qr/defaults';
import { buildQrPayload } from '../features/qr/payload';
import type { SymbolDrawing } from '../features/symbols/types';
import { dotsPerModule, estimateModuleCount } from '../features/qr/scannability';
import { NEUTRAL_ADJUSTMENTS } from '../raster/types';
import type { CreateDocumentContent, CreateImageElement } from './api';

export interface PageSize {
  width: number;
  height: number;
}

const BASE = { rotation: 0, locked: false, hidden: false } as const;

/** Dots per QR module the factory aims for; the scanner needs at least 3. */
const TARGET_DOTS_PER_MODULE = 4;
/** Module count assumed for a code that has no content yet (a short link). */
const EMPTY_QR_MODULES = 29;
/** Version 40: what a payload too long for any code is sized as. */
const MAX_QR_MODULES = 177;
const DEFAULT_TEXT_SIZE = 40;
const DEFAULT_THRESHOLD = 128;

function newId(): string {
  return crypto.randomUUID();
}

function centred(page: PageSize, width: number, height: number): { x: number; y: number } {
  return { x: Math.round((page.width - width) / 2), y: Math.round((page.height - height) / 2) };
}

export const createDocumentContent: CreateDocumentContent = (
  format: DocFormat,
  name: string,
): DocumentContent => ({
  schemaVersion: SCHEMA_VERSION,
  name,
  format,
  elements: [],
  printSettings: DEFAULT_PRINT_SETTINGS,
});

export const createImageElement: CreateImageElement = (input): ImageElement => {
  const scale = Math.min(
    input.pageWidth / input.naturalWidth,
    input.pageHeight / input.naturalHeight,
  );
  const width = Math.max(1, Math.round(input.naturalWidth * scale));
  const height = Math.max(1, Math.round(input.naturalHeight * scale));
  return {
    ...BASE,
    id: newId(),
    type: 'image',
    name: 'Image',
    ...centred({ width: input.pageWidth, height: input.pageHeight }, width, height),
    assetId: input.assetId,
    crop: null,
    width,
    height,
    flipX: false,
    flipY: false,
    adjustments: NEUTRAL_ADJUSTMENTS,
    dither: 'atkinson',
    threshold: DEFAULT_THRESHOLD,
  };
};

export function createTextElement(page: PageSize, text = 'Text'): TextElement {
  const width = Math.round(page.width * 0.8);
  const height = Math.round(DEFAULT_TEXT_SIZE * 1.2);
  return {
    ...BASE,
    id: newId(),
    type: 'text',
    name: 'Text',
    ...centred(page, width, height),
    text,
    fontFamily: DEFAULT_FONT_FAMILY,
    fontSize: DEFAULT_TEXT_SIZE,
    fontStyle: 'normal',
    underline: false,
    align: 'center',
    lineHeight: 1.2,
    letterSpacing: 0,
    width,
    fill: 'black',
    background: null,
    padding: 0,
  };
}

/**
 * Side in dots at which the code scans (at least 3 dots per module) where the page allows it:
 * aims for 4 dots per module and never exceeds the page.
 */
export function qrSizeFor(content: QrContent, page: PageSize, margin: number): number {
  const payload = buildQrPayload(content);
  let modules = EMPTY_QR_MODULES;
  if (payload !== '') {
    try {
      modules = estimateModuleCount(payload, DEFAULT_QR_STYLE.errorCorrection);
    } catch {
      modules = MAX_QR_MODULES;
    }
  }
  const ideal = (modules + 2 * margin) * TARGET_DOTS_PER_MODULE;
  const available = Math.max(8, Math.min(page.width, page.height) - 16);
  return Math.min(ideal, available);
}

export function createQrElement(
  page: PageSize,
  content: QrContent = { kind: 'url', url: '' },
): QrElement {
  const size = qrSizeFor(content, page, DEFAULT_QR_STYLE.margin);
  return {
    ...BASE,
    id: newId(),
    type: 'qr',
    name: 'QR code',
    ...centred(page, size, size),
    content,
    style: DEFAULT_QR_STYLE,
    size,
  };
}

/** Whether the code is large enough to scan, as dots per module (used by tests and panels). */
export function qrDotsPerModule(element: QrElement): number | null {
  const payload = buildQrPayload(element.content);
  if (payload === '') return null;
  const level = element.style.logoAssetId === null ? element.style.errorCorrection : 'H';
  return dotsPerModule(element.size, estimateModuleCount(payload, level), element.style.margin);
}

export function createShapeElement(
  page: PageSize,
  shape: ShapeElement['shape'] = 'rect',
): ShapeElement {
  const side = Math.max(16, Math.min(120, Math.round(Math.min(page.width, page.height) * 0.6)));
  return {
    ...BASE,
    id: newId(),
    type: 'shape',
    name: 'Shape',
    ...centred(page, side, side),
    shape,
    width: side,
    height: side,
    fill: null,
    stroke: 'black',
    strokeWidth: 4,
    cornerRadius: 0,
    dashed: false,
  };
}

export function createLineElement(page: PageSize): LineElement {
  const length = Math.max(16, Math.min(200, Math.round(page.width * 0.6)));
  return {
    ...BASE,
    id: newId(),
    type: 'line',
    name: 'Line',
    x: Math.round((page.width - length) / 2),
    y: Math.round(page.height / 2),
    dx: length,
    dy: 0,
    stroke: 'black',
    strokeWidth: 4,
    dashed: false,
    startArrow: false,
    endArrow: false,
  };
}

/** Font size of an emoji that becomes a text of its own. */
const EMOJI_TEXT_SIZE = 96;
const MIN_SYMBOL_SIZE = 48;
const DEFAULT_SYMBOL_STROKE = 2;

/** A text of its own for an emoji: large, centred on the page. */
export function createEmojiElement(page: PageSize, emoji: string): TextElement {
  const text = createTextElement(page, emoji);
  const height = Math.round(EMOJI_TEXT_SIZE * text.lineHeight);
  return {
    ...text,
    fontSize: EMOJI_TEXT_SIZE,
    y: centred(page, text.width, height).y,
  };
}

/** An icon centred on the page, a third of the page's shorter side across (at least 48 dots). */
export function createSymbolElement(page: PageSize, drawing: SymbolDrawing): SymbolElement {
  const size = Math.max(MIN_SYMBOL_SIZE, Math.round(Math.min(page.width, page.height) / 3));
  return {
    ...BASE,
    id: newId(),
    type: 'symbol',
    name: drawing.label.slice(0, 60),
    ...centred(page, size, size),
    source: drawing.source,
    paths: [...drawing.paths],
    viewBox: drawing.viewBox,
    mode: drawing.mode,
    strokeWidth: DEFAULT_SYMBOL_STROKE,
    ink: 'black',
    size,
  };
}
