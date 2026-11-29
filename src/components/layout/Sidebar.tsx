/* ═══════════════════════════════════════════════════════════════════
   Sidebar — Left Studio Tool Rail (for Canvas Design Editor)
   HCI Rule 1: Consistent icon layout with shortcut hints
   HCI Rule 2: Universal usability (ARIA + keyboard shortcuts)
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useState } from 'react';
import {
  MousePointer2, Hand, Square, Circle, Triangle, Minus,
  Type, Image as ImageIcon, Pencil, Eraser,
  ZoomIn, ZoomOut, Grid3X3, Magnet, ChevronLeft, ChevronRight
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Tooltip } from '@/components/ui';
import { useCanvasStore } from '@/stores/canvas-store';
import type { CanvasTool } from '@/types';
import { cn } from '@/lib/utils';

interface ToolItem {
  id: CanvasTool;
  label: string;
  shortcut: string;
  icon: React.ReactNode;
  group: 'nav' | 'shape' | 'draw';
}

const TOOLS: ToolItem[] = [
  { id: 'select', label: 'Select', shortcut: 'V', icon: <MousePointer2 className="w-4 h-4" />, group: 'nav' },
  { id: 'hand', label: 'Pan Canvas', shortcut: 'H', icon: <Hand className="w-4 h-4" />, group: 'nav' },
  { id: 'rect', label: 'Rectangle', shortcut: 'R', icon: <Square className="w-4 h-4" />, group: 'shape' },
  { id: 'circle', label: 'Circle', shortcut: 'O', icon: <Circle className="w-4 h-4" />, group: 'shape' },
  { id: 'triangle', label: 'Triangle', shortcut: 'Y', icon: <Triangle className="w-4 h-4" />, group: 'shape' },
  { id: 'line', label: 'Line', shortcut: 'L', icon: <Minus className="w-4 h-4" />, group: 'shape' },
  { id: 'text', label: 'Text', shortcut: 'T', icon: <Type className="w-4 h-4" />, group: 'draw' },
  { id: 'image', label: 'Image', shortcut: 'I', icon: <ImageIcon className="w-4 h-4" />, group: 'draw' },
  { id: 'pencil', label: 'Freehand Pencil', shortcut: 'P', icon: <Pencil className="w-4 h-4" />, group: 'draw' },
  { id: 'eraser', label: 'Eraser (Click Element)', shortcut: 'E', icon: <Eraser className="w-4 h-4" />, group: 'draw' },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const {
    activeTool, setActiveTool,
    zoom, setZoom,
    showGrid, toggleGrid,
    snapToGrid, toggleSnap,
  } = useCanvasStore();

  const renderGroup = (group: ToolItem['group']) =>
    TOOLS.filter(t => t.group === group).map(tool => {
      const isActive = activeTool === tool.id;
      return (
        <Tooltip key={tool.id} content={tool.label} shortcut={tool.shortcut} side="right">
          <button
            onClick={() => setActiveTool(tool.id)}
            aria-label={tool.label}
            aria-pressed={isActive}
            className={cn(
              'w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-150',
              isActive
                ? 'bg-brand-500/25 text-brand-300 ring-1 ring-brand-400/50 shadow-inner'
                : 'text-white/60 hover:text-white hover:bg-white/10'
            )}
          >
            {tool.icon}
          </button>
        </Tooltip>
      );
    });

  return (
    <motion.aside
      animate={{ width: collapsed ? 18 : 56 }}
      transition={{ duration: 0.2 }}
      className="relative h-full bg-surface-900 text-white border-r border-white/10 flex flex-col items-center py-3 shrink-0 select-none z-20"
    >
      <button
        onClick={() => setCollapsed(!collapsed)}
        aria-label={collapsed ? 'Expand tool rail' : 'Collapse tool rail'}
        className="absolute -right-3 top-4 w-6 h-6 rounded-full bg-surface-800 border border-white/15 flex items-center justify-center text-white/70 hover:text-white shadow-md z-30"
      >
        {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
      </button>

      {!collapsed && (
        <>
          <div className="flex flex-col gap-1">{renderGroup('nav')}</div>
          <div className="w-7 h-px bg-white/10 my-2.5" />
          <div className="flex flex-col gap-1">{renderGroup('shape')}</div>
          <div className="w-7 h-px bg-white/10 my-2.5" />
          <div className="flex flex-col gap-1">{renderGroup('draw')}</div>

          {/* Bottom Controls: Grid, Snap, Zoom */}
          <div className="mt-auto flex flex-col items-center gap-1 pt-2 border-t border-white/10 w-full">
            <Tooltip content="Toggle Grid" side="right">
              <button
                onClick={toggleGrid}
                aria-label="Toggle Grid"
                className={cn(
                  'w-9 h-9 rounded-lg flex items-center justify-center transition-colors',
                  showGrid ? 'bg-brand-500/25 text-brand-300' : 'text-white/50 hover:text-white hover:bg-white/10'
                )}
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
            </Tooltip>

            <Tooltip content="Snap to Grid" side="right">
              <button
                onClick={toggleSnap}
                aria-label="Snap to Grid"
                className={cn(
                  'w-9 h-9 rounded-lg flex items-center justify-center transition-colors',
                  snapToGrid ? 'bg-brand-500/25 text-brand-300' : 'text-white/50 hover:text-white hover:bg-white/10'
                )}
              >
                <Magnet className="w-4 h-4" />
              </button>
            </Tooltip>

            <div className="w-7 h-px bg-white/10 my-1" />

            <Tooltip content="Zoom In" shortcut="Ctrl+=" side="right">
              <button
                onClick={() => setZoom(zoom + 0.15)}
                aria-label="Zoom In"
                className="w-9 h-8 rounded-lg flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </Tooltip>

            <button
              onClick={() => setZoom(1)}
              title="Reset zoom to 100%"
              className="text-[10px] font-mono text-white/70 hover:text-white py-0.5 tabular-nums"
            >
              {Math.round(zoom * 100)}%
            </button>

            <Tooltip content="Zoom Out" shortcut="Ctrl+-" side="right">
              <button
                onClick={() => setZoom(zoom - 0.15)}
                aria-label="Zoom Out"
                className="w-9 h-8 rounded-lg flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
            </Tooltip>
          </div>
        </>
      )}
    </motion.aside>
  );
}
