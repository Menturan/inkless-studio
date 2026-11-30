import type { ImageElement } from '../../document/schema';

export interface AspectChoice {
  id: string;
  label: string;
  /** `null` = the picture's own proportions. */
  ratio: number | null;
}

export const ASPECTS: AspectChoice[] = [
  { id: 'original', label: 'Original', ratio: null },
  { id: 'square', label: 'Square', ratio: 1 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '3:4', label: '3:4', ratio: 3 / 4 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
];

/** The crop shape the editor opens with: free-standing when the element is already cropped. */
export function initialAspectId(crop: ImageElement['crop']): string {
  return crop === null ? 'original' : 'custom';
}

export function aspectOf(
  aspectId: string,
  crop: ImageElement['crop'],
  natural: { width: number; height: number },
): number {
  if (aspectId === 'custom' && crop !== null) return crop.width / crop.height;
  return ASPECTS.find((choice) => choice.id === aspectId)?.ratio ?? natural.width / natural.height;
}
