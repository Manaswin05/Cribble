/* ═══════════════════════════════════════════════════════════════════
   useKeyboardShortcuts — global keyboard shortcut handler.
   Integrates with canvas, undo/redo, deselection, and editor operations.
   ═══════════════════════════════════════════════════════════════════ */
'use client';
import { useEffect, useCallback } from 'react';
import { useCanvasStore } from '@/stores/canvas-store';

export function useKeyboardShortcuts(enabled = true) {
  const {
    undo, redo, copy, cut, paste,
    deleteElements, selectAll, deselectAll, setActiveTool,
    selectedIds, zoom, setZoom,
  } = useCanvasStore();

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!enabled) return;

    const target = e.target as HTMLElement | null;
    const isTypingTarget = Boolean(
      target &&
      (
        (target.tagName === 'INPUT' && (target as HTMLInputElement).type !== 'range' && (target as HTMLInputElement).type !== 'color' && (target as HTMLInputElement).type !== 'checkbox') ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      )
    );

    // Escape ALWAYS deselects elements, exits range/color/button focus, and resets tool to Select
    if (e.key === 'Escape') {
      if (target && typeof target.blur === 'function') target.blur();
      deselectAll();
      setActiveTool('select');
      return;
    }

    if (isTypingTarget) return;

    const ctrl = e.ctrlKey || e.metaKey;
    const shift = e.shiftKey;

    // Undo: Ctrl+Z
    if (ctrl && !shift && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    // Redo: Ctrl+Shift+Z or Ctrl+Y
    if ((ctrl && shift && e.key.toLowerCase() === 'z') || (ctrl && !shift && e.key.toLowerCase() === 'y')) {
      e.preventDefault(); redo(); return;
    }
    // Copy: Ctrl+C
    if (ctrl && e.key.toLowerCase() === 'c') { e.preventDefault(); copy(); return; }
    // Cut: Ctrl+X
    if (ctrl && e.key.toLowerCase() === 'x') { e.preventDefault(); cut(); return; }
    // Paste: Ctrl+V
    if (ctrl && e.key.toLowerCase() === 'v') { e.preventDefault(); paste(); return; }
    // Delete / Backspace
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteElements(selectedIds); return; }
    // Select All: Ctrl+A
    if (ctrl && e.key.toLowerCase() === 'a') { e.preventDefault(); selectAll(); return; }
    // Zoom In: Ctrl+=
    if (ctrl && (e.key === '=' || e.key === '+')) { e.preventDefault(); setZoom(zoom + 0.1); return; }
    // Zoom Out: Ctrl+-
    if (ctrl && e.key === '-') { e.preventDefault(); setZoom(zoom - 0.1); return; }
    // Fit: Ctrl+0
    if (ctrl && e.key === '0') { e.preventDefault(); setZoom(1); return; }
  }, [enabled, undo, redo, copy, cut, paste, deleteElements, selectedIds, selectAll, deselectAll, setActiveTool, zoom, setZoom]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [handleKeyDown]);
}
