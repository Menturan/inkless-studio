const LABELS = ['Light', 'Soft', 'Normal', 'Dark', 'Darkest'] as const;

/** "Light … Darkest" for darkness 1 … 5. */
export function darknessLabel(darkness: number): string {
  return LABELS[darkness - 1] ?? 'Normal';
}

export const DARKNESS_STEPS = [1, 2, 3, 4, 5] as const;
export const DARKNESS_SWATCHES = ['#D5D1C8', '#A8A49B', '#6E6A62', '#3F3C37', '#141414'] as const;
