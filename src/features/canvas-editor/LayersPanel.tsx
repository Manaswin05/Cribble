/* ═══════════════════════════════════════════════════════════════════
   LayersPanel — Interactive Layer Stack Manager
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React from 'react';
import {
  Square, Circle, Triangle, Type, Image as ImageIcon, Minus, Pencil,
  Eye, EyeOff, Lock, Unlock, ArrowUp, ArrowDown, Copy, Trash2, Layers
} from 'lucide-react';
import { useCanvasStore } from '@/stores/canvas-store';
import type { CanvasElement } from '@/types';
import { cn } from '@/lib/utils';

const ICONS: Record<string, React.ReactNode> = {
  rect: <Square className="w-3.5 h-3.5" />,
  circle: <Circle className="w-3.5 h-3.5" />,
  triangle: <Triangle className="w-3.5 h-3.5" />,
  text: <Type className="w-3.5 h-3.5" />,
  image: <ImageIcon className="w-3.5 h-3.5" />,
  line: <Minus className="w-3.5 h-3.5" />,
  path: <Pencil className="w-3.5 h-3.5" />,
};

export function LayersPanel() {
  const {
    elements, selectedIds, selectElements, deselectAll,
    reorderElement, deleteElements, duplicateElements, pushHistory,
  } = useCanvasStore();

  const reversed = [...elements].reverse();

  const toggleProp = (el: CanvasElement, prop: 'visible' | 'locked') => {
    useCanvasStore.setState(s => {
      const target = s.elements.find(item => item.id === el.id);
      if (target) target[prop] = !target[prop];
    });
    pushHistory();
  };

  if (elements.length === 0) {
    return (
      <div className="p-6 text-center text-white/45 text-xs space-y-2">
        <Layers className="w-8 h-8 mx-auto text-white/20" />
        <p>No layers yet. Add shapes, text, images, or apply a template.</p>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col gap-1.5 p-2 min-h-full"
      onClick={(e) => {
        if (e.target === e.currentTarget) deselectAll();
      }}
    >
      {reversed.map((el) => {
        const selected = selectedIds.includes(el.id);
        return (
          <div
            key={el.id}
            onClick={(e) => {
              if (e.shiftKey) {
                selectElements(selected ? selectedIds.filter(id => id !== el.id) : [...selectedIds, el.id]);
              } else {
                selectElements([el.id]);
              }
            }}
            className={cn(
              'group flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors border',
              selected
                ? 'bg-brand-500/20 border-brand-400/50 text-white'
                : 'bg-white/5 border-transparent text-white/75 hover:bg-white/10'
            )}
          >
            <span className="text-brand-300 shrink-0">{ICONS[el.type] || <Square className="w-3.5 h-3.5" />}</span>
            <span className={cn('flex-1 truncate font-medium', !el.visible && 'opacity-40 line-through')}>
              {el.name}
            </span>

            <div className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
              <button onClick={() => reorderElement(el.id, 'forward')} className="p-1 rounded hover:bg-white/15" title="Move Up">
                <ArrowUp className="w-3 h-3" />
              </button>
              <button onClick={() => reorderElement(el.id, 'backward')} className="p-1 rounded hover:bg-white/15" title="Move Down">
                <ArrowDown className="w-3 h-3" />
              </button>
              <button onClick={() => toggleProp(el, 'visible')} className="p-1 rounded hover:bg-white/15" title={el.visible ? 'Hide' : 'Show'}>
                {el.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 text-amber-400" />}
              </button>
              <button onClick={() => toggleProp(el, 'locked')} className="p-1 rounded hover:bg-white/15" title={el.locked ? 'Unlock' : 'Lock'}>
                {el.locked ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3" />}
              </button>
              <button onClick={() => duplicateElements([el.id])} className="p-1 rounded hover:bg-white/15" title="Duplicate">
                <Copy className="w-3 h-3" />
              </button>
              <button onClick={() => deleteElements([el.id])} className="p-1 rounded hover:bg-red-500/25 text-red-400" title="Delete">
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
