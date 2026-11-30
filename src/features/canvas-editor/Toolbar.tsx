/* ═══════════════════════════════════════════════════════════════════
   Toolbar — Floating Contextual Action Bar above selected element
   HCI Rule 8: Reduce memory load (actions right where user looks)
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Copy, Trash2, ArrowUp, ArrowDown, Italic, Underline, Bold } from 'lucide-react';
import { useCanvasStore } from '@/stores/canvas-store';
import { DEFAULT_ELEMENT_COLORS } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface ToolbarProps {
  zoom: number;
  canvasOffsetLeft: number;
  canvasOffsetTop: number;
}

const QUICK_COLORS = DEFAULT_ELEMENT_COLORS.slice(0, 6);

export function Toolbar({ zoom, canvasOffsetLeft, canvasOffsetTop }: ToolbarProps) {
  const { elements, selectedIds, updateElement, duplicateElements, deleteElements, reorderElement, pushHistory } = useCanvasStore();

  if (selectedIds.length !== 1) return null;
  const el = elements.find(item => item.id === selectedIds[0]);
  if (!el) return null;

  const top = Math.max(8, canvasOffsetTop + el.y * zoom - 52);
  const left = Math.max(12, canvasOffsetLeft + (el.x + el.width / 2) * zoom);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6 }}
      transition={{ duration: 0.14 }}
      style={{ top, left, transform: 'translateX(-50%)' }}
      className="absolute z-20 bg-surface-900/95 backdrop-blur-md text-white border border-white/15 rounded-xl px-2.5 py-1.5 shadow-2xl flex items-center gap-2 select-none"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Quick color dots */}
      {el.type !== 'image' && (
        <div className="flex items-center gap-1 pr-2 border-r border-white/10">
          {QUICK_COLORS.map(c => (
            <button
              key={c}
              onClick={() => {
                updateElement(el.id, el.type === 'line' || el.type === 'path' ? { stroke: c } : { fill: c });
                pushHistory();
              }}
              className={cn(
                'w-4 h-4 rounded-full border border-white/25 transition-transform hover:scale-125',
                (el.fill === c || el.stroke === c) && 'ring-2 ring-white ring-offset-1 ring-offset-surface-900'
              )}
              style={{ backgroundColor: c }}
              title={`Color ${c}`}
            />
          ))}
        </div>
      )}

      {/* Text formatting quick toggles */}
      {el.type === 'text' && (
        <div className="flex items-center gap-0.5 pr-2 border-r border-white/10">
          <button
            onClick={() => {
              updateElement(el.id, { fontWeight: el.fontWeight === '700' ? '400' : '700' });
              pushHistory();
            }}
            className={cn('p-1.5 rounded-lg hover:bg-white/10', el.fontWeight === '700' && 'bg-brand-500/30 text-brand-300')}
            title="Bold"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              updateElement(el.id, { fontStyle: el.fontStyle === 'italic' ? 'normal' : 'italic' });
              pushHistory();
            }}
            className={cn('p-1.5 rounded-lg hover:bg-white/10', el.fontStyle === 'italic' && 'bg-brand-500/30 text-brand-300')}
            title="Italic"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              updateElement(el.id, { textDecoration: el.textDecoration === 'underline' ? 'none' : 'underline' });
              pushHistory();
            }}
            className={cn('p-1.5 rounded-lg hover:bg-white/10', el.textDecoration === 'underline' && 'bg-brand-500/30 text-brand-300')}
            title="Underline"
          >
            <Underline className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Quick Opacity */}
      <div className="flex items-center gap-1.5 pr-2 border-r border-white/10">
        <span className="text-[10px] text-white/50">Alpha</span>
        <input
          type="range"
          min={10} max={100} step={5}
          value={Math.round(el.opacity * 100)}
          onChange={(e) => updateElement(el.id, { opacity: Number(e.target.value) / 100 })}
          onPointerUp={() => pushHistory()}
          className="w-16 h-1 accent-brand-400 cursor-pointer"
        />
      </div>

      {/* Z-order + Duplicate + Delete */}
      <div className="flex items-center gap-0.5">
        <button onClick={() => reorderElement(el.id, 'forward')} className="p-1.5 rounded-lg hover:bg-white/10" title="Bring Forward">
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <button onClick={() => reorderElement(el.id, 'backward')} className="p-1.5 rounded-lg hover:bg-white/10" title="Send Backward">
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
        <button onClick={() => duplicateElements([el.id])} className="p-1.5 rounded-lg hover:bg-white/10" title="Duplicate">
          <Copy className="w-3.5 h-3.5" />
        </button>
        <button onClick={() => deleteElements([el.id])} className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400" title="Delete">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
}
