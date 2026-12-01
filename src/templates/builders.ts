/**
 * Element factories for templates: every property of the document schema with a sensible
 * default, so a template only states what is special about an element.
 */
import {
  DEFAULT_PRINT_SETTINGS,
  type DocFormat,
  type DocumentContent,
  type LineElement,
  type QrElement,
  type ShapeElement,
  type SymbolElement,
  type TextElement,
} from '../document/schema';
import { SCHEMA_VERSION } from '../document/schema';
import { DEFAULT_FONT_FAMILY } from '../fonts/catalogue';
import { DEFAULT_QR_STYLE } from '../features/qr/defaults';
import { ICONS, type IconKey } from './icons';

type Base = 'id' | 'name' | 'x' | 'y';
type Defaulted = 'type' | 'rotation' | 'locked' | 'hidden';

const BASE_DEFAULTS = { rotation: 0, locked: false, hidden: false } as const;

export function text(
  spec: Pick<TextElement, Base | 'text' | 'width' | 'fontSize'> &
    Partial<Omit<TextElement, Defaulted>>,
): TextElement {
  return {
    ...BASE_DEFAULTS,
    fontFamily: DEFAULT_FONT_FAMILY,
    fontStyle: 'normal',
    underline: false,
    align: 'left',
    lineHeight: 1.2,
    letterSpacing: 0,
    fill: 'black',
    background: null,
    padding: 0,
    ...spec,
    type: 'text',
  };
}

export function shape(
  spec: Pick<ShapeElement, Base | 'shape' | 'width' | 'height'> &
    Partial<Omit<ShapeElement, Defaulted>>,
): ShapeElement {
  return {
    ...BASE_DEFAULTS,
    fill: null,
    stroke: 'black',
    strokeWidth: 4,
    cornerRadius: 0,
    dashed: false,
    ...spec,
    type: 'shape',
  };
}

export function line(
  spec: Pick<LineElement, Base | 'dx' | 'dy'> & Partial<Omit<LineElement, Defaulted>>,
): LineElement {
  return {
    ...BASE_DEFAULTS,
    stroke: 'black',
    strokeWidth: 3,
    dashed: false,
    startArrow: false,
    endArrow: false,
    ...spec,
    type: 'line',
  };
}

export function symbol(
  spec: Pick<SymbolElement, Base | 'size'> & { icon: IconKey } & Partial<
      Omit<SymbolElement, Defaulted | 'source' | 'paths' | 'size'>
    >,
): SymbolElement {
  const { icon, ...rest } = spec;
  return {
    ...BASE_DEFAULTS,
    viewBox: 24,
    mode: 'stroke',
    strokeWidth: 2,
    ink: 'black',
    ...rest,
    source: `tabler:${ICONS[icon].name}`,
    paths: [...ICONS[icon].paths],
    type: 'symbol',
  };
}

export function qr(
  spec: Pick<QrElement, Base | 'content' | 'size'> & Partial<Omit<QrElement, Defaulted>>,
): QrElement {
  return { ...BASE_DEFAULTS, style: DEFAULT_QR_STYLE, ...spec, type: 'qr' };
}

export function content(
  name: string,
  format: DocFormat,
  elements: DocumentContent['elements'],
): DocumentContent {
  return {
    schemaVersion: SCHEMA_VERSION,
    name,
    format,
    elements,
    printSettings: DEFAULT_PRINT_SETTINGS,
  };
}
