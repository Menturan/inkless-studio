/**
 * Contract for a design ("document"). This is what is saved in IndexedDB, exported as
 * `.inkless`, and what templates are made of. Everything is parsed with these schemas at the
 * boundaries (import, storage read, templates), never cast.
 *
 * Coordinates are printer dots (8 per mm on MXW01), origin top-left of the page, y down.
 * Page size depends on the format:
 * - strip:  width = printable width (384), height = `lengthDots`
 * - banner: designed landscape, width = `lengthDots`, height = 384; rotated 90° to print
 * - label:  width × height of the label in dots (the label may be wider than the printable
 *           band; see `media/types.ts`)
 */
import { DITHER_ALGORITHMS } from '../raster/types';
import { calibrationSchema, LABEL_SHAPES } from '../media/types';
import { z } from '../lib/zod';

export const SCHEMA_VERSION = 1;

const id = z.string().min(1).max(64);
/** Dots; generous bounds so a hostile import can't allocate absurd canvases. */
const dots = z.number().min(-10_000).max(70_000);
const size = z.number().positive().max(70_000);

/** 1-bit paper: ink is black; white is used to knock out (e.g. white text on a black box). */
export const inkSchema = z.enum(['black', 'white']);
export type Ink = z.infer<typeof inkSchema>;

const elementBase = {
  id,
  /** Shown in the layers panel. */
  name: z.string().max(60),
  x: dots,
  y: dots,
  /** Degrees, clockwise, around the element's top-left corner (Konva convention). */
  rotation: z.number().min(-360).max(360),
  locked: z.boolean(),
  hidden: z.boolean(),
};

export const FONT_STYLES = ['normal', 'bold', 'italic', 'bold italic'] as const;

export const textElementSchema = z.object({
  ...elementBase,
  type: z.literal('text'),
  text: z.string().max(10_000),
  /** A family from the bundled font catalogue (`src/fonts`). Unknown families fall back. */
  fontFamily: z.string().min(1).max(60),
  fontSize: z.number().min(4).max(2_000),
  fontStyle: z.enum(FONT_STYLES),
  underline: z.boolean(),
  align: z.enum(['left', 'center', 'right']),
  /** Multiplier, Konva semantics. */
  lineHeight: z.number().min(0.5).max(4),
  letterSpacing: z.number().min(-50).max(200),
  /** Wrap width in dots. Text wraps at word boundaries inside it. */
  width: size,
  fill: inkSchema,
  /** Optional box behind the text (e.g. a black label with white text). */
  background: inkSchema.nullable(),
  padding: z.number().min(0).max(500),
});

export const cropSchema = z.object({
  /** Source-pixel rectangle of the original asset. */
  x: z.number().min(0),
  y: z.number().min(0),
  width: z.number().positive(),
  height: z.number().positive(),
});

export const adjustmentsSchema = z.object({
  brightness: z.number().min(-1).max(1),
  contrast: z.number().min(-1).max(1),
  gamma: z.number().min(0.2).max(5),
  sharpen: z.number().min(0).max(1),
  invert: z.boolean(),
});

export const imageElementSchema = z.object({
  ...elementBase,
  type: z.literal('image'),
  /** Content hash of the original image in storage (`images` table / export bundle). */
  assetId: id,
  crop: cropSchema.nullable(),
  width: size,
  height: size,
  flipX: z.boolean(),
  flipY: z.boolean(),
  adjustments: adjustmentsSchema,
  dither: z.enum(DITHER_ALGORITHMS),
  threshold: z.number().int().min(0).max(255),
});

/** What a QR code encodes. Builders in `features/qr` turn these into the payload string. */
export const qrContentSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('url'), url: z.string().max(2_000) }),
  z.object({ kind: z.literal('text'), text: z.string().max(2_000) }),
  z.object({
    kind: z.literal('wifi'),
    ssid: z.string().max(64),
    password: z.string().max(128),
    security: z.enum(['WPA', 'WEP', 'nopass']),
    hidden: z.boolean(),
  }),
  z.object({
    kind: z.literal('vcard'),
    name: z.string().max(100),
    phone: z.string().max(40),
    email: z.string().max(200),
    organization: z.string().max(100),
    url: z.string().max(500),
  }),
  z.object({
    kind: z.literal('email'),
    to: z.string().max(200),
    subject: z.string().max(200),
    body: z.string().max(1_000),
  }),
  z.object({ kind: z.literal('sms'), phone: z.string().max(40), message: z.string().max(500) }),
]);
export type QrContent = z.infer<typeof qrContentSchema>;

/** Option names follow qr-code-styling. */
export const qrStyleSchema = z.object({
  dotType: z.enum(['square', 'dots', 'rounded', 'classy', 'classy-rounded', 'extra-rounded']),
  cornerSquareType: z.enum(['square', 'dot', 'extra-rounded']),
  cornerDotType: z.enum(['square', 'dot']),
  errorCorrection: z.enum(['L', 'M', 'Q', 'H']),
  /** Optional logo in the middle (asset hash); forces error correction H when rendering. */
  logoAssetId: id.nullable(),
  /** Quiet zone in modules. */
  margin: z.number().int().min(0).max(10),
});
export type QrStyle = z.infer<typeof qrStyleSchema>;

export const qrElementSchema = z.object({
  ...elementBase,
  type: z.literal('qr'),
  content: qrContentSchema,
  style: qrStyleSchema,
  /** Square side in dots. */
  size,
});

export const shapeElementSchema = z.object({
  ...elementBase,
  type: z.literal('shape'),
  shape: z.enum(['rect', 'ellipse', 'triangle', 'star', 'heart']),
  width: size,
  height: size,
  fill: inkSchema.nullable(),
  stroke: inkSchema.nullable(),
  strokeWidth: z.number().min(0).max(500),
  /** Only for rect. */
  cornerRadius: z.number().min(0).max(5_000),
  dashed: z.boolean(),
});

export const lineElementSchema = z.object({
  ...elementBase,
  type: z.literal('line'),
  /** End point relative to (x, y). */
  dx: dots,
  dy: dots,
  stroke: inkSchema,
  strokeWidth: z.number().min(1).max(500),
  dashed: z.boolean(),
  /** Arrow heads. */
  startArrow: z.boolean(),
  endArrow: z.boolean(),
});

export const symbolElementSchema = z.object({
  ...elementBase,
  type: z.literal('symbol'),
  /** Where the drawing came from, e.g. "tabler:box" or "tabler-filled:heart" (for the layers name and future re-picking). */
  source: z.string().min(1).max(80),
  /** SVG path data on a `viewBox` × `viewBox` square, copied from the icon set so a design draws without it. */
  paths: z.array(z.string().min(1).max(10_000)).min(1).max(64),
  viewBox: z.number().positive().max(1_000),
  /** Outline icons are stroked, filled icons are filled. */
  mode: z.enum(['stroke', 'fill']),
  /** Stroke width in viewBox units (outline icons). */
  strokeWidth: z.number().min(0.25).max(10),
  ink: inkSchema,
  /** Square side in dots. */
  size,
});

export const elementSchema = z.discriminatedUnion('type', [
  textElementSchema,
  imageElementSchema,
  qrElementSchema,
  shapeElementSchema,
  lineElementSchema,
  symbolElementSchema,
]);
export type DocElement = z.infer<typeof elementSchema>;
export type TextElement = z.infer<typeof textElementSchema>;
export type ImageElement = z.infer<typeof imageElementSchema>;
export type QrElement = z.infer<typeof qrElementSchema>;
export type ShapeElement = z.infer<typeof shapeElementSchema>;
export type LineElement = z.infer<typeof lineElementSchema>;
export type SymbolElement = z.infer<typeof symbolElementSchema>;
export type ElementType = DocElement['type'];

export const formatSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('strip'), lengthDots: z.number().int().min(8).max(65_535) }),
  z.object({ kind: z.literal('banner'), lengthDots: z.number().int().min(8).max(65_535) }),
  z.object({
    kind: z.literal('label'),
    /** The media profile this was designed for (may since have been deleted). */
    mediaProfileId: id,
    /** Snapshot of the label geometry so the design renders without the profile. */
    widthMm: z.number().min(5).max(80),
    heightMm: z.number().min(5).max(500),
    shape: z.enum(LABEL_SHAPES),
    cornerRadiusMm: z.number().min(0).max(40),
  }),
]);
export type DocFormat = z.infer<typeof formatSchema>;

export const printSettingsSchema = z.object({
  darkness: z.number().int().min(1).max(5),
  mode: z.enum(['1bpp', '4bpp']),
  copies: z.number().int().min(1).max(99),
  /** Override of the roll's calibration for this design only; null = use the profile's. */
  calibration: calibrationSchema.nullable(),
});
export type PrintSettings = z.infer<typeof printSettingsSchema>;

/** The design itself, without identity or timestamps (what a template carries). */
export const documentContentSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  name: z.string().min(1).max(100),
  format: formatSchema,
  /** Bottom to top: later elements are drawn on top. */
  elements: z.array(elementSchema).max(500),
  printSettings: printSettingsSchema,
});
export type DocumentContent = z.infer<typeof documentContentSchema>;

export const documentSchema = documentContentSchema.extend({
  id,
  /** ISO 8601 timestamps. */
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type InklessDocument = z.infer<typeof documentSchema>;

/** Gallery filters, in the order they are shown. */
export const TEMPLATE_CATEGORIES = [
  'kitchen',
  'storage',
  'names',
  'shop',
  'cozy',
  'lists',
  'banners',
  'photos',
] as const;

export const templateSchema = z.object({
  id,
  name: z.string().min(1).max(60),
  description: z.string().max(200),
  category: z.enum(TEMPLATE_CATEGORIES),
  content: documentContentSchema,
});
export type Template = z.infer<typeof templateSchema>;

/** Default print settings for new documents. */
export const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  darkness: 3,
  mode: '1bpp',
  copies: 1,
  calibration: null,
};
