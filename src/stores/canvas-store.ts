/* ═══════════════════════════════════════════════════════════════════
   Canvas Store — Zustand + Immer
   Central state for the canvas design editor: elements, selection,
   tools, zoom, undo/redo history, clipboard.
   ═══════════════════════════════════════════════════════════════════ */
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { current, isDraft } from 'immer';
import type { CanvasElement, CanvasTool } from '@/types';
import { generateId, deepClone } from '@/lib/utils';

const unwrap = <T,>(val: T): T => (isDraft(val) ? current(val) : val);

interface CanvasState {
  // ── Canvas ──
  width: number;
  height: number;
  backgroundColor: string;
  zoom: number;
  panX: number;
  panY: number;
  showGrid: boolean;
  snapToGrid: boolean;
  gridSize: number;

  // ── Elements ──
  elements: CanvasElement[];
  selectedIds: string[];
  hoveredId: string | null;

  // ── Tool ──
  activeTool: CanvasTool;
  isDrawing: boolean;

  // ── History (undo/redo) ──
  history: CanvasElement[][];
  historyIndex: number;

  // ── Clipboard ──
  clipboard: CanvasElement[];

  // ── Actions ──
  setCanvasSize: (w: number, h: number) => void;
  setBackgroundColor: (color: string) => void;
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;
  setActiveTool: (tool: CanvasTool) => void;
  toggleGrid: () => void;
  toggleSnap: () => void;

  addElement: (el: Partial<CanvasElement> & { type: CanvasElement['type'] }) => string;
  updateElement: (id: string, updates: Partial<CanvasElement>) => void;
  deleteElements: (ids: string[]) => void;
  duplicateElements: (ids: string[]) => void;
  selectElements: (ids: string[]) => void;
  selectAll: () => void;
  deselectAll: () => void;
  setHovered: (id: string | null) => void;

  moveElement: (id: string, x: number, y: number) => void;
  resizeElement: (id: string, w: number, h: number) => void;
  rotateElement: (id: string, angle: number) => void;
  reorderElement: (id: string, direction: 'front' | 'back' | 'forward' | 'backward') => void;
  alignSelected: (alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  updateElementsBatch: (ids: string[], updates: Partial<CanvasElement>) => void;

  copy: () => void;
  cut: () => void;
  paste: () => void;
  undo: () => void;
  redo: () => void;
  pushHistory: () => void;

  loadElements: (elements: CanvasElement[]) => void;
  clearCanvas: () => void;
}

const MAX_HISTORY = 50;

function createDefaultElement(type: CanvasElement['type']): Omit<CanvasElement, 'id' | 'name'> {
  const base = {
    type, x: 100, y: 100, width: 150, height: 150,
    rotation: 0, opacity: 1, fill: '#6C5CE7', stroke: 'transparent',
    strokeWidth: 0, borderRadius: 0, locked: false, visible: true,
  };
  switch (type) {
    case 'text':
      return { ...base, width: 250, height: 50, fill: '#2D3436', text: 'New Text', fontSize: 24, fontFamily: 'Inter', fontWeight: '400', textAlign: 'left' };
    case 'circle':
      return { ...base, borderRadius: 9999 };
    case 'image':
      return { ...base, width: 300, height: 200, fill: 'transparent', src: '' };
    case 'line':
      return { ...base, height: 4, fill: 'transparent', stroke: '#2D3436', strokeWidth: 3 };
    case 'path':
      return { ...base, fill: 'transparent', stroke: '#6C5CE7', strokeWidth: 4, points: [] };
    default:
      return base;
  }
}

export const useCanvasStore = create<CanvasState>()(
  immer((set, get) => ({
    width: 1200, height: 800, backgroundColor: '#FFFFFF',
    zoom: 1, panX: 0, panY: 0,
    showGrid: false, snapToGrid: false, gridSize: 20,
    elements: [], selectedIds: [], hoveredId: null,
    activeTool: 'select', isDrawing: false,
    history: [[]], historyIndex: 0,
    clipboard: [],

    setCanvasSize: (w, h) => set(s => { s.width = w; s.height = h; }),
    setBackgroundColor: (color) => set(s => { s.backgroundColor = color; }),
    setZoom: (zoom) => set(s => { s.zoom = Math.max(0.1, Math.min(5, zoom)); }),
    setPan: (x, y) => set(s => { s.panX = x; s.panY = y; }),
    setActiveTool: (tool) => set(s => { s.activeTool = tool; s.isDrawing = false; }),
    toggleGrid: () => set(s => { s.showGrid = !s.showGrid; }),
    toggleSnap: () => set(s => { s.snapToGrid = !s.snapToGrid; }),

    addElement: (partial) => {
      const id = generateId();
      const defaults = createDefaultElement(partial.type);
      const name = `${partial.type.charAt(0).toUpperCase() + partial.type.slice(1)} ${get().elements.length + 1}`;
      set(s => {
        s.elements.push({ ...defaults, ...partial, id, name } as CanvasElement);
        s.selectedIds = [id];
      });
      get().pushHistory();
      return id;
    },

    updateElement: (id, updates) => {
      set(s => {
        const idx = s.elements.findIndex(e => e.id === id);
        if (idx !== -1 && !s.elements[idx].locked) {
          Object.assign(s.elements[idx], updates);
        }
      });
    },

    deleteElements: (ids) => {
      set(s => {
        s.elements = s.elements.filter(e => !ids.includes(e.id));
        s.selectedIds = s.selectedIds.filter(id => !ids.includes(id));
      });
      get().pushHistory();
    },

    duplicateElements: (ids) => {
      set(s => {
        const dupes: CanvasElement[] = [];
        for (const id of ids) {
          const el = s.elements.find(e => e.id === id);
          if (el) {
            const dupe = deepClone(unwrap(el));
            dupe.id = generateId();
            dupe.name = `${el.name} Copy`;
            dupe.x += 20;
            dupe.y += 20;
            dupes.push(dupe);
          }
        }
        s.elements.push(...dupes);
        s.selectedIds = dupes.map(d => d.id);
      });
      get().pushHistory();
    },

    selectElements: (ids) => set(s => { s.selectedIds = ids; }),
    selectAll: () => set(s => { s.selectedIds = s.elements.filter(e => !e.locked).map(e => e.id); }),
    deselectAll: () => set(s => { s.selectedIds = []; }),
    setHovered: (id) => set(s => { s.hoveredId = id; }),

    moveElement: (id, x, y) => set(s => {
      const el = s.elements.find(e => e.id === id);
      if (el && !el.locked) {
        if (s.snapToGrid) {
          el.x = Math.round(x / s.gridSize) * s.gridSize;
          el.y = Math.round(y / s.gridSize) * s.gridSize;
        } else { el.x = x; el.y = y; }
      }
    }),

    resizeElement: (id, w, h) => set(s => {
      const el = s.elements.find(e => e.id === id);
      if (el && !el.locked) { el.width = Math.max(10, w); el.height = Math.max(10, h); }
    }),

    rotateElement: (id, angle) => set(s => {
      const el = s.elements.find(e => e.id === id);
      if (el && !el.locked) el.rotation = angle % 360;
    }),

    reorderElement: (id, direction) => {
      set(s => {
        const idx = s.elements.findIndex(e => e.id === id);
        if (idx === -1) return;
        const el = s.elements.splice(idx, 1)[0];
        switch (direction) {
          case 'front': s.elements.push(el); break;
          case 'back': s.elements.unshift(el); break;
          case 'forward': s.elements.splice(Math.min(idx + 1, s.elements.length), 0, el); break;
          case 'backward': s.elements.splice(Math.max(idx - 1, 0), 0, el); break;
        }
      });
      get().pushHistory();
    },

    alignSelected: (alignment) => {
      const { selectedIds, width, height } = get();
      if (selectedIds.length === 0) return;
      set(s => {
        const targets = s.elements.filter(e => selectedIds.includes(e.id) && !e.locked);
        if (targets.length === 0) return;
        const useCanvasBounds = targets.length === 1;
        const minX = useCanvasBounds ? 0 : Math.min(...targets.map(t => t.x));
        const maxX = useCanvasBounds ? width : Math.max(...targets.map(t => t.x + t.width));
        const minY = useCanvasBounds ? 0 : Math.min(...targets.map(t => t.y));
        const maxY = useCanvasBounds ? height : Math.max(...targets.map(t => t.y + t.height));

        for (const el of targets) {
          switch (alignment) {
            case 'left': el.x = minX; break;
            case 'center': el.x = minX + (maxX - minX - el.width) / 2; break;
            case 'right': el.x = maxX - el.width; break;
            case 'top': el.y = minY; break;
            case 'middle': el.y = minY + (maxY - minY - el.height) / 2; break;
            case 'bottom': el.y = maxY - el.height; break;
          }
        }
      });
      get().pushHistory();
    },

    updateElementsBatch: (ids, updates) => {
      set(s => {
        for (const el of s.elements) {
          if (ids.includes(el.id) && !el.locked) {
            Object.assign(el, updates);
          }
        }
      });
      get().pushHistory();
    },

    copy: () => {
      const { elements, selectedIds } = get();
      set(s => { s.clipboard = deepClone(elements.filter(e => selectedIds.includes(e.id))); });
    },
    cut: () => { get().copy(); get().deleteElements(get().selectedIds); },
    paste: () => {
      const { clipboard } = get();
      if (clipboard.length === 0) return;
      set(s => {
        const pasted: CanvasElement[] = clipboard.map(el => ({
          ...deepClone(unwrap(el)), id: generateId(), x: el.x + 20, y: el.y + 20, name: `${el.name} Paste`,
        }));
        s.elements.push(...pasted);
        s.selectedIds = pasted.map(p => p.id);
      });
      get().pushHistory();
    },

    pushHistory: () => set(s => {
      const snapshot = deepClone(unwrap(s.elements));
      const truncated = s.history.slice(0, s.historyIndex + 1);
      truncated.push(snapshot);
      if (truncated.length > MAX_HISTORY) truncated.shift();
      s.history = truncated;
      s.historyIndex = truncated.length - 1;
    }),

    undo: () => set(s => {
      if (s.historyIndex > 0) {
        s.historyIndex--;
        s.elements = deepClone(unwrap(s.history[s.historyIndex]));
        s.selectedIds = [];
      }
    }),

    redo: () => set(s => {
      if (s.historyIndex < s.history.length - 1) {
        s.historyIndex++;
        s.elements = deepClone(unwrap(s.history[s.historyIndex]));
        s.selectedIds = [];
      }
    }),

    loadElements: (elements) => set(s => {
      const plain = deepClone(unwrap(elements));
      s.elements = plain;
      s.selectedIds = [];
      s.history = [deepClone(plain)];
      s.historyIndex = 0;
    }),

    clearCanvas: () => {
      set(s => {
        s.elements = [];
        s.selectedIds = [];
      });
      get().pushHistory();
    },
  }))
);
