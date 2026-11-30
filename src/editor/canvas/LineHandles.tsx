import { Circle } from 'react-konva';
import type { LineElement } from '../../document/schema';
import { SURFACES } from '../../theme';
import { useEditorStoreApi } from '../state/useEditor';
import { pageToScreen, screenToPage, type Viewport } from './viewport';

type End = 'start' | 'end';

/** Where the end point of a (possibly rotated) line lies on the page. */
function endPoint(element: LineElement) {
  const radians = (element.rotation * Math.PI) / 180;
  return {
    x: element.x + element.dx * Math.cos(radians) - element.dy * Math.sin(radians),
    y: element.y + element.dx * Math.sin(radians) + element.dy * Math.cos(radians),
  };
}

/** Two endpoint handles for the selected line; dragging one is one undo step. */
export function LineHandles({ element, viewport }: { element: LineElement; viewport: Viewport }) {
  const store = useEditorStoreApi();
  const start = { x: element.x, y: element.y };
  const end = endPoint(element);

  const move = (which: End, screen: { x: number; y: number }) => {
    const live = store.getState().content.elements.find((candidate) => candidate.id === element.id);
    if (live?.type !== 'line') return;
    const point = screenToPage(viewport, screen);
    const x = Math.round(point.x);
    const y = Math.round(point.y);
    const fixed = which === 'start' ? endPoint(live) : { x: live.x, y: live.y };
    // Moving an end flattens the rotation into the end points.
    store.getState().updateElement(
      live.id,
      which === 'start'
        ? { x, y, dx: Math.round(fixed.x) - x, dy: Math.round(fixed.y) - y, rotation: 0 }
        : {
            x: Math.round(fixed.x),
            y: Math.round(fixed.y),
            dx: x - Math.round(fixed.x),
            dy: y - Math.round(fixed.y),
            rotation: 0,
          },
    );
  };

  const handle = (which: End, point: { x: number; y: number }) => {
    const screen = pageToScreen(viewport, point);
    return (
      <Circle
        key={which}
        x={screen.x}
        y={screen.y}
        radius={8}
        fill="#FFFFFF"
        stroke={SURFACES.selection}
        strokeWidth={2}
        hitStrokeWidth={24}
        draggable
        onDragStart={() => {
          store.getState().beginGesture();
        }}
        onDragMove={(event) => {
          move(which, { x: event.target.x(), y: event.target.y() });
        }}
        onDragEnd={() => {
          store.getState().endGesture();
        }}
      />
    );
  };

  return (
    <>
      {handle('start', start)}
      {handle('end', end)}
    </>
  );
}
