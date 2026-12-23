import { ActionIcon, Drawer, ScrollArea, Stack, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconX } from '@tabler/icons-react';
import { useCallback, useState, type RefObject } from 'react';
import { isActualSize } from '../features/screen/screenScale';
import { SymbolPicker } from '../features/symbols/SymbolPicker';
import { useSettings } from '../storage';
import { SURFACES } from '../theme';
import { DESKTOP_QUERY } from './desktopQuery';
import { EditorCanvas, type CanvasHandle } from './canvas/EditorCanvas';
import { useEditorShortcuts } from './hooks/useEditorShortcuts';
import { useEditor, useEditorStoreApi } from './state/useEditor';
import { EditorHeader } from './ui/EditorHeader';
import { LayersList } from './ui/LayersList';
import { PropertiesPanel } from './ui/panels/PropertiesPanel';
import { SelectionBar } from './ui/SelectionBar';
import { ToolBar } from './ui/ToolBar';
import { useSelectedElement } from './ui/useSelected';
import { useToolActions } from './ui/useToolActions';
import { ViewToggle } from './ui/ViewToggle';

/** Room the zoom controls take at the canvas' bottom edge on a phone (group height plus margin). */
const ZOOM_CONTROLS_SPACE = 68;

const SIDE_PANEL_BORDER = `1px solid ${SURFACES.line}`;

interface EditorShellProps {
  canvasRef: RefObject<CanvasHandle | null>;
  onBack: () => void;
  onPrint: () => void;
}

/** The editor screen: mobile (bottom sheet and tool bar) or desktop (side panels). */
export function EditorShell({ canvasRef, onBack, onPrint }: EditorShellProps) {
  const store = useEditorStoreApi();
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const zoom = useEditor((state) => state.zoom);
  const settings = useSettings();
  const selected = useSelectedElement();
  const viewMode = useEditor((state) => state.viewMode);
  const [pageOpen, setPageOpen] = useState(false);
  // On a phone a selected element shows only a small bar; its properties open when asked for.
  const [editing, setEditing] = useState(false);
  const [pressed, setPressed] = useState(false);
  const startEditing = useCallback(() => {
    setEditing(true);
  }, []);
  const actions = useToolActions(startEditing);
  // The sheet shows one thing at a time and never comes back by itself for the next selection.
  if (pageOpen && selected !== undefined) setPageOpen(false);
  if (editing && selected === undefined) setEditing(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [symbolsOpen, setSymbolsOpen] = useState(false);
  useEditorShortcuts();
  const measureElement = (id: string) => canvasRef.current?.measureElement(id) ?? null;
  const measureContent = () => canvasRef.current?.measureContent() ?? null;
  /** Shows the page settings: the side panel on desktop, the sheet on a phone. */
  const openPage = () => {
    store.getState().select([]);
    setPageOpen(true);
  };

  // On a phone the properties sheet takes the lower part of the screen: the canvas shrinks above
  // it and fits the page again, keeping clear of the zoom controls at its bottom edge.
  const sheetOpen = !desktop && (selected === undefined ? pageOpen : editing);
  const canvas = (
    <EditorCanvas
      ref={canvasRef}
      bottomInset={desktop ? 0 : ZOOM_CONTROLS_SPACE}
      refitKey={sheetOpen}
      onEmptyTap={() => {
        setPageOpen(true);
      }}
      onOpenPage={openPage}
      onEditText={startEditing}
      onPressChange={setPressed}
    />
  );
  const properties = (
    <PropertiesPanel
      element={selected}
      measureElement={measureElement}
      measureContent={measureContent}
    />
  );

  const picker = (
    <SymbolPicker
      opened={symbolsOpen}
      variant={desktop ? 'panel' : 'sheet'}
      onClose={() => {
        setSymbolsOpen(false);
      }}
      onPickIcon={(drawing) => {
        actions.addSymbol(drawing);
        setSymbolsOpen(false);
      }}
      onPickEmoji={(emoji) => {
        actions.insertEmoji(emoji);
        setSymbolsOpen(false);
      }}
    />
  );
  const openSymbols = () => {
    setSymbolsOpen(true);
  };

  if (desktop) {
    return (
      <div style={shellStyle}>
        <EditorHeader
          desktop
          onBack={onBack}
          onPrint={onPrint}
          onPageSettings={openPage}
          center={<ViewToggle />}
        />
        <div style={{ display: 'flex', flexGrow: 1, minHeight: 0 }}>
          <Stack
            component="aside"
            aria-label="Tools and layers"
            gap="md"
            p="14px 12px"
            style={{
              width: 248,
              flexShrink: 0,
              background: SURFACES.paper,
              borderRight: SIDE_PANEL_BORDER,
            }}
          >
            <ToolBar
              variant="grid"
              actions={actions}
              activeType={selected?.type}
              onSymbol={openSymbols}
            />
            <Text fz={11} fw={600} c={SURFACES.muted} px={4} style={{ letterSpacing: '0.06em' }}>
              LAYERS
            </Text>
            <ScrollArea style={{ flex: 1 }} type="auto">
              <LayersList />
            </ScrollArea>
          </Stack>
          <main
            style={{ flexGrow: 1, minWidth: 0, display: 'flex', background: SURFACES.workspace }}
          >
            {canvas}
          </main>
          <aside
            aria-label="Properties"
            style={{
              width: 340,
              flexShrink: 0,
              background: SURFACES.card,
              borderLeft: SIDE_PANEL_BORDER,
              display: 'flex',
              minHeight: 0,
            }}
          >
            <ScrollArea style={{ flex: 1 }} p={18} type="auto">
              {properties}
            </ScrollArea>
          </aside>
        </div>
        {picker}
      </div>
    );
  }

  return (
    <div style={shellStyle}>
      <EditorHeader desktop={false} onBack={onBack} onPrint={onPrint} onPageSettings={openPage} />
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 14px',
        }}
      >
        <ViewToggle />
        <Text ff="monospace" fz={12} c="#3F3C37">
          {isActualSize(zoom, settings?.screenPxPerMm ?? null)
            ? '1:1'
            : `${String(Math.round(zoom * 100))}%`}
        </Text>
      </div>
      <main style={{ flexGrow: 1, minHeight: 0, display: 'flex', position: 'relative' }}>
        {canvas}
        {selected !== undefined && !editing && !pressed && viewMode === 'design' && (
          <SelectionBar bottom={ZOOM_CONTROLS_SPACE + 6} onEdit={startEditing} />
        )}
      </main>
      {sheetOpen && (
        <section
          aria-label="Properties"
          style={{
            background: SURFACES.card,
            borderRadius: '22px 22px 0 0',
            boxShadow: '0 -8px 30px rgba(20,20,20,0.10)',
            padding: '8px 16px 12px',
            maxHeight: '46dvh',
            overflowY: 'auto',
            position: 'relative',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              display: 'block',
              margin: '0 auto 10px',
              width: 36,
              height: 4,
              borderRadius: 2,
              background: '#D5D1C8',
            }}
          />
          <ActionIcon
            variant="subtle"
            color="ink"
            size={44}
            aria-label="Close panel"
            style={{ position: 'absolute', right: 8, top: 4 }}
            onClick={() => {
              // The element stays selected, so it can be moved next.
              setPageOpen(false);
              setEditing(false);
            }}
          >
            <IconX size={18} />
          </ActionIcon>
          {properties}
        </section>
      )}
      <ToolBar
        variant="bar"
        actions={actions}
        activeType={selected?.type}
        onSymbol={openSymbols}
        layersOpen={layersOpen}
        onLayers={() => {
          setLayersOpen(true);
        }}
      />
      <Drawer
        opened={layersOpen}
        onClose={() => {
          setLayersOpen(false);
        }}
        position="bottom"
        size="60%"
        title="Layers"
        radius="22px 22px 0 0"
      >
        <LayersList />
      </Drawer>
      {picker}
    </div>
  );
}

const shellStyle = {
  display: 'flex',
  flexDirection: 'column',
  height: '100dvh',
  background: SURFACES.workspace,
  color: '#141414',
  overflow: 'hidden',
} as const;
