/* ═══════════════════════════════════════════════════════════════════
   StatusBar — Bottom informative feedback bar (HCI Rule 3)
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React from 'react';
import { Layers, History, Maximize2, CheckCircle2 } from 'lucide-react';
import { useCanvasStore } from '@/stores/canvas-store';

export function StatusBar({ mode }: { mode: 'canvas' | 'photo' | 'video' | 'audio' }) {
  const { width, height, zoom, elements, selectedIds, historyIndex, history, showGrid, snapToGrid } = useCanvasStore();

  return (
    <footer className="h-7 px-3 bg-surface-900 border-t border-white/10 text-[11px] text-white/60 flex items-center justify-between shrink-0 select-none">
      <div className="flex items-center gap-4">
        <span className="flex items-center gap-1.5 text-emerald-400">
          <CheckCircle2 className="w-3 h-3" /> Studio Ready
        </span>
        {mode === 'canvas' && (
          <>
            <span className="flex items-center gap-1 tabular-nums">
              <Maximize2 className="w-3 h-3" /> {width} × {height} px
            </span>
            <span className="flex items-center gap-1 tabular-nums">
              <Layers className="w-3 h-3" /> {elements.length} layers ({selectedIds.length} selected)
            </span>
            <span className="hidden sm:flex items-center gap-1 tabular-nums">
              <History className="w-3 h-3" /> Step {historyIndex + 1}/{history.length}
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-3">
        {mode === 'canvas' && (
          <>
            <span>Grid: {showGrid ? 'On' : 'Off'}</span>
            <span>Snap: {snapToGrid ? 'On' : 'Off'}</span>
            <span className="font-mono text-white/80 tabular-nums">{Math.round(zoom * 100)}%</span>
          </>
        )}
        <span className="uppercase tracking-wider text-white/40">{mode} studio</span>
      </div>
    </footer>
  );
}
