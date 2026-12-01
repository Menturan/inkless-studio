import type Konva from 'konva';
import { useLayoutEffect, useRef, useState } from 'react';
import { Label, Tag, Text, Transformer } from 'react-konva';
import type { DocElement } from '../../document/schema';
import { SURFACES } from '../../theme';
import { useEditorStoreApi } from '../state/useEditor';
import { normalizeRotation } from './rotation';

const ROTATION_SNAPS = [0, 45, 90, 135, 180, 225, 270, 315];
const MIN_SIZE_PX = 8;
const MIN_TEXT_WIDTH = 8;
const MIN_FONT_SIZE = 4;
const MAX_FONT_SIZE = 2_000;

const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
const SIDES = ['middle-left', 'middle-right'];

function anchorsFor(element: DocElement): string[] {
  switch (element.type) {
    case 'text':
      return [...CORNERS, ...SIDES];
    case 'image':
    case 'qr':
    case 'symbol':
      return CORNERS;
    default:
      return [...CORNERS, ...SIDES, 'top-center', 'bottom-center'];
  }
}

interface Badge {
  x: number;
  y: number;
  text: string;
}

/**
 * Handles around the selected element (not for lines, which have endpoint handles). Corner
 * handles scale; for text they change the font size and the side handles the wrap width.
 * A whole drag of a handle is one undo step.
 */
export function SelectionTransformer({
  element,
  dotsPerMm,
}: {
  element: DocElement;
  dotsPerMm: number;
}) {
  const store = useEditorStoreApi();
  const transformerRef = useRef<Konva.Transformer>(null);
  const anchorRef = useRef<string | null>(null);
  const [badge, setBadge] = useState<Badge | null>(null);

  // Runs after every render so the handles follow edits made in the properties panel.
  useLayoutEffect(() => {
    const transformer = transformerRef.current;
    if (transformer === null) return;
    const node = transformer
      .getStage()
      ?.findOne((candidate: Konva.Node) => candidate.id() === element.id);
    transformer.nodes(node ? [node] : []);
    transformer.forceUpdate();
    transformer.getLayer()?.batchDraw();
  });

  const current = (): DocElement | undefined =>
    store.getState().content.elements.find((candidate) => candidate.id === element.id);

  const showBadge = (transformer: Konva.Transformer, node: Konva.Node) => {
    const box = node.getClientRect({ skipTransform: true });
    const rect = transformer.getClientRect();
    const widthMm = (box.width * Math.abs(node.scaleX())) / dotsPerMm;
    const heightMm = (box.height * Math.abs(node.scaleY())) / dotsPerMm;
    setBadge({
      x: rect.x,
      y: rect.y - 28,
      text: `${widthMm.toFixed(1)} × ${heightMm.toFixed(1)} mm`,
    });
  };

  const handleTransform = () => {
    const transformer = transformerRef.current;
    const node = transformer?.nodes()[0];
    const live = current();
    if (!transformer || !node || !live) return;
    if (live.type === 'text' && anchorRef.current !== null && SIDES.includes(anchorRef.current)) {
      // Side handles change the wrap width, not the scale: apply it live.
      const width = Math.max(MIN_TEXT_WIDTH, Math.round(live.width * node.scaleX()));
      node.scale({ x: 1, y: 1 });
      store.getState().updateElement(live.id, {
        width,
        x: Math.round(node.x()),
        y: Math.round(node.y()),
      });
    }
    showBadge(transformer, node);
  };

  const handleTransformEnd = () => {
    const node = transformerRef.current?.nodes()[0];
    const live = current();
    const anchor = anchorRef.current;
    anchorRef.current = null;
    setBadge(null);
    if (!node || !live) {
      store.getState().endGesture();
      return;
    }
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();
    node.scale({ x: 1, y: 1 });
    const placement = {
      x: Math.round(node.x()),
      y: Math.round(node.y()),
      rotation: normalizeRotation(node.rotation()),
    };
    const { updateElement } = store.getState();
    switch (live.type) {
      case 'text':
        if (anchor !== null && CORNERS.includes(anchor)) {
          updateElement(live.id, {
            ...placement,
            fontSize: Math.min(
              MAX_FONT_SIZE,
              Math.max(MIN_FONT_SIZE, Math.round(live.fontSize * scaleX)),
            ),
            width: Math.max(MIN_TEXT_WIDTH, Math.round(live.width * scaleX)),
          });
        } else {
          updateElement(live.id, placement);
        }
        break;
      case 'qr':
      case 'symbol':
        updateElement(live.id, {
          ...placement,
          size: Math.max(MIN_SIZE_PX, Math.round(live.size * scaleX)),
        });
        break;
      case 'image':
      case 'shape':
        updateElement(live.id, {
          ...placement,
          width: Math.max(1, Math.round(live.width * scaleX)),
          height: Math.max(1, Math.round(live.height * scaleY)),
        });
        break;
      case 'line':
        updateElement(live.id, placement);
        break;
    }
    store.getState().endGesture();
  };

  return (
    <>
      <Transformer
        ref={transformerRef}
        enabledAnchors={anchorsFor(element)}
        rotationSnaps={ROTATION_SNAPS}
        rotateAnchorOffset={26}
        keepRatio
        flipEnabled={false}
        anchorSize={14}
        anchorCornerRadius={4}
        anchorStroke={SURFACES.selection}
        anchorFill="#FFFFFF"
        anchorStrokeWidth={1.5}
        borderStroke={SURFACES.selection}
        borderStrokeWidth={1.5}
        boundBoxFunc={(previous, next) =>
          next.width < MIN_SIZE_PX || next.height < MIN_SIZE_PX ? previous : next
        }
        onTransformStart={() => {
          anchorRef.current = transformerRef.current?.getActiveAnchor() ?? null;
          store.getState().beginGesture();
        }}
        onTransform={handleTransform}
        onTransformEnd={handleTransformEnd}
      />
      {badge && (
        <Label x={badge.x} y={badge.y} listening={false}>
          <Tag fill={SURFACES.selection} cornerRadius={4} />
          <Text
            text={badge.text}
            fontFamily="IBM Plex Mono"
            fontSize={11}
            fill="#FFFFFF"
            padding={5}
          />
        </Label>
      )}
    </>
  );
}
