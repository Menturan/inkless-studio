/**
 * Loads the icon and emoji data when the picker first opens (dynamic imports keep the large
 * JSON files out of the main bundle) and parses them with zod.
 */
import { z } from '../../lib/zod';
import { nodesToPaths, svgNodesSchema } from './nodesToPaths';
import type { EmojiEntry, IconEntry, IconStyle, SymbolDrawing } from './types';

const VIEW_BOX = 24;

/** Some tabler tags are numbers or null (on the number icons); those read as text or nothing. */
const tagSchema = z
  .union([z.string(), z.number(), z.null()])
  .transform((tag) => (tag === null ? '' : String(tag)));

const iconsFileSchema = z.record(
  z.string(),
  z.object({
    category: z.string(),
    tags: z.array(tagSchema).default([]),
    styles: z.object({ filled: z.unknown().optional() }),
  }),
);

/** Name → SVG nodes; each icon's nodes are parsed when it is drawn, not all up front. */
const nodeFileSchema = z.record(z.string(), z.unknown());
export type IconNodes = z.infer<typeof nodeFileSchema>;

const emojiFileSchema = z.array(
  z.object({
    unicode: z.string(),
    label: z.string(),
    group: z.number().int().optional(),
    tags: z.array(tagSchema).default([]),
  }),
);

export function iconLabel(name: string): string {
  const spaced = name.replaceAll('-', ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

let iconsPromise: Promise<IconEntry[]> | undefined;
const nodesPromises: Partial<Record<IconStyle, Promise<IconNodes>>> = {};
let emojiPromise: Promise<EmojiEntry[]> | undefined;

export function loadIcons(): Promise<IconEntry[]> {
  iconsPromise ??= import('@tabler/icons/icons.json').then((module) =>
    Object.entries(iconsFileSchema.parse(module.default)).map(([name, icon]) => ({
      name,
      label: iconLabel(name),
      category: icon.category,
      search: [name.replaceAll('-', ' '), ...icon.tags].join(' ').toLowerCase(),
      hasFilled: icon.styles.filled !== undefined,
    })),
  );
  return iconsPromise;
}

export function loadIconNodes(style: IconStyle): Promise<IconNodes> {
  nodesPromises[style] ??= (
    style === 'outline'
      ? import('@tabler/icons/tabler-nodes-outline.json')
      : import('@tabler/icons/tabler-nodes-filled.json')
  ).then((module) => nodeFileSchema.parse(module.default));
  return nodesPromises[style];
}

export function loadEmoji(): Promise<EmojiEntry[]> {
  emojiPromise ??= import('emojibase-data/en/compact.json').then((module) =>
    emojiFileSchema.parse(module.default).flatMap(({ unicode, label, group, tags }) =>
      // Components and flags have no group or are left out of the picker.
      group === undefined || group === 2 || group === 9
        ? []
        : [{ unicode, label, group, search: [label, ...tags].join(' ').toLowerCase() }],
    ),
  );
  return emojiPromise;
}

/** The drawing of one icon in one style, or `undefined` when the set has no usable shape. */
export function drawIcon(
  nodes: IconNodes,
  entry: Pick<IconEntry, 'name' | 'label'>,
  style: IconStyle,
): SymbolDrawing | undefined {
  const parsed = svgNodesSchema.safeParse(nodes[entry.name]);
  if (!parsed.success) return undefined;
  const paths = nodesToPaths(parsed.data);
  if (paths.length === 0) return undefined;
  return {
    source: `${style === 'outline' ? 'tabler' : 'tabler-filled'}:${entry.name}`,
    label: entry.label,
    paths,
    viewBox: VIEW_BOX,
    mode: style === 'outline' ? 'stroke' : 'fill',
  };
}
