import { UnstyledButton } from '@mantine/core';
import { IconArrowsHorizontal, IconArrowsVertical } from '@tabler/icons-react';
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { dotsToMm } from '../../media/geometry';
import { SURFACES } from '../../theme';
import { draggedLengthDots, steppedLengthDots } from '../pageLength';
import { pageToScreen, type Viewport } from './viewport';

/** Room the fitted page leaves below itself for the tab (tab height plus gap). */
export const LENGTH_TAB_SPACE = 56;
const GAP = 10;
/** A pointer that moves less than this many pixels is a tap, not a drag. */
const DRAG_THRESHOLD_PX = 6;
const SHIFT_STEP_MM = 10;
const CONTENT_END_COLOUR = '#C2410C';
const CONTENT_END_OVERHANG = 14;

interface Drag {
  pointerId: number;
  start: { x: number; y: number };
  startDots: number;
  /** The length can not get shorter than this (the content's end, or the start length). */
  floorDots: number;
  moved: boolean;
}

function formatMm(dots: number): string {
  return `${String(Math.round(dotsToMm(dots) * 10) / 10)} mm`;
}

/**
 * A tab just past the end of a strip (below it) or a banner (below its right end) showing the
 * length. Dragging it along the strip changes the length in whole millimetres, never cutting
 * off content; tapping it opens the page settings.
 */
export function LengthTab({
  kind,
  page,
  viewport,
  belowDots = 0,
  measureContentEnd,
  onLengthChange,
  onDragStart,
  onDragEnd,
  onOpen,
}: {
  kind: 'strip' | 'banner';
  /** Page size in dots. */
  page: { width: number; height: number };
  viewport: Viewport;
  /** Paper drawn below the page (a banner's lower edge), which the tab must sit under. */
  belowDots?: number;
  /** Where the content ends along the strip, in dots, or `null` when the page is empty. */
  measureContentEnd: () => number | null;
  onLengthChange: (lengthDots: number) => void;
  /** A drag starts; everything until `onDragEnd` is one change. */
  onDragStart: () => void;
  onDragEnd: () => void;
  onOpen: () => void;
}) {
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const [contentEnd, setContentEnd] = useState<number | null>(null);
  const [active, setActive] = useState(false);

  const lengthDots = kind === 'strip' ? page.height : page.width;
  const length = formatMm(lengthDots);
  const bottomRight = pageToScreen(viewport, { x: page.width, y: page.height + belowDots });
  const left =
    kind === 'strip' ? pageToScreen(viewport, { x: page.width / 2, y: 0 }).x : bottomRight.x;
  const Icon = kind === 'strip' ? IconArrowsVertical : IconArrowsHorizontal;

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || drag.current !== null) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      pointerId: event.pointerId,
      start: { x: event.clientX, y: event.clientY },
      startDots: lengthDots,
      floorDots: 0,
      moved: false,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current;
    if (current?.pointerId !== event.pointerId) return;
    const delta =
      kind === 'strip' ? event.clientY - current.start.y : event.clientX - current.start.x;
    if (!current.moved) {
      if (Math.abs(delta) < DRAG_THRESHOLD_PX) return;
      current.moved = true;
      const end = measureContentEnd();
      // Content already past the end only stops the strip getting shorter than it is.
      current.floorDots = end === null ? 0 : Math.min(end, current.startDots);
      setContentEnd(end);
      setActive(true);
      onDragStart();
    }
    const next = draggedLengthDots(current.startDots, delta, viewport.scale, current.floorDots);
    if (next !== lengthDots) onLengthChange(next);
  };

  const finishDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current;
    if (current?.pointerId !== event.pointerId) return;
    drag.current = null;
    if (!current.moved) return;
    suppressClick.current = true;
    setActive(false);
    setContentEnd(null);
    onDragEnd();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const longer = kind === 'strip' ? 'ArrowDown' : 'ArrowRight';
    const shorter = kind === 'strip' ? 'ArrowUp' : 'ArrowLeft';
    if (event.key !== longer && event.key !== shorter) return;
    event.preventDefault();
    const step = (event.shiftKey ? SHIFT_STEP_MM : 1) * (event.key === longer ? 1 : -1);
    const end = measureContentEnd();
    const floor = end === null ? 0 : Math.min(end, lengthDots);
    const next = steppedLengthDots(lengthDots, step, floor);
    if (next !== lengthDots) onLengthChange(next);
  };

  const showContentEnd = active && contentEnd !== null && contentEnd > 0;
  const contentEndStart = pageToScreen(
    viewport,
    kind === 'strip' ? { x: 0, y: contentEnd ?? 0 } : { x: contentEnd ?? 0, y: 0 },
  );

  return (
    <>
      {showContentEnd && (
        <div
          data-testid="content-end"
          aria-hidden
          style={{
            position: 'absolute',
            pointerEvents: 'none',
            ...(kind === 'strip'
              ? {
                  left: contentEndStart.x - CONTENT_END_OVERHANG,
                  top: contentEndStart.y,
                  width: page.width * viewport.scale + 2 * CONTENT_END_OVERHANG,
                  borderTop: `1.5px dashed ${CONTENT_END_COLOUR}`,
                }
              : {
                  left: contentEndStart.x,
                  top: contentEndStart.y - CONTENT_END_OVERHANG,
                  height: page.height * viewport.scale + 2 * CONTENT_END_OVERHANG,
                  borderLeft: `1.5px dashed ${CONTENT_END_COLOUR}`,
                }),
          }}
        >
          <span
            style={{
              position: 'absolute',
              ...(kind === 'strip' ? { right: 0, bottom: 2 } : { right: 4, top: 0 }),
              padding: '0 4px',
              borderRadius: 3,
              background: SURFACES.card,
              color: CONTENT_END_COLOUR,
              fontFamily: 'var(--mantine-font-family-monospace)',
              fontSize: 10,
              whiteSpace: 'nowrap',
            }}
          >
            content ends {formatMm(contentEnd)}
          </span>
        </div>
      )}
      <UnstyledButton
        aria-label={`Length ${length}. Drag to change, or tap for page settings`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onKeyDown={handleKeyDown}
        onClick={() => {
          if (suppressClick.current) {
            suppressClick.current = false;
            return;
          }
          onOpen();
        }}
        style={{
          position: 'absolute',
          left,
          top: bottomRight.y + GAP,
          transform: `${kind === 'strip' ? 'translateX(-50%)' : 'translateX(-100%)'}${active ? ' scale(1.06)' : ''}`,
          transformOrigin: kind === 'strip' ? 'center' : 'right center',
          minHeight: 40,
          padding: '0 14px 0 8px',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          background: active ? SURFACES.selection : SURFACES.card,
          border: `1.5px solid ${SURFACES.selection}`,
          borderRadius: 20,
          boxShadow: active ? '0 6px 18px rgba(45,75,224,0.35)' : '0 2px 8px rgba(45,75,224,0.15)',
          color: active ? '#FFFFFF' : '#1F37B0',
          cursor: kind === 'strip' ? 'ns-resize' : 'ew-resize',
          touchAction: 'none',
          userSelect: 'none',
          fontFamily: 'var(--mantine-font-family-monospace)',
          fontSize: 13,
          fontWeight: 500,
          whiteSpace: 'nowrap',
        }}
      >
        <Grip kind={kind} />
        <Icon size={16} aria-hidden />
        {length}
      </UnstyledButton>
    </>
  );
}

/** Six dots that say the tab can be dragged: two columns for a strip, three for a banner. */
function Grip({ kind }: { kind: 'strip' | 'banner' }) {
  return (
    <span
      aria-hidden
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${kind === 'strip' ? '2' : '3'}, 3px)`,
        gap: 3,
        padding: '0 2px',
      }}
    >
      {Array.from({ length: 6 }, (_, index) => (
        <span
          key={index}
          style={{
            width: 3,
            height: 3,
            borderRadius: '50%',
            background: 'currentColor',
            opacity: 0.55,
          }}
        />
      ))}
    </span>
  );
}
