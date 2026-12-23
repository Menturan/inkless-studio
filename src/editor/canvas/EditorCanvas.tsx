import { notifications } from '@mantine/notifications';
import { useGesture } from '@use-gesture/react';
import type Konva from 'konva';
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type Ref,
} from 'react';
import { Group, Layer, Stage } from 'react-konva';
import { emojiCandidates } from '../../fonts/emojiText';
import { ensureFontsLoaded } from '../../fonts/load';
import {
  DEFAULT_DOTS_PER_MM,
  DEFAULT_PRINTABLE_WIDTH_DOTS,
  pageSizeDots,
  paperEdgeDots,
  printableBand,
} from '../../media/geometry';
import { updateSettings, useSettings } from '../../storage';
import { useContainerSize } from '../hooks/useContainerSize';
import { useActiveCalibration } from '../hooks/useActiveCalibration';
import { useStripPaper } from '../hooks/useStripPaper';
import { type Box } from '../state/elementOps';
import { useEditor, useEditorStoreApi } from '../state/useEditor';
import { ElementNode, type ElementNodeHandlers } from './ElementNode';
import { LengthTab, LENGTH_TAB_SPACE } from './LengthTab';
import { LineHandles } from './LineHandles';
import { PageBackdrop } from './PageBackdrop';
import { PageGuides } from './PageGuides';
import { PaperEdges } from './PaperEdges';
import { PaperImage } from './PaperImage';
import { PaperWidthMark } from './PaperWidthMark';
import { Ruler } from './Ruler';
import { SelectionTransformer } from './SelectionTransformer';
import { snapBox, SNAP_THRESHOLD_PX, type SnapGuide } from './snapping';
import { fitViewport, screenToPage, zoomAt, type Viewport } from './viewport';
import { ZoomControls } from './ZoomControls';
import { ScreenMatchSheet } from '../../features/screen/ScreenMatchSheet';
import { actualSizeScale, isActualSize } from '../../features/screen/screenScale';

const THUMBNAIL_LONG_SIDE = 256;
/** Zoom per click on the + / − buttons. */
const ZOOM_STEP = 1.25;

export interface CanvasHandle {
  /** A small PNG of the page as drawn (design or paper view), or `null` if it cannot be made. */
  captureThumbnail: () => Promise<Blob | null>;
  /** Right and bottom extent of the visible elements in page dots, or `null` when none. */
  measureContent: () => { right: number; bottom: number } | null;
  /** Real bounds of an element on the page in dots (text height is not stored). */
  measureElement: (id: string) => Box | null;
}

export function EditorCanvas({
  ref,
  onEmptyTap,
  onOpenPage,
  onEditText,
  onPressChange,
  bottomInset = 0,
  refitKey,
}: {
  ref?: Ref<CanvasHandle>;
  /** Pixels at the bottom the page must stay clear of (the phone layout's zoom controls). */
  bottomInset?: number;
  /** When this changes the canvas drops a zoom the user chose and fits the page again. */
  refitKey?: unknown;
  /** The user tapped empty canvas with nothing selected (the editor shows the page panel). */
  onEmptyTap?: () => void;
  /** The user tapped the length tab of a strip or banner (the editor shows the page panel). */
  onOpenPage?: () => void;
  /** The user double-tapped a text (must be stable). */
  onEditText?: () => void;
  /** A finger or the mouse button went down on an element or a handle, or was lifted again. */
  onPressChange?: (pressed: boolean) => void;
}) {
  const store = useEditorStoreApi();
  const content = useEditor((state) => state.content);
  const selection = useEditor((state) => state.selection);
  const viewMode = useEditor((state) => state.viewMode);
  const settings = useSettings();
  const calibration = useActiveCalibration(content);
  const containerRef = useRef<HTMLDivElement>(null);
  const { width, height } = useContainerSize(containerRef);

  const page = useMemo(() => pageSizeDots(content.format), [content.format]);
  const band = useMemo(
    () =>
      content.format.kind === 'label'
        ? printableBand(
            content.format.widthMm,
            calibration,
            DEFAULT_DOTS_PER_MM,
            DEFAULT_PRINTABLE_WIDTH_DOTS,
          )
        : null,
    [content.format, calibration],
  );
  const bandForSnap = useMemo(
    () => (band === null ? null : { left: band.leftDots, width: band.widthDots }),
    [band],
  );

  // A viewport the user chose; until then the page is fitted to the available space.
  const [chosenWithKey, setChosenWithKey] = useState<{ viewport: Viewport; key: unknown } | null>(
    null,
  );
  const chosen =
    chosenWithKey !== null && chosenWithKey.key === refitKey ? chosenWithKey.viewport : null;
  const setChosen = (next: Viewport | null) => {
    setChosenWithKey(next === null ? null : { viewport: next, key: refitKey });
  };
  // A strip or banner keeps room below the page for its length tab.
  const lengthKind = content.format.kind === 'label' ? null : content.format.kind;
  const fitInset = bottomInset + (lengthKind === null ? 0 : LENGTH_TAB_SPACE);
  const stripPaper = useStripPaper();
  const edgeDots = lengthKind === null ? 0 : paperEdgeDots(stripPaper?.widthMm ?? 0);
  // The paper edges lie beside a strip and above and below a banner (designed lengthways).
  const fitMargin = useMemo(
    () => ({
      x: lengthKind === 'strip' ? edgeDots : 0,
      y: lengthKind === 'banner' ? edgeDots : 0,
    }),
    [lengthKind, edgeDots],
  );
  const fitted = useMemo(
    () => fitViewport({ width, height }, page, fitInset, fitMargin),
    [width, height, page, fitInset, fitMargin],
  );
  // While the length tab is dragged the view holds still, so the page end follows the finger.
  const [dragViewport, setDragViewport] = useState<Viewport | null>(null);
  // The same while an element or handle is pressed: a panel that closes because of the press
  // changes the canvas' size, and the page must not move under the finger.
  const [pressViewport, setPressViewport] = useState<Viewport | null>(null);
  const viewport = dragViewport ?? pressViewport ?? chosen ?? fitted;
  const viewportRef = useRef(viewport);
  const [guides, setGuides] = useState<SnapGuide[]>([]);
  const stageRef = useRef<Konva.Stage>(null);
  const worldRef = useRef<Konva.Group>(null);
  const overlayRef = useRef<Konva.Layer>(null);
  const dragOthers = useRef<Box[]>([]);
  const panning = useRef(false);
  const pinching = useRef(false);
  const pressed = useRef(false);
  /** The element being dragged and where it was when the drag began. */
  const dragOrigin = useRef<{ node: Konva.Node; x: number; y: number } | null>(null);
  const pinchAnchor = useRef({ x: 0, y: 0 });
  const snapRef = useRef({ enabled: true, scale: 1, band: bandForSnap, page });

  useEffect(() => {
    viewportRef.current = viewport;
    snapRef.current = {
      enabled: settings?.snapToGuides ?? true,
      scale: viewport.scale,
      band: bandForSnap,
      page,
    };
    store.getState().setZoom(viewport.scale);
  }, [viewport, settings?.snapToGuides, bandForSnap, page, store]);

  // Canvas text does not wait for web fonts: draw it again once they are loaded.
  const [fontEpoch, setFontEpoch] = useState(0);
  const fontsKey = useMemo(() => {
    const used = new Set<string>(['IBM Plex Mono']);
    const texts: string[] = [];
    for (const element of content.elements) {
      if (element.type !== 'text') continue;
      used.add(`${element.fontStyle}|${element.fontFamily}`);
      texts.push(element.text);
    }
    // A newly typed emoji needs its subset of the emoji font, so it is part of the key.
    return `${[...used].sort().join(';')}|${emojiCandidates(texts)}`;
  }, [content.elements]);
  useEffect(() => {
    const families: string[] = [];
    const styles = new Set<'normal' | 'bold' | 'italic' | 'bold italic'>(['normal']);
    const texts: string[] = [];
    for (const element of store.getState().content.elements) {
      if (element.type !== 'text') continue;
      texts.push(element.text);
      families.push(element.fontFamily);
      styles.add(element.fontStyle);
    }
    ensureFontsLoaded([...families, 'IBM Plex Mono'], [...styles], emojiCandidates(texts))
      .then(() => {
        setFontEpoch((epoch) => epoch + 1);
      })
      .catch((error: unknown) => {
        console.error(error);
      });
  }, [fontsKey, store]);

  // Right and bottom extent of the visible elements in page dots, or `null` when none.
  const measureContent = useCallback((): { right: number; bottom: number } | null => {
    const world = worldRef.current;
    if (world === null) return null;
    let right = 0;
    let bottom = 0;
    let any = false;
    for (const element of store.getState().content.elements) {
      if (element.hidden) continue;
      const node = world.findOne((candidate: Konva.Node) => candidate.id() === element.id);
      if (!node) continue;
      const box = node.getClientRect({ relativeTo: world, skipShadow: true });
      right = Math.max(right, box.x + box.width);
      bottom = Math.max(bottom, box.y + box.height);
      any = true;
    }
    return any ? { right, bottom } : null;
  }, [store]);

  useImperativeHandle(
    ref,
    (): CanvasHandle => ({
      captureThumbnail: async () => {
        const stage = stageRef.current;
        if (stage === null) return null;
        const current = viewportRef.current;
        const longest = Math.max(page.width, page.height) * current.scale;
        // Handles and guides live in other layers; hide them for the picture.
        const overlay = overlayRef.current;
        overlay?.hide();
        try {
          return await stage.toBlob({
            x: current.x,
            y: current.y,
            width: page.width * current.scale,
            height: page.height * current.scale,
            pixelRatio: THUMBNAIL_LONG_SIDE / longest,
            mimeType: 'image/png',
          });
        } finally {
          overlay?.show();
        }
      },
      measureContent,
      measureElement: (id) => {
        const world = worldRef.current;
        const node = world?.findOne((candidate: Konva.Node) => candidate.id() === id);
        if (!world || !node) return null;
        const box = node.getClientRect({ relativeTo: world, skipShadow: true });
        return { x: box.x, y: box.y, width: box.width, height: box.height };
      },
    }),
    [page, measureContent],
  );

  const handlers = useMemo<ElementNodeHandlers>(
    () => ({
      onSelect: (id) => {
        const { selection: current, select } = store.getState();
        if (current.length !== 1 || current[0] !== id) select([id]);
      },
      onDragStart: (id, node) => {
        // Two fingers zoom; the one that is on an element does not move it as well.
        if (pinching.current) {
          node.stopDrag();
          return;
        }
        dragOrigin.current = { node, x: node.x(), y: node.y() };
        const world = worldRef.current;
        if (world === null) return;
        const others: Box[] = [];
        for (const element of store.getState().content.elements) {
          if (element.id === id || element.hidden) continue;
          const node = world.findOne((candidate: Konva.Node) => candidate.id() === element.id);
          if (!node) continue;
          const box = node.getClientRect({ relativeTo: world, skipShadow: true });
          others.push({ x: box.x, y: box.y, width: box.width, height: box.height });
        }
        dragOthers.current = others;
      },
      onDragMove: (_id, node) => {
        const world = worldRef.current;
        if (world === null) return;
        const box = node.getClientRect({ relativeTo: world, skipShadow: true });
        const snap = snapRef.current;
        const result = snapBox(box, {
          enabled: snap.enabled,
          thresholdDots: SNAP_THRESHOLD_PX / snap.scale,
          page: snap.page,
          band: snap.band,
          others: dragOthers.current,
        });
        if (result.dx !== 0 || result.dy !== 0) {
          node.position({ x: node.x() + result.dx, y: node.y() + result.dy });
        }
        setGuides(result.guides);
      },
      onDragEnd: (id, node) => {
        dragOrigin.current = null;
        setGuides([]);
        const live = store.getState().content.elements.find((element) => element.id === id);
        const x = Math.round(node.x());
        const y = Math.round(node.y());
        if (live && (live.x !== x || live.y !== y)) store.getState().updateElement(id, { x, y });
      },
      onActivate: (id) => {
        const live = store.getState().content.elements.find((element) => element.id === id);
        if (live?.type !== 'text') return;
        store.getState().requestTextFocus();
        onEditText?.();
      },
    }),
    [store, onEditText],
  );

  const choose = (next: Viewport) => {
    setPressViewport(null);
    setChosen(next);
  };
  const zoomBy = (factor: number) => {
    choose(zoomAt(viewportRef.current, factor, { x: width / 2, y: height / 2 }));
  };
  // Actual size needs this screen's pixels per millimetre ("Match your screen", once per device).
  const screenPxPerMm = settings?.screenPxPerMm ?? null;
  const [matchOpen, setMatchOpen] = useState(false);
  const showActualSize = (pxPerMm: number) => {
    zoomBy(actualSizeScale(pxPerMm) / viewportRef.current.scale);
  };

  const release = useEffectEvent(() => {
    if (!pressed.current) return;
    pressed.current = false;
    setPressViewport(null);
    onPressChange?.(false);
  });
  useEffect(() => {
    const onUp = () => {
      release();
    };
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  useGesture(
    {
      onDrag: ({ event, tap, pinching: zooming, delta }) => {
        if (zooming || !panning.current) return;
        // Only set when the pointer is lifted (`last` stays unset for a pointer that never moved).
        if (tap) {
          // The browser would send a click after the touch, to whatever the tap has put under the
          // finger by then (the page settings). Without it, a focused field must be left by hand.
          if (event.cancelable) event.preventDefault();
          if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
          const { selection: current, select } = store.getState();
          if (current.length > 0) select([]);
          else onEmptyTap?.();
          return;
        }
        if (delta[0] === 0 && delta[1] === 0) return;
        const current = viewportRef.current;
        choose({ ...current, x: current.x + delta[0], y: current.y + delta[1] });
      },
      onPinch: ({ first, last, offset: [scale], origin }) => {
        pinching.current = !last;
        const dragged = dragOrigin.current;
        if (first && dragged !== null) {
          dragged.node.position({ x: dragged.x, y: dragged.y });
          dragged.node.stopDrag();
        }
        const bounds = containerRef.current?.getBoundingClientRect();
        if (bounds === undefined) return;
        const anchor = { x: origin[0] - bounds.left, y: origin[1] - bounds.top };
        // The page point under the fingers when the pinch began stays under them.
        if (first) pinchAnchor.current = screenToPage(viewportRef.current, anchor);
        const start = pinchAnchor.current;
        choose({ scale, x: anchor.x - start.x * scale, y: anchor.y - start.y * scale });
      },
      onWheel: ({ event, delta: [, dy], ctrlKey, metaKey }) => {
        // Ctrl + wheel and trackpad pinch arrive through onPinch.
        if (ctrlKey) return;
        const bounds = containerRef.current?.getBoundingClientRect();
        if (bounds === undefined) return;
        const current = viewportRef.current;
        if (metaKey) {
          event.preventDefault();
          const anchor = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
          choose(zoomAt(current, Math.exp(-dy * 0.0025), anchor));
          return;
        }
        choose({ ...current, y: current.y - dy });
      },
    },
    {
      target: containerRef,
      eventOptions: { passive: false },
      drag: { filterTaps: true, pointer: { touch: true } },
      pinch: {
        from: () => [viewportRef.current.scale, 0],
        scaleBounds: { min: 0.1, max: 8 },
        rubberband: false,
      },
    },
  );

  const selected =
    selection.length === 1 ? content.elements.find((e) => e.id === selection[0]) : undefined;
  const showHandles =
    viewMode === 'design' && selected !== undefined && !selected.locked && !selected.hidden;

  return (
    // The zoom controls and the length tab sit outside the gesture area: on touch screens the
    // gesture handler takes the touches, so buttons inside it never got their tap.
    <div
      style={{
        position: 'relative',
        flexGrow: 1,
        minHeight: 0,
        display: 'flex',
        overflow: 'hidden',
      }}
    >
      <div
        ref={containerRef}
        data-testid="editor-canvas"
        // Whether a drag pans is decided where the pointer goes down, before Konva moves anything:
        // the hit canvas is redrawn a frame later, so testing at the first drag position missed
        // a node that was already following the pointer, and the view panned along with it.
        onPointerDownCapture={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          const hit = stageRef.current?.getIntersection({
            x: event.clientX - bounds.left,
            y: event.clientY - bounds.top,
          });
          panning.current = !hit;
          if (hit) {
            pressed.current = true;
            setPressViewport(viewport);
            onPressChange?.(true);
          }
        }}
        style={{
          position: 'relative',
          flexGrow: 1,
          minHeight: 0,
          overflow: 'hidden',
          touchAction: 'none',
        }}
      >
        {width > 0 && height > 0 && (
          <Stage ref={stageRef} width={width} height={height}>
            <Layer listening={viewMode === 'design'} imageSmoothingEnabled={viewport.scale < 1}>
              <Group
                ref={worldRef}
                x={viewport.x}
                y={viewport.y}
                scaleX={viewport.scale}
                scaleY={viewport.scale}
              >
                {lengthKind !== null && (
                  <PaperEdges kind={lengthKind} page={page} edgeDots={edgeDots} />
                )}
                <PageBackdrop
                  format={content.format}
                  width={page.width}
                  height={page.height}
                  dotsPerMm={DEFAULT_DOTS_PER_MM}
                />
                {content.elements
                  .filter((element) => !element.hidden)
                  .map((element) => (
                    <ElementNode
                      key={
                        element.type === 'text' ? `${element.id}:${String(fontEpoch)}` : element.id
                      }
                      element={element}
                      handlers={handlers}
                    />
                  ))}
                {viewMode === 'paper' && <PaperImage content={content} calibration={calibration} />}
              </Group>
            </Layer>
            <Ruler viewport={viewport} pageWidthDots={page.width} dotsPerMm={DEFAULT_DOTS_PER_MM} />
            {lengthKind === 'strip' && stripPaper !== undefined && (
              <PaperWidthMark
                viewport={viewport}
                pageWidthDots={page.width}
                paperWidthMm={stripPaper.widthMm}
                dotsPerMm={DEFAULT_DOTS_PER_MM}
              />
            )}
            <PageGuides viewport={viewport} page={page} band={bandForSnap} guides={guides} />
            <Layer ref={overlayRef}>
              {showHandles &&
                (selected.type === 'line' ? (
                  <LineHandles element={selected} viewport={viewport} />
                ) : (
                  <SelectionTransformer element={selected} dotsPerMm={DEFAULT_DOTS_PER_MM} />
                ))}
            </Layer>
          </Stage>
        )}
      </div>
      <ZoomControls
        zoom={viewport.scale}
        onZoomIn={() => {
          zoomBy(ZOOM_STEP);
        }}
        onZoomOut={() => {
          zoomBy(1 / ZOOM_STEP);
        }}
        onFit={() => {
          setChosen(null);
        }}
        actualSize={isActualSize(viewport.scale, screenPxPerMm)}
        onActualSize={() => {
          if (screenPxPerMm === null) setMatchOpen(true);
          else showActualSize(screenPxPerMm);
        }}
      />
      <ScreenMatchSheet
        opened={matchOpen}
        pxPerMm={screenPxPerMm}
        saveLabel="Save and show 1:1"
        onClose={() => {
          setMatchOpen(false);
        }}
        onSave={(pxPerMm) => {
          setMatchOpen(false);
          showActualSize(pxPerMm);
          updateSettings({ screenPxPerMm: pxPerMm }).catch((error: unknown) => {
            console.error(error);
            notifications.show({
              color: 'red',
              title: 'That did not work',
              message: 'The screen size could not be saved. Try again.',
            });
          });
        }}
      />
      {lengthKind !== null && width > 0 && (
        <LengthTab
          kind={lengthKind}
          page={page}
          viewport={viewport}
          belowDots={lengthKind === 'banner' ? edgeDots : 0}
          measureContentEnd={() => {
            const extent = measureContent();
            if (extent === null) return null;
            return lengthKind === 'strip' ? extent.bottom : extent.right;
          }}
          onLengthChange={(lengthDots) => {
            store.getState().setFormat({ kind: lengthKind, lengthDots });
          }}
          onDragStart={() => {
            setDragViewport(viewport);
            store.getState().beginGesture();
          }}
          onDragEnd={() => {
            store.getState().endGesture();
            setDragViewport(null);
          }}
          onOpen={() => {
            store.getState().select([]);
            onOpenPage?.();
          }}
        />
      )}
    </div>
  );
}
