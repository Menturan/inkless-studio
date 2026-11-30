import type { FONT_STYLES } from '../document/schema';

export type FontCategory = 'sans' | 'serif' | 'mono' | 'handwriting' | 'display' | 'pixel';

export interface FontEntry {
  id: string;
  /** CSS family name, exactly as the font's CSS registers it. */
  family: string;
  label: string;
  category: FontCategory;
  /** Weights that are bundled (and loaded by `load.ts`). */
  weights: number[];
  /** Whether a real italic is bundled; otherwise the browser slants the upright face. */
  italic: boolean;
  sample: string;
}

/** CSS family names, for code (templates) that refers to a font. */
export const FONT_FAMILIES = {
  inter: 'Inter Variable',
  spaceGrotesk: 'Space Grotesk',
  ibmPlexMono: 'IBM Plex Mono',
  playfairDisplay: 'Playfair Display',
  caveat: 'Caveat',
  bebasNeue: 'Bebas Neue',
  vt323: 'VT323',
  robotoSlab: 'Roboto Slab',
  permanentMarker: 'Permanent Marker',
  pacifico: 'Pacifico',
} as const;

export const DEFAULT_FONT_FAMILY: string = FONT_FAMILIES.inter;

export const FONT_CATALOGUE: readonly FontEntry[] = [
  {
    id: 'inter',
    family: FONT_FAMILIES.inter,
    label: 'Inter',
    category: 'sans',
    weights: [400, 700],
    italic: false,
    sample: 'Clear and neutral',
  },
  {
    id: 'space-grotesk',
    family: FONT_FAMILIES.spaceGrotesk,
    label: 'Space Grotesk',
    category: 'sans',
    weights: [400, 700],
    italic: false,
    sample: 'Quirky and modern',
  },
  {
    id: 'ibm-plex-mono',
    family: FONT_FAMILIES.ibmPlexMono,
    label: 'IBM Plex Mono',
    category: 'mono',
    weights: [400, 700],
    italic: true,
    sample: 'Receipts and codes',
  },
  {
    id: 'playfair-display',
    family: FONT_FAMILIES.playfairDisplay,
    label: 'Playfair Display',
    category: 'serif',
    weights: [400, 700],
    italic: true,
    sample: 'Elegant headlines',
  },
  {
    id: 'roboto-slab',
    family: FONT_FAMILIES.robotoSlab,
    label: 'Roboto Slab',
    category: 'serif',
    weights: [400, 700],
    italic: false,
    sample: 'Sturdy and friendly',
  },
  {
    id: 'caveat',
    family: FONT_FAMILIES.caveat,
    label: 'Caveat',
    category: 'handwriting',
    weights: [400, 700],
    italic: false,
    sample: 'Written by hand',
  },
  {
    id: 'permanent-marker',
    family: FONT_FAMILIES.permanentMarker,
    label: 'Permanent Marker',
    category: 'handwriting',
    weights: [400],
    italic: false,
    sample: 'Bold marker pen',
  },
  {
    id: 'pacifico',
    family: FONT_FAMILIES.pacifico,
    label: 'Pacifico',
    category: 'handwriting',
    weights: [400],
    italic: false,
    sample: 'Smooth brush script',
  },
  {
    id: 'bebas-neue',
    family: FONT_FAMILIES.bebasNeue,
    label: 'Bebas Neue',
    category: 'display',
    weights: [400],
    italic: false,
    sample: 'BIG AND LOUD',
  },
  {
    id: 'vt323',
    family: FONT_FAMILIES.vt323,
    label: 'VT323',
    category: 'pixel',
    weights: [400],
    italic: false,
    sample: 'Old terminal screen',
  },
];

export function isCataloguedFont(family: string): boolean {
  return FONT_CATALOGUE.some((entry) => entry.family === family);
}

/** The family itself when it is bundled, otherwise the default font. */
export function fontFamilyOrFallback(family: string): string {
  return isCataloguedFont(family) ? family : DEFAULT_FONT_FAMILY;
}

/** CSS weight and slant for a document font style (Konva's `fontStyle`). */
export function cssFontParts(style: (typeof FONT_STYLES)[number]): {
  weight: number;
  slant: 'normal' | 'italic';
} {
  return {
    weight: style === 'bold' || style === 'bold italic' ? 700 : 400,
    slant: style === 'italic' || style === 'bold italic' ? 'italic' : 'normal',
  };
}
