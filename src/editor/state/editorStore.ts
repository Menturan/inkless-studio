import { temporal } from 'zundo';
import { createStore } from 'zustand/vanilla';
import type { DocElement, DocFormat, DocumentContent, PrintSettings } from '../../document/schema';
import { pageSizeDots } from '../../media/geometry';
import {
  alignToPageCentre,
  duplicateElement,
  patchElement,
  reorderElements,
  type AlignAxis,
  type Box,
  type ElementPatch,
  type ReorderDirection,
} from './elementOps';

export type ViewMode = 'design' | 'paper';
export type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';

export const HISTORY_LIMIT = 100;

/** What undo and redo track: the document content only. */
export interface TrackedState {
  content: DocumentContent;
}

export interface EditorState extends TrackedState {
  projectId: string;
  /** Ids of the selected elements (the UI selects one at a time). */
  selection: string[];
  viewMode: ViewMode;
  /** Screen pixels per dot, mirrored from the canvas for display. */
  zoom: number;
  saveStatus: SaveStatus;
  /** A text asked for its text field to take the focus and the field has not done so yet. */
  textFocusPending: boolean;

  load: (projectId: string, content: DocumentContent) => void;
  addElement: (element: DocElement) => void;
  updateElement: (id: string, patch: ElementPatch) => void;
  /** Replaces an element that was edited as a whole (e.g. by the image editor). */
  replaceElement: (element: DocElement) => void;
  removeElements: (ids: readonly string[]) => void;
  removeSelected: () => void;
  duplicateSelected: () => void;
  reorder: (id: string, direction: ReorderDirection) => void;
  setFormat: (format: DocFormat) => void;
  setPrintSettings: (patch: Partial<PrintSettings>) => void;
  rename: (name: string) => void;
  toggleHidden: (id: string) => void;
  toggleLocked: (id: string) => void;
  /** `measure` returns the real on-canvas bounds of an element (text height is not stored). */
  alignSelected: (axis: AlignAxis, measure?: (id: string) => Box | null) => void;
  select: (ids: readonly string[]) => void;
  setViewMode: (mode: ViewMode) => void;
  setZoom: (zoom: number) => void;
  setSaveStatus: (status: SaveStatus) => void;
  requestTextFocus: () => void;
  /** The text field took the focus that was asked for. */
  textFocusHandled: () => void;
  /**
   * Everything between `beginGesture` and `endGesture` (a drag, a slider) becomes one undo
   * step: history is paused and the state before the gesture is recorded when it ends.
   */
  beginGesture: () => void;
  endGesture: () => void;
  undo: () => void;
  redo: () => void;
}

function withElements(content: DocumentContent, elements: DocElement[]): DocumentContent {
  return { ...content, elements };
}

function mapElement(
  content: DocumentContent,
  id: string,
  change: (element: DocElement) => DocElement | undefined,
): DocumentContent {
  const elements = content.elements.map((element) => {
    if (element.id !== id) return element;
    const next = change(element);
    if (next === undefined) return element;
    return next;
  });
  const unchanged = elements.every((element, index) => element === content.elements[index]);
  return unchanged ? content : withElements(content, elements);
}

export function pageOf(content: DocumentContent): { width: number; height: number } {
  return pageSizeDots(content.format);
}

export function createEditorStore(projectId: string, content: DocumentContent) {
  const gesture: { base: DocumentContent | null } = { base: null };

  const store = createStore<EditorState>()(
    temporal(
      (set, get) => ({
        projectId,
        content,
        selection: [],
        viewMode: 'design',
        zoom: 1,
        saveStatus: 'saved',
        textFocusPending: false,

        load: (nextProjectId, nextContent) => {
          set({
            projectId: nextProjectId,
            content: nextContent,
            selection: [],
            saveStatus: 'saved',
          });
          store.temporal.getState().clear();
        },
        addElement: (element) => {
          set((state) => ({
            content: withElements(state.content, [...state.content.elements, element]),
            selection: [element.id],
          }));
        },
        updateElement: (id, patch) => {
          set((state) => ({
            content: mapElement(state.content, id, (element) => patchElement(element, patch)),
          }));
        },
        replaceElement: (element) => {
          set((state) => ({ content: mapElement(state.content, element.id, () => element) }));
        },
        removeElements: (ids) => {
          set((state) => ({
            content: withElements(
              state.content,
              state.content.elements.filter((element) => !ids.includes(element.id)),
            ),
            selection: state.selection.filter((id) => !ids.includes(id)),
          }));
        },
        removeSelected: () => {
          get().removeElements(get().selection);
        },
        duplicateSelected: () => {
          set((state) => {
            const copies = state.content.elements
              .filter((element) => state.selection.includes(element.id))
              .map(duplicateElement);
            if (copies.length === 0) return state;
            return {
              content: withElements(state.content, [...state.content.elements, ...copies]),
              selection: copies.map((copy) => copy.id),
            };
          });
        },
        reorder: (id, direction) => {
          set((state) => ({
            content: withElements(
              state.content,
              reorderElements(state.content.elements, id, direction),
            ),
          }));
        },
        setFormat: (format) => {
          set((state) => ({ content: { ...state.content, format } }));
        },
        setPrintSettings: (patch) => {
          set((state) => ({
            content: {
              ...state.content,
              printSettings: { ...state.content.printSettings, ...patch },
            },
          }));
        },
        rename: (name) => {
          set((state) => ({ content: { ...state.content, name } }));
        },
        toggleHidden: (id) => {
          set((state) => ({
            content: mapElement(state.content, id, (element) => ({
              ...element,
              hidden: !element.hidden,
            })),
          }));
        },
        toggleLocked: (id) => {
          set((state) => ({
            content: mapElement(state.content, id, (element) => ({
              ...element,
              locked: !element.locked,
            })),
          }));
        },
        alignSelected: (axis, measure) => {
          set((state) => {
            const page = pageOf(state.content);
            let next = state.content;
            for (const id of state.selection) {
              next = mapElement(next, id, (element) =>
                alignToPageCentre(element, page, axis, measure?.(id) ?? undefined),
              );
            }
            return { content: next };
          });
        },
        select: (ids) => {
          set({ selection: [...ids] });
        },
        setViewMode: (viewMode) => {
          set({ viewMode });
        },
        setZoom: (zoom) => {
          set({ zoom });
        },
        setSaveStatus: (saveStatus) => {
          set({ saveStatus });
        },
        requestTextFocus: () => {
          set({ textFocusPending: true });
        },
        textFocusHandled: () => {
          set({ textFocusPending: false });
        },
        beginGesture: () => {
          if (gesture.base !== null) return;
          gesture.base = get().content;
          store.temporal.getState().pause();
        },
        endGesture: () => {
          const base = gesture.base;
          if (base === null) return;
          gesture.base = null;
          const temporalState = store.temporal.getState();
          temporalState.resume();
          if (base !== get().content) {
            store.temporal.setState((state) => ({
              pastStates: [...state.pastStates, { content: base }].slice(-HISTORY_LIMIT),
              futureStates: [],
            }));
          }
        },
        undo: () => {
          get().endGesture();
          store.temporal.getState().undo();
        },
        redo: () => {
          get().endGesture();
          store.temporal.getState().redo();
        },
      }),
      {
        limit: HISTORY_LIMIT,
        partialize: (state): TrackedState => ({ content: state.content }),
        equality: (past, current) => past.content === current.content,
      },
    ),
  );

  // Undo and redo only touch the content; drop selected ids that no longer exist.
  store.subscribe((state, previous) => {
    if (state.content === previous.content) return;
    const existing = new Set(state.content.elements.map((element) => element.id));
    const kept = state.selection.filter((id) => existing.has(id));
    if (kept.length !== state.selection.length) store.setState({ selection: kept });
  });

  return store;
}

export type EditorStore = ReturnType<typeof createEditorStore>;
