import { UnstyledButton } from '@mantine/core';
import { IconArrowsHorizontal, IconArrowsVertical } from '@tabler/icons-react';
import { dotsToMm } from '../../media/geometry';
import { SURFACES } from '../../theme';
import { pageToScreen, type Viewport } from './viewport';

/** Room the fitted page leaves below itself for the tab (tab height plus gap). */
export const LENGTH_TAB_SPACE = 56;
const GAP = 10;

/**
 * A tab just past the end of a strip (below it) or a banner (below its right end) showing the
 * length; tapping it opens the page settings.
 */
export function LengthTab({
  kind,
  page,
  viewport,
  belowDots = 0,
  onOpen,
}: {
  kind: 'strip' | 'banner';
  /** Page size in dots. */
  page: { width: number; height: number };
  viewport: Viewport;
  /** Paper drawn below the page (a banner's lower edge), which the tab must sit under. */
  belowDots?: number;
  onOpen: () => void;
}) {
  const lengthDots = kind === 'strip' ? page.height : page.width;
  const length = `${String(Math.round(dotsToMm(lengthDots) * 10) / 10)} mm`;
  const bottomRight = pageToScreen(viewport, { x: page.width, y: page.height + belowDots });
  const left =
    kind === 'strip' ? pageToScreen(viewport, { x: page.width / 2, y: 0 }).x : bottomRight.x;
  const Icon = kind === 'strip' ? IconArrowsVertical : IconArrowsHorizontal;
  return (
    <UnstyledButton
      aria-label={`Length ${length}, change`}
      onClick={onOpen}
      style={{
        position: 'absolute',
        left,
        top: bottomRight.y + GAP,
        transform: kind === 'strip' ? 'translateX(-50%)' : 'translateX(-100%)',
        minHeight: 40,
        padding: '0 14px 0 10px',
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        background: SURFACES.card,
        border: `1.5px solid ${SURFACES.selection}`,
        borderRadius: 20,
        boxShadow: '0 2px 8px rgba(45,75,224,0.15)',
        color: '#1F37B0',
        fontFamily: 'var(--mantine-font-family-monospace)',
        fontSize: 13,
        fontWeight: 500,
        whiteSpace: 'nowrap',
      }}
    >
      <Icon size={18} aria-hidden />
      {length}
    </UnstyledButton>
  );
}
