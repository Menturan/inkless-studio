import type { DocFormat } from '../../document/schema';
import { DEFAULT_DOTS_PER_MM, DEFAULT_PRINTABLE_WIDTH_DOTS, dotsToMm } from '../../media/geometry';
import type { MediaProfile } from '../../media/types';
import type { SaveStatus } from '../state/editorStore';

function mm(value: number): string {
  return String(Math.round(value * 10) / 10);
}

/** "Sticker 57×25 mm", "Strip 48 × 65 mm" (width × length). */
export function formatSummary(format: DocFormat, profiles: readonly MediaProfile[]): string {
  switch (format.kind) {
    case 'strip':
      return `Strip ${mm(dotsToMm(DEFAULT_PRINTABLE_WIDTH_DOTS, DEFAULT_DOTS_PER_MM))} × ${mm(dotsToMm(format.lengthDots))} mm`;
    case 'banner':
      return `Banner ${mm(dotsToMm(format.lengthDots))} × ${mm(dotsToMm(DEFAULT_PRINTABLE_WIDTH_DOTS, DEFAULT_DOTS_PER_MM))} mm`;
    case 'label': {
      const profile = profiles.find((candidate) => candidate.id === format.mediaProfileId);
      const noun = profile?.kind === 'die-cut' ? 'Sticker' : 'Label';
      return `${noun} ${mm(format.widthMm)}×${mm(format.heightMm)} mm`;
    }
  }
}

/** Just the size that can change, for tight spaces: "65 mm" (strip/banner length), "57×25 mm". */
export function formatSize(format: DocFormat): string {
  return format.kind === 'label'
    ? `${mm(format.widthMm)}×${mm(format.heightMm)} mm`
    : `${mm(dotsToMm(format.lengthDots))} mm`;
}

const STATUS_WORDS: Record<SaveStatus, string> = {
  saved: 'saved',
  saving: 'saving…',
  unsaved: 'unsaved changes',
  error: 'not saved',
};

export function saveStatusText(status: SaveStatus): string {
  return STATUS_WORDS[status];
}
