/* ═══════════════════════════════════════════════════════════════════
   Properties Panel — Internal Right Sidebar
   Context-aware inspector for Canvas artboard, Single element, or
   Multi-selection with Lucide icons on every control.
   HCI Rule 6: Reversal (commits changes to undo history)
   HCI Rule 7: User control (full geometry, appearance, layers)
   HCI Rule 8: Reduced memory load (icons + units + presets)
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Move, Maximize2, RotateCw, Droplets, Palette, PaintBucket,
  PenLine, Square, Type, AlignLeft, AlignCenter, AlignRight,
  ArrowUpToLine, ArrowDownToLine, ArrowUp, ArrowDown,
  Copy, Trash2, Lock, Unlock, Eye, EyeOff, Layers,
  SunDim, Circle, BoxSelect, Image as ImageIcon, Grid3X3,
  Magnet, Italic, Underline, AlignHorizontalJustifyCenter,
  AlignVerticalJustifyCenter, AlignStartVertical, AlignEndVertical,
  AlignStartHorizontal, AlignEndHorizontal, LayoutTemplate, Sparkles, X
} from 'lucide-react';
import {
  Input, Slider, ColorPicker, Select, Section, Button, ConfirmDialog, Badge
} from '@/components/ui';
import { useCanvasStore } from '@/stores/canvas-store';
import { CANVAS_PRESETS, DEFAULT_ELEMENT_COLORS, FONT_FAMILIES } from '@/lib/constants';
import { toast } from 'sonner';

export function PropertiesPanel() {
  const {
    width, height, backgroundColor, showGrid, snapToGrid, gridSize,
    elements, selectedIds,
    setCanvasSize, setBackgroundColor, toggleGrid, toggleSnap, clearCanvas,
    updateElement, updateElementsBatch, deleteElements, duplicateElements,
    reorderElement, alignSelected, deselectAll, pushHistory,
  } = useCanvasStore();

  const [confirmClear, setConfirmClear] = useState(false);

  const selectedElements = elements.filter(e => selectedIds.includes(e.id));
  const selectedElement = selectedElements.length === 1 ? selectedElements[0] : null;

  // ── 1. No Selection → Artboard / Canvas Properties ──────────────────
  if (selectedElements.length === 0) {
    return (
      <div className="w-[var(--spacing-panel)] h-full bg-white dark:bg-surface-900 text-surface-900 dark:text-white border-l border-surface-200 dark:border-white/10 flex flex-col overflow-y-auto shrink-0 transition-colors">
        <div className="p-4 border-b border-surface-100 dark:border-white/10 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-surface-900 dark:text-white flex items-center gap-2">
            <LayoutTemplate className="w-4 h-4 text-brand-500" />
            Canvas Artboard
          </h3>
          <Badge variant="brand">{elements.length} layers</Badge>
        </div>

        <Section title="Preset Size" icon={<Maximize2 className="w-3.5 h-3.5" />}>
          <Select
            label="Format Preset"
            value={`${width}x${height}`}
            options={[
              ...CANVAS_PRESETS.map(p => ({ label: `${p.icon} ${p.name} (${p.width}×${p.height})`, value: `${p.width}x${p.height}` })),
              { label: `Custom (${width}×${height})`, value: `${width}x${height}` },
            ].filter((item, idx, arr) => arr.findIndex(x => x.value === item.value) === idx)}
            onChange={(val) => {
              const [w, h] = val.split('x').map(Number);
              if (w && h) {
                setCanvasSize(w, h);
                toast.success(`Canvas resized to ${w}×${h}px`);
              }
            }}
          />
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Width" type="number" min={100} max={8000} value={width}
              onChange={(e) => setCanvasSize(Math.max(100, Number(e.target.value) || 100), height)}
              suffix="px"
            />
            <Input
              label="Height" type="number" min={100} max={8000} value={height}
              onChange={(e) => setCanvasSize(width, Math.max(100, Number(e.target.value) || 100))}
              suffix="px"
            />
          </div>
        </Section>

        <Section title="Background" icon={<PaintBucket className="w-3.5 h-3.5" />}>
          <ColorPicker
            label="Artboard Color"
            icon={<Palette className="w-3 h-3" />}
            value={backgroundColor}
            onChange={setBackgroundColor}
            presets={['#FFFFFF', '#F8FAFC', '#0F1117', '#1E1E2E', '#FFF7ED', '#EEF2FF', '#ECFDF5', ...DEFAULT_ELEMENT_COLORS.slice(0, 5)]}
          />
        </Section>

        <Section title="Workspace Guides" icon={<Grid3X3 className="w-3.5 h-3.5" />}>
          <div className="flex flex-col gap-2">
            <button
              onClick={toggleGrid}
              className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                showGrid
                  ? 'bg-brand-50 dark:bg-brand-500/20 border-brand-200 dark:border-brand-400/50 text-brand-700 dark:text-brand-200'
                  : 'bg-surface-50 dark:bg-white/5 border-surface-200 dark:border-white/10 text-surface-800/70 dark:text-white/70 hover:bg-surface-100 dark:hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-2"><Grid3X3 className="w-3.5 h-3.5" /> Show Pixel Grid ({gridSize}px)</span>
              <span>{showGrid ? 'ON' : 'OFF'}</span>
            </button>
            <button
              onClick={toggleSnap}
              className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                snapToGrid
                  ? 'bg-brand-50 dark:bg-brand-500/20 border-brand-200 dark:border-brand-400/50 text-brand-700 dark:text-brand-200'
                  : 'bg-surface-50 dark:bg-white/5 border-surface-200 dark:border-white/10 text-surface-800/70 dark:text-white/70 hover:bg-surface-100 dark:hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-2"><Magnet className="w-3.5 h-3.5" /> Snap to Grid</span>
              <span>{snapToGrid ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </Section>

        <div className="p-4 mt-auto border-t border-surface-100 dark:border-white/10 space-y-2">
          <div className="p-3 rounded-xl bg-surface-50 dark:bg-white/5 border border-surface-200/60 dark:border-white/10 text-xs text-surface-800/60 dark:text-white/60 flex items-start gap-2">
            <BoxSelect className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
            <span>Click any component on the canvas to inspect & customize color, transparency, border-radius, position, and shadows.</span>
          </div>
          {elements.length > 0 && (
            <Button size="sm" variant="outline" className="w-full text-error border-red-200 hover:bg-red-50" onClick={() => setConfirmClear(true)}>
              <Trash2 className="w-3.5 h-3.5" /> Clear Artboard
            </Button>
          )}
        </div>

        <ConfirmDialog
          open={confirmClear}
          onClose={() => setConfirmClear(false)}
          onConfirm={() => {
            clearCanvas();
            toast.info('Canvas cleared (Ctrl+Z to undo)');
          }}
          title="Clear entire canvas?"
          description={`This will remove all ${elements.length} elements from the artboard. You can still undo this action with Ctrl+Z.`}
          confirmLabel="Clear Canvas"
        />
      </div>
    );
  }

  // ── 2. Multi-Selection → Batch Alignment & Appearance ───────────────
  if (!selectedElement && selectedElements.length > 1) {
    return (
      <div className="w-[var(--spacing-panel)] h-full bg-white border-l border-surface-200 flex flex-col overflow-y-auto shrink-0">
        <div className="p-4 border-b border-surface-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-surface-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-brand-500" />
            {selectedElements.length} Selected
          </h3>
          <Badge variant="brand">Multi-Select</Badge>
        </div>

        <Section title="Align Selection" icon={<AlignCenter className="w-3.5 h-3.5" />}>
          <div className="grid grid-cols-6 gap-1">
            <button onClick={() => alignSelected('left')} title="Align Left" className="h-8 rounded-lg bg-surface-100 hover:bg-brand-50 hover:text-brand-600 flex items-center justify-center"><AlignStartVertical className="w-4 h-4" /></button>
            <button onClick={() => alignSelected('center')} title="Align Center" className="h-8 rounded-lg bg-surface-100 hover:bg-brand-50 hover:text-brand-600 flex items-center justify-center"><AlignHorizontalJustifyCenter className="w-4 h-4" /></button>
            <button onClick={() => alignSelected('right')} title="Align Right" className="h-8 rounded-lg bg-surface-100 hover:bg-brand-50 hover:text-brand-600 flex items-center justify-center"><AlignEndVertical className="w-4 h-4" /></button>
            <button onClick={() => alignSelected('top')} title="Align Top" className="h-8 rounded-lg bg-surface-100 hover:bg-brand-50 hover:text-brand-600 flex items-center justify-center"><AlignStartHorizontal className="w-4 h-4" /></button>
            <button onClick={() => alignSelected('middle')} title="Align Middle" className="h-8 rounded-lg bg-surface-100 hover:bg-brand-50 hover:text-brand-600 flex items-center justify-center"><AlignVerticalJustifyCenter className="w-4 h-4" /></button>
            <button onClick={() => alignSelected('bottom')} title="Align Bottom" className="h-8 rounded-lg bg-surface-100 hover:bg-brand-50 hover:text-brand-600 flex items-center justify-center"><AlignEndHorizontal className="w-4 h-4" /></button>
          </div>
        </Section>

        <Section title="Batch Appearance" icon={<Palette className="w-3.5 h-3.5" />}>
          <ColorPicker
            label="Shared Fill Color"
            icon={<PaintBucket className="w-3 h-3" />}
            value={selectedElements[0].fill}
            onChange={(v) => updateElementsBatch(selectedIds, { fill: v })}
            presets={[...DEFAULT_ELEMENT_COLORS]}
          />
          <Slider
            label="Shared Opacity"
            icon={<Droplets className="w-3 h-3" />}
            value={Math.round(selectedElements[0].opacity * 100)}
            min={0} max={100} step={1}
            onChange={(v) => updateElementsBatch(selectedIds, { opacity: v / 100 })}
            suffix="%"
          />
        </Section>

        <div className="p-4 mt-auto border-t border-surface-100 flex gap-2">
          <Button size="sm" variant="secondary" className="flex-1" onClick={() => duplicateElements(selectedIds)}>
            <Copy className="w-3.5 h-3.5" /> Duplicate
          </Button>
          <Button size="sm" variant="danger" className="flex-1" onClick={() => deleteElements(selectedIds)}>
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </Button>
        </div>
      </div>
    );
  }

  // ── 3. Single Element Properties ────────────────────────────────────
  if (!selectedElement) return null;

  const update = (updates: Record<string, unknown>, commit = false) => {
    updateElement(selectedElement.id, updates);
    if (commit) pushHistory();
  };
  const isText = selectedElement.type === 'text';
  const isImage = selectedElement.type === 'image';
  const isPathOrLine = selectedElement.type === 'line' || selectedElement.type === 'path';

  const typeIcons: Record<string, React.ReactNode> = {
    rect: <Square className="w-4 h-4" />,
    circle: <Circle className="w-4 h-4" />,
    text: <Type className="w-4 h-4" />,
    image: <ImageIcon className="w-4 h-4" />,
    triangle: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2}>
        <path d="M12 3L22 21H2z" />
      </svg>
    ),
    line: <PenLine className="w-4 h-4" />,
    path: <Sparkles className="w-4 h-4" />,
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={selectedElement.id}
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 16 }}
        transition={{ duration: 0.18 }}
        className="w-[var(--spacing-panel)] h-full bg-white dark:bg-surface-900 text-surface-900 dark:text-white border-l border-surface-200 dark:border-white/10 flex flex-col overflow-y-auto shrink-0 transition-colors"
      >
        {/* ── Header ── */}
        <div className="p-4 border-b border-surface-100 dark:border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="text-brand-500 shrink-0">{typeIcons[selectedElement.type] || <Square className="w-4 h-4" />}</span>
            <input
              value={selectedElement.name}
              onChange={(e) => update({ name: e.target.value })}
              onBlur={() => pushHistory()}
              aria-label="Element name"
              className="w-full text-sm font-semibold bg-transparent border-none outline-none focus:bg-surface-50 rounded px-1 -ml-1 truncate"
            />
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => {
                updateElement(selectedElement.id, { visible: !selectedElement.visible });
                pushHistory();
              }}
              className="p-1.5 rounded-lg hover:bg-surface-100 transition-colors text-surface-800/50 hover:text-surface-900"
              title={selectedElement.visible ? 'Hide layer' : 'Show layer'}
            >
              {selectedElement.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-amber-500" />}
            </button>
            <button
              onClick={() => {
                // Allow toggling locked state directly in store even when locked
                useCanvasStore.setState(s => {
                  const target = s.elements.find(e => e.id === selectedElement.id);
                  if (target) target.locked = !target.locked;
                });
                pushHistory();
              }}
              className="p-1.5 rounded-lg hover:bg-surface-100 transition-colors text-surface-800/50 hover:text-surface-900"
              title={selectedElement.locked ? 'Unlock layer' : 'Lock layer'}
            >
              {selectedElement.locked ? <Lock className="w-3.5 h-3.5 text-amber-500" /> : <Unlock className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={deselectAll}
              className="p-1.5 rounded-lg hover:bg-surface-100 transition-colors text-surface-800/50 hover:text-surface-900"
              title="Deselect (Esc)"
              aria-label="Deselect element"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {selectedElement.locked && (
          <div className="mx-4 mt-3 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>Layer is locked. Unlock above to edit.</span>
          </div>
        )}

        {/* ── Align on Canvas ── */}
        <Section title="Align to Artboard" icon={<AlignCenter className="w-3.5 h-3.5" />}>
          <div className="grid grid-cols-6 gap-1">
            <button onClick={() => alignSelected('left')} title="Align Left" className="h-7 rounded bg-surface-100 dark:bg-white/10 hover:bg-brand-50 dark:hover:bg-brand-500/25 hover:text-brand-600 dark:hover:text-brand-300 flex items-center justify-center"><AlignStartVertical className="w-3.5 h-3.5" /></button>
            <button onClick={() => alignSelected('center')} title="Center Horizontally" className="h-7 rounded bg-surface-100 dark:bg-white/10 hover:bg-brand-50 dark:hover:bg-brand-500/25 hover:text-brand-600 dark:hover:text-brand-300 flex items-center justify-center"><AlignHorizontalJustifyCenter className="w-3.5 h-3.5" /></button>
            <button onClick={() => alignSelected('right')} title="Align Right" className="h-7 rounded bg-surface-100 dark:bg-white/10 hover:bg-brand-50 dark:hover:bg-brand-500/25 hover:text-brand-600 dark:hover:text-brand-300 flex items-center justify-center"><AlignEndVertical className="w-3.5 h-3.5" /></button>
            <button onClick={() => alignSelected('top')} title="Align Top" className="h-7 rounded bg-surface-100 dark:bg-white/10 hover:bg-brand-50 dark:hover:bg-brand-500/25 hover:text-brand-600 dark:hover:text-brand-300 flex items-center justify-center"><AlignStartHorizontal className="w-3.5 h-3.5" /></button>
            <button onClick={() => alignSelected('middle')} title="Center Vertically" className="h-7 rounded bg-surface-100 dark:bg-white/10 hover:bg-brand-50 dark:hover:bg-brand-500/25 hover:text-brand-600 dark:hover:text-brand-300 flex items-center justify-center"><AlignVerticalJustifyCenter className="w-3.5 h-3.5" /></button>
            <button onClick={() => alignSelected('bottom')} title="Align Bottom" className="h-7 rounded bg-surface-100 dark:bg-white/10 hover:bg-brand-50 dark:hover:bg-brand-500/25 hover:text-brand-600 dark:hover:text-brand-300 flex items-center justify-center"><AlignEndHorizontal className="w-3.5 h-3.5" /></button>
          </div>
        </Section>

        {/* ── Position ── */}
        <Section title="Position" icon={<Move className="w-3.5 h-3.5" />}>
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="X" type="number" value={Math.round(selectedElement.x)}
              onChange={(e) => update({ x: Number(e.target.value) })}
              onBlur={() => pushHistory()}
              suffix="px"
            />
            <Input
              label="Y" type="number" value={Math.round(selectedElement.y)}
              onChange={(e) => update({ y: Number(e.target.value) })}
              onBlur={() => pushHistory()}
              suffix="px"
            />
          </div>
        </Section>

        {/* ── Size ── */}
        <Section title="Size" icon={<Maximize2 className="w-3.5 h-3.5" />}>
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="W" type="number" min={4} value={Math.round(selectedElement.width)}
              onChange={(e) => update({ width: Math.max(4, Number(e.target.value)) })}
              onBlur={() => pushHistory()}
              suffix="px"
            />
            <Input
              label="H" type="number" min={4} value={Math.round(selectedElement.height)}
              onChange={(e) => update({ height: Math.max(4, Number(e.target.value)) })}
              onBlur={() => pushHistory()}
              suffix="px"
            />
          </div>
        </Section>

        {/* ── Rotation ── */}
        <Section title="Rotation" icon={<RotateCw className="w-3.5 h-3.5" />}>
          <Slider
            label="Angle"
            icon={<RotateCw className="w-3 h-3" />}
            value={Math.round(selectedElement.rotation)}
            min={0} max={360} step={1}
            onChange={(v) => update({ rotation: v })}
            onCommit={() => pushHistory()}
            suffix="°"
          />
        </Section>

        {/* ── Appearance ── */}
        <Section title="Appearance" icon={<Palette className="w-3.5 h-3.5" />}>
          {!isPathOrLine && (
            <ColorPicker
              label="Fill Color"
              icon={<PaintBucket className="w-3 h-3" />}
              value={selectedElement.fill}
              onChange={(v) => update({ fill: v }, true)}
              presets={[...DEFAULT_ELEMENT_COLORS]}
            />
          )}
          <Slider
            label="Transparency / Opacity"
            icon={<Droplets className="w-3 h-3" />}
            value={Math.round(selectedElement.opacity * 100)}
            min={0} max={100} step={1}
            onChange={(v) => update({ opacity: v / 100 })}
            onCommit={() => pushHistory()}
            suffix="%"
          />
          {!isText && !isPathOrLine && (
            <Slider
              label="Border Radius"
              icon={<div className="w-3 h-3 rounded-sm border border-current" />}
              value={selectedElement.borderRadius}
              min={0} max={200} step={1}
              onChange={(v) => update({ borderRadius: v })}
              onCommit={() => pushHistory()}
              suffix="px"
            />
          )}
        </Section>

        {/* ── Stroke ── */}
        <Section title="Stroke & Border" icon={<PenLine className="w-3.5 h-3.5" />} defaultOpen={isPathOrLine}>
          <ColorPicker
            label="Stroke Color"
            icon={<PenLine className="w-3 h-3" />}
            value={selectedElement.stroke}
            onChange={(v) => update({ stroke: v }, true)}
          />
          <Slider
            label="Stroke Width"
            icon={<PenLine className="w-3 h-3" />}
            value={selectedElement.strokeWidth}
            min={0} max={24} step={0.5}
            onChange={(v) => update({ strokeWidth: v })}
            onCommit={() => pushHistory()}
            suffix="px"
          />
        </Section>

        {/* ── Shadow ── */}
        <Section title="Drop Shadow" icon={<SunDim className="w-3.5 h-3.5" />} defaultOpen={false}>
          <ColorPicker
            label="Shadow Color"
            icon={<SunDim className="w-3 h-3" />}
            value={selectedElement.shadow?.color || 'rgba(15, 23, 42, 0.25)'}
            onChange={(v) => update({
              shadow: {
                color: v,
                blur: selectedElement.shadow?.blur ?? 12,
                offsetX: selectedElement.shadow?.offsetX ?? 0,
                offsetY: selectedElement.shadow?.offsetY ?? 6,
              },
            }, true)}
          />
          <Slider
            label="Blur"
            icon={<Droplets className="w-3 h-3" />}
            value={selectedElement.shadow?.blur ?? 0}
            min={0} max={60} step={1}
            onChange={(v) => update({
              shadow: {
                color: selectedElement.shadow?.color || 'rgba(15, 23, 42, 0.25)',
                blur: v,
                offsetX: selectedElement.shadow?.offsetX ?? 0,
                offsetY: selectedElement.shadow?.offsetY ?? 6,
              },
            })}
            onCommit={() => pushHistory()}
            suffix="px"
          />
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Offset X" type="number"
              value={selectedElement.shadow?.offsetX ?? 0}
              onChange={(e) => update({
                shadow: {
                  color: selectedElement.shadow?.color || 'rgba(15, 23, 42, 0.25)',
                  blur: selectedElement.shadow?.blur ?? 12,
                  offsetX: Number(e.target.value),
                  offsetY: selectedElement.shadow?.offsetY ?? 6,
                },
              })}
              onBlur={() => pushHistory()}
              suffix="px"
            />
            <Input
              label="Offset Y" type="number"
              value={selectedElement.shadow?.offsetY ?? 0}
              onChange={(e) => update({
                shadow: {
                  color: selectedElement.shadow?.color || 'rgba(15, 23, 42, 0.25)',
                  blur: selectedElement.shadow?.blur ?? 12,
                  offsetX: selectedElement.shadow?.offsetX ?? 0,
                  offsetY: Number(e.target.value),
                },
              })}
              onBlur={() => pushHistory()}
              suffix="px"
            />
          </div>
        </Section>

        {/* ── Typography (text elements only) ── */}
        {isText && (
          <Section title="Typography" icon={<Type className="w-3.5 h-3.5" />}>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-surface-800/70">Text Content</label>
              <textarea
                rows={2}
                value={selectedElement.text || ''}
                onChange={(e) => update({ text: e.target.value })}
                onBlur={() => pushHistory()}
                className="w-full p-2 text-sm bg-surface-100 border border-surface-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-400 resize-y"
              />
            </div>
            <Select
              label="Font Family"
              value={selectedElement.fontFamily || 'Inter'}
              options={FONT_FAMILIES.map(f => ({ label: f, value: f }))}
              onChange={(v) => update({ fontFamily: v }, true)}
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Font Size" type="number" min={8} max={400}
                value={selectedElement.fontSize || 24}
                onChange={(e) => update({ fontSize: Math.max(8, Number(e.target.value)) })}
                onBlur={() => pushHistory()}
                suffix="px"
              />
              <Select
                label="Weight"
                value={selectedElement.fontWeight || '400'}
                options={[
                  { label: 'Light', value: '300' }, { label: 'Regular', value: '400' },
                  { label: 'Medium', value: '500' }, { label: 'Semi Bold', value: '600' },
                  { label: 'Bold', value: '700' }, { label: 'Extra Bold', value: '800' },
                ]}
                onChange={(v) => update({ fontWeight: v }, true)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-xs font-medium text-surface-800/70 mb-1.5 block">Align</span>
                <div className="flex gap-1">
                  {(['left', 'center', 'right'] as const).map(align => (
                    <button
                      key={align}
                      onClick={() => update({ textAlign: align }, true)}
                      className={`flex-1 h-8 flex items-center justify-center rounded-lg transition-colors ${
                        selectedElement.textAlign === align ? 'bg-brand-100 text-brand-600' : 'bg-surface-100 text-surface-800/50 hover:bg-surface-200'
                      }`}
                    >
                      {align === 'left' && <AlignLeft className="w-4 h-4" />}
                      {align === 'center' && <AlignCenter className="w-4 h-4" />}
                      {align === 'right' && <AlignRight className="w-4 h-4" />}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="text-xs font-medium text-surface-800/70 mb-1.5 block">Style</span>
                <div className="flex gap-1">
                  <button
                    onClick={() => update({ fontStyle: selectedElement.fontStyle === 'italic' ? 'normal' : 'italic' }, true)}
                    className={`flex-1 h-8 flex items-center justify-center rounded-lg transition-colors ${
                      selectedElement.fontStyle === 'italic' ? 'bg-brand-100 text-brand-600' : 'bg-surface-100 text-surface-800/50 hover:bg-surface-200'
                    }`}
                  >
                    <Italic className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => update({ textDecoration: selectedElement.textDecoration === 'underline' ? 'none' : 'underline' }, true)}
                    className={`flex-1 h-8 flex items-center justify-center rounded-lg transition-colors ${
                      selectedElement.textDecoration === 'underline' ? 'bg-brand-100 text-brand-600' : 'bg-surface-100 text-surface-800/50 hover:bg-surface-200'
                    }`}
                  >
                    <Underline className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </Section>
        )}

        {/* ── Image Source ── */}
        {isImage && (
          <Section title="Image Source" icon={<ImageIcon className="w-3.5 h-3.5" />}>
            <Input
              label="Image URL"
              value={selectedElement.src || ''}
              onChange={(e) => update({ src: e.target.value })}
              onBlur={() => pushHistory()}
              placeholder="https://..."
            />
            <Button variant="secondary" size="sm" className="w-full" onClick={() => {
              const input = document.createElement('input');
              input.type = 'file'; input.accept = 'image/*';
              input.onchange = (e) => {
                const file = (e.target as HTMLInputElement).files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = () => update({ src: reader.result as string }, true);
                  reader.readAsDataURL(file);
                }
              };
              input.click();
            }}>
              <ImageIcon className="w-4 h-4" /> Upload Image
            </Button>
          </Section>
        )}

        {/* ── Layer Order ── */}
        <Section title="Layer Order" icon={<Layers className="w-3.5 h-3.5" />}>
          <div className="grid grid-cols-2 gap-1.5">
            <Button size="xs" variant="secondary" onClick={() => reorderElement(selectedElement.id, 'front')} className="text-xs">
              <ArrowUpToLine className="w-3 h-3" /> To Front
            </Button>
            <Button size="xs" variant="secondary" onClick={() => reorderElement(selectedElement.id, 'back')} className="text-xs">
              <ArrowDownToLine className="w-3 h-3" /> To Back
            </Button>
            <Button size="xs" variant="secondary" onClick={() => reorderElement(selectedElement.id, 'forward')} className="text-xs">
              <ArrowUp className="w-3 h-3" /> Forward
            </Button>
            <Button size="xs" variant="secondary" onClick={() => reorderElement(selectedElement.id, 'backward')} className="text-xs">
              <ArrowDown className="w-3 h-3" /> Backward
            </Button>
          </div>
        </Section>

        {/* ── Actions ── */}
        <div className="p-4 mt-auto border-t border-surface-100 flex gap-2">
          <Button size="sm" variant="secondary" className="flex-1" onClick={() => duplicateElements([selectedElement.id])}>
            <Copy className="w-3.5 h-3.5" /> Duplicate
          </Button>
          <Button size="sm" variant="danger" className="flex-1" onClick={() => deleteElements([selectedElement.id])}>
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </Button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
