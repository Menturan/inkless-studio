/** Pure operations on the element list; the store applies them. */
import {
  elementSchema,
  type DocElement,
  type ImageElement,
  type LineElement,
  type QrElement,
  type ShapeElement,
  type SymbolElement,
  type TextElement,
} from '../../document/schema';

export type ReorderDirection = 'forward' | 'backward' | 'front' | 'back';
export type AlignAxis = 'horizontal' | 'vertical';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

type Common = 'id' | 'type';
/** Fields that may change on an element of one type; the type itself never changes. */
export type ElementPatch =
  | Partial<Omit<TextElement, Common>>
  | Partial<Omit<ImageElement, Common>>
  | Partial<Omit<QrElement, Common>>
  | Partial<Omit<ShapeElement, Common>>
  | Partial<Omit<LineElement, Common>>
  | Partial<Omit<SymbolElement, Common>>;

export const DUPLICATE_OFFSET_DOTS = 16;

/**
 * The element with the patch applied, or `undefined` when the result would not be a valid
 * element (a value out of range), so a bad edit never reaches the document.
 */
export function patchElement(element: DocElement, patch: ElementPatch): DocElement | undefined {
  const result = elementSchema.safeParse({ ...element, ...patch, id: element.id });
  if (!result.success || result.data.type !== element.type) return undefined;
  return result.data;
}

export function reorderElements(
  elements: readonly DocElement[],
  id: string,
  direction: ReorderDirection,
): DocElement[] {
  const index = elements.findIndex((element) => element.id === id);
  const element = elements[index];
  if (element === undefined) return [...elements];
  const rest = elements.filter((candidate) => candidate.id !== id);
  const target =
    direction === 'front'
      ? rest.length
      : direction === 'back'
        ? 0
        : Math.min(rest.length, Math.max(0, index + (direction === 'forward' ? 1 : -1)));
  return [...rest.slice(0, target), element, ...rest.slice(target)];
}

export function duplicateElement(element: DocElement): DocElement {
  return {
    ...element,
    id: crypto.randomUUID(),
    name: `${element.name} copy`.slice(0, 60),
    x: element.x + DUPLICATE_OFFSET_DOTS,
    y: element.y + DUPLICATE_OFFSET_DOTS,
  };
}

/** Unrotated box of an element. Text height is an estimate; the canvas knows the real one. */
export function estimateBox(element: DocElement): Box {
  switch (element.type) {
    case 'text': {
      const lines = Math.max(1, element.text.split('\n').length);
      return {
        x: element.x,
        y: element.y,
        width: element.width,
        height: element.fontSize * element.lineHeight * lines + 2 * element.padding,
      };
    }
    case 'qr':
    case 'symbol':
      return { x: element.x, y: element.y, width: element.size, height: element.size };
    case 'line':
      return {
        x: element.x + Math.min(0, element.dx),
        y: element.y + Math.min(0, element.dy),
        width: Math.abs(element.dx),
        height: Math.abs(element.dy),
      };
    case 'image':
    case 'shape':
      return { x: element.x, y: element.y, width: element.width, height: element.height };
  }
}

/** Axis-aligned bounds of a box rotated by `degrees` around `origin`. */
export function rotatedBounds(box: Box, degrees: number, origin: { x: number; y: number }): Box {
  if (degrees === 0) return box;
  const radians = (degrees * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const corners = [
    [box.x, box.y],
    [box.x + box.width, box.y],
    [box.x, box.y + box.height],
    [box.x + box.width, box.y + box.height],
  ].map(([cx = 0, cy = 0]) => {
    const rx = cx - origin.x;
    const ry = cy - origin.y;
    return { x: origin.x + rx * cos - ry * sin, y: origin.y + rx * sin + ry * cos };
  });
  const xs = corners.map((corner) => corner.x);
  const ys = corners.map((corner) => corner.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return { x: left, y: top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}

/** Where the element's bounds (rotation included) lie on the page. */
export function elementBounds(element: DocElement): Box {
  if (element.type === 'line') {
    const origin = { x: element.x, y: element.y };
    const end = rotatedBounds(
      { x: element.x + element.dx, y: element.y + element.dy, width: 0, height: 0 },
      element.rotation,
      origin,
    );
    const left = Math.min(origin.x, end.x);
    const top = Math.min(origin.y, end.y);
    return {
      x: left,
      y: top,
      width: Math.max(origin.x, end.x) - left,
      height: Math.max(origin.y, end.y) - top,
    };
  }
  return rotatedBounds(estimateBox(element), element.rotation, { x: element.x, y: element.y });
}

/** The element moved so the centre of `bounds` is on the page centre along `axis`. */
export function alignToPageCentre(
  element: DocElement,
  page: { width: number; height: number },
  axis: AlignAxis,
  bounds: Box = elementBounds(element),
): DocElement {
  if (axis === 'horizontal') {
    return {
      ...element,
      x: Math.round(element.x + page.width / 2 - (bounds.x + bounds.width / 2)),
    };
  }
  return {
    ...element,
    y: Math.round(element.y + page.height / 2 - (bounds.y + bounds.height / 2)),
  };
}
