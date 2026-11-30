/* ═══════════════════════════════════════════════════════════════════
   CanvasEditor — Full Canva-Grade Interactive Vector & Design Studio
   Zero coordinate offset bugs · 8-handle resize · Rotation · Pan/Zoom
   Snap guides · Inline text editing · Pencil paths · 3D Mockup · Export
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FileCode, FileImage, FileJson } from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { PropertiesPanel } from '@/components/layout/PropertiesPanel';
import { Modal, Button } from '@/components/ui';
import { StagePreview3D } from '@/components/three/StagePreview3D';
import { useCanvasStore } from '@/stores/canvas-store';
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts';
import {
  renderScene, renderToOffscreenCanvas, hitTestElement, hitTestHandle,
  exportCanvasImage, exportCanvasSVG, type HandleId, type SnapGuide,
} from './CanvasRenderer';
import { AssetsDrawer } from './AssetsDrawer';
import { Toolbar } from './Toolbar';
import type { CanvasElement } from '@/types';
import { toast } from 'sonner';

type DragMode =
  | { kind: 'none' }
  | { kind: 'pan'; startX: number; startY: number; origPanX: number; origPanY: number }
  | { kind: 'move'; startX: number; startY: number; origins: Record<string, { x: number; y: number }> }
  | { kind: 'resize'; id: string; handle: HandleId; startX: number; startY: number; orig: { x: number; y: number; w: number; h: number } }
  | { kind: 'rotate'; id: string; cx: number; cy: number }
  | { kind: 'create'; id: string; startX: number; startY: number }
  | { kind: 'marquee'; startX: number; startY: number; currX: number; currY: number }
  | { kind: 'pencil'; points: { x: number; y: number }[] };

export function CanvasEditor() {
  useKeyboardShortcuts(true);

  const {
    width, height, backgroundColor, zoom, panX, panY,
    showGrid, snapToGrid, gridSize,
    elements, selectedIds, hoveredId, activeTool,
    setZoom, setPan, setActiveTool, addElement, updateElement,
    selectElements, deselectAll, setHovered, deleteElements, pushHistory,
  } = useCanvasStore();

  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<DragMode>({ kind: 'none' });
  const [spacePressed, setSpacePressed] = useState(false);
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);
  const [marquee, setMarquee] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [draftPath, setDraftPath] = useState<{ points: { x: number; y: number }[]; stroke: string; strokeWidth: number } | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [canvasOffset, setCanvasOffset] = useState({ left: 0, top: 0 });
  const [exportOpen, setExportOpen] = useState(false);
  const [preview3DOpen, setPreview3DOpen] = useState(false);
  const [redrawTick, setRedrawTick] = useState(0);

  // Measure canvas stage offset relative to viewport for floating toolbar
  const updateOffset = useCallback(() => {
    if (!viewportRef.current || !canvasRef.current) return;
    const vRect = viewportRef.current.getBoundingClientRect();
    const cRect = canvasRef.current.getBoundingClientRect();
    setCanvasOffset({ left: cRect.left - vRect.left, top: cRect.top - vRect.top });
  }, []);

  useEffect(() => {
    updateOffset();
    window.addEventListener('resize', updateOffset);
    return () => window.removeEventListener('resize', updateOffset);
  }, [zoom, panX, panY, width, height, updateOffset]);

  // Auto-fit artboard nicely into available viewport when artboard dimensions change
  useEffect(() => {
    if (!viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const fit = Math.min(0.95, (rect.width - 72) / width, (rect.height - 72) / height);
      if (fit > 0.1) setZoom(Number(fit.toFixed(2)));
      setPan(0, 0);
    }
  }, [width, height, setZoom, setPan]);

  // Listen to EditorHeader custom events (Export & 3D Stage)
  useEffect(() => {
    const onExport = () => setExportOpen(true);
    const on3D = () => setPreview3DOpen(true);
    window.addEventListener('cribble:open-export', onExport);
    window.addEventListener('cribble:toggle-3d', on3D);
    return () => {
      window.removeEventListener('cribble:open-export', onExport);
      window.removeEventListener('cribble:toggle-3d', on3D);
    };
  }, []);

  // Spacebar panning + tool single-key shortcuts
  useEffect(() => {
    // Escape clears inline text editing too
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditingTextId(null);
        deselectAll();
        setActiveTool('select');
        dragRef.current = { kind: 'none' };
        setSnapGuides([]);
        setMarquee(null);
        setDraftPath(null);
        return;
      }
      const t = e.target as HTMLElement;
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable) return;
      if (e.code === 'Space') { e.preventDefault(); setSpacePressed(true); }
      if (!e.ctrlKey && !e.metaKey) {
        const keyMap: Record<string, typeof activeTool> = {
          v: 'select', h: 'hand', r: 'rect', o: 'circle',
          y: 'triangle', l: 'line', t: 'text', i: 'image', p: 'pencil', e: 'eraser',
        };
        const mapped = keyMap[e.key.toLowerCase()];
        if (mapped) setActiveTool(mapped);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [setActiveTool, deselectAll]);

  // Render canvas via requestAnimationFrame
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const raf = requestAnimationFrame(() => {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderScene(
        ctx,
        {
          width, height, backgroundColor, elements, selectedIds, hoveredId,
          showGrid, gridSize, snapGuides, marquee, draftPath,
        },
        () => setRedrawTick(t => t + 1)
      );
      ctx.restore();
    });
    return () => cancelAnimationFrame(raf);
  }, [width, height, backgroundColor, elements, selectedIds, hoveredId, showGrid, gridSize, snapGuides, marquee, draftPath, redrawTick]);

  // Convert client pointer event to exact canvas coordinates
  const toCanvasCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * width,
      y: ((clientY - rect.top) / rect.height) * height,
    };
  };

  const findTopElementAt = (px: number, py: number): CanvasElement | null => {
    for (let i = elements.length - 1; i >= 0; i--) {
      if (hitTestElement(elements[i], px, py)) return elements[i];
    }
    return null;
  };

  const computeSnap = (movingId: string, rawX: number, rawY: number, w: number, h: number) => {
    const guides: SnapGuide[] = [];
    let x = rawX;
    let y = rawY;
    const thresh = 6;

    if (snapToGrid) {
      x = Math.round(x / gridSize) * gridSize;
      y = Math.round(y / gridSize) * gridSize;
    }

    const candX = [width / 2];
    const candY = [height / 2];
    for (const other of elements) {
      if (other.id === movingId || !other.visible) continue;
      candX.push(other.x, other.x + other.width / 2, other.x + other.width);
      candY.push(other.y, other.y + other.height / 2, other.y + other.height);
    }

    for (const cx of candX) {
      if (Math.abs(x - cx) < thresh) { x = cx; guides.push({ axis: 'x', pos: cx }); break; }
      if (Math.abs(x + w / 2 - cx) < thresh) { x = cx - w / 2; guides.push({ axis: 'x', pos: cx }); break; }
      if (Math.abs(x + w - cx) < thresh) { x = cx - w; guides.push({ axis: 'x', pos: cx }); break; }
    }
    for (const cy of candY) {
      if (Math.abs(y - cy) < thresh) { y = cy; guides.push({ axis: 'y', pos: cy }); break; }
      if (Math.abs(y + h / 2 - cy) < thresh) { y = cy - h / 2; guides.push({ axis: 'y', pos: cy }); break; }
      if (Math.abs(y + h - cy) < thresh) { y = cy - h; guides.push({ axis: 'y', pos: cy }); break; }
    }
    return { x, y, guides };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (editingTextId) setEditingTextId(null);

    // Pan mode (Hand tool, Space held, or Middle Mouse)
    if (activeTool === 'hand' || spacePressed || e.button === 1) {
      dragRef.current = { kind: 'pan', startX: e.clientX, startY: e.clientY, origPanX: panX, origPanY: panY };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    const pt = toCanvasCoords(e.clientX, e.clientY);

    // Eraser tool
    if (activeTool === 'eraser') {
      const hit = findTopElementAt(pt.x, pt.y);
      if (hit) {
        deleteElements([hit.id]);
        toast.info(`Removed "${hit.name}"`);
      }
      return;
    }

    // Pencil freehand tool
    if (activeTool === 'pencil') {
      dragRef.current = { kind: 'pencil', points: [pt] };
      setDraftPath({ points: [pt], stroke: '#6C5CE7', strokeWidth: 4 });
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    // Image tool -> prompt upload immediately at click point
    if (activeTool === 'image') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (ev) => {
        const file = (ev.target as HTMLInputElement).files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          addElement({ type: 'image', x: pt.x - 150, y: pt.y - 100, width: 300, height: 200, src: reader.result as string });
          setActiveTool('select');
        };
        reader.readAsDataURL(file);
      };
      input.click();
      return;
    }

    // Creation tools (rect, circle, triangle, line, text)
    if (activeTool !== 'select') {
      if (activeTool === 'text') {
        const newId = addElement({ type: 'text', x: pt.x, y: pt.y, width: 240, height: 50, text: 'Double-click to edit' });
        setActiveTool('select');
        setEditingTextId(newId);
        return;
      }
      const newId = addElement({
        type: activeTool,
        x: pt.x,
        y: pt.y,
        width: 4,
        height: activeTool === 'line' ? 4 : 4,
      });
      dragRef.current = { kind: 'create', id: newId, startX: pt.x, startY: pt.y };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    // Select tool — check handles of single selected element first
    if (selectedIds.length === 1) {
      const selEl = elements.find(el => el.id === selectedIds[0]);
      if (selEl && !selEl.locked) {
        const h = hitTestHandle(selEl, pt.x, pt.y, 10 / zoom);
        if (h === 'rotate') {
          dragRef.current = { kind: 'rotate', id: selEl.id, cx: selEl.x + selEl.width / 2, cy: selEl.y + selEl.height / 2 };
          e.currentTarget.setPointerCapture(e.pointerId);
          return;
        }
        if (h) {
          dragRef.current = {
            kind: 'resize', id: selEl.id, handle: h, startX: pt.x, startY: pt.y,
            orig: { x: selEl.x, y: selEl.y, w: selEl.width, h: selEl.height },
          };
          e.currentTarget.setPointerCapture(e.pointerId);
          return;
        }
      }
    }

    // Check element hit
    const hit = findTopElementAt(pt.x, pt.y);
    if (hit) {
      let nextSelected = selectedIds;
      if (e.shiftKey) {
        nextSelected = selectedIds.includes(hit.id)
          ? selectedIds.filter(id => id !== hit.id)
          : [...selectedIds, hit.id];
        selectElements(nextSelected);
      } else if (!selectedIds.includes(hit.id)) {
        nextSelected = [hit.id];
        selectElements(nextSelected);
      }

      const origins: Record<string, { x: number; y: number }> = {};
      for (const el of elements) {
        if (nextSelected.includes(el.id) && !el.locked) {
          origins[el.id] = { x: el.x, y: el.y };
        }
      }
      if (Object.keys(origins).length > 0) {
        dragRef.current = { kind: 'move', startX: pt.x, startY: pt.y, origins };
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      return;
    }

    // Empty canvas click -> deselect + start marquee
    deselectAll();
    dragRef.current = { kind: 'marquee', startX: pt.x, startY: pt.y, currX: pt.x, currY: pt.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;

    if (drag.kind === 'pan') {
      setPan(drag.origPanX + (e.clientX - drag.startX), drag.origPanY + (e.clientY - drag.startY));
      return;
    }

    const pt = toCanvasCoords(e.clientX, e.clientY);

    if (drag.kind === 'none') {
      if (activeTool === 'select') {
        const hit = findTopElementAt(pt.x, pt.y);
        setHovered(hit ? hit.id : null);
      }
      return;
    }

    if (drag.kind === 'pencil') {
      const next = [...drag.points, pt];
      drag.points = next;
      setDraftPath({ points: next, stroke: '#6C5CE7', strokeWidth: 4 });
      return;
    }

    if (drag.kind === 'create') {
      const x = Math.min(drag.startX, pt.x);
      const y = Math.min(drag.startY, pt.y);
      const w = Math.max(12, Math.abs(pt.x - drag.startX));
      const h = Math.max(12, Math.abs(pt.y - drag.startY));
      updateElement(drag.id, { x, y, width: w, height: h });
      return;
    }

    if (drag.kind === 'move') {
      const dx = pt.x - drag.startX;
      const dy = pt.y - drag.startY;
      const ids = Object.keys(drag.origins);
      if (ids.length === 1) {
        const id = ids[0];
        const el = elements.find(item => item.id === id);
        if (el) {
          const snapped = computeSnap(id, drag.origins[id].x + dx, drag.origins[id].y + dy, el.width, el.height);
          updateElement(id, { x: snapped.x, y: snapped.y });
          setSnapGuides(snapped.guides);
        }
      } else {
        for (const id of ids) {
          updateElement(id, { x: drag.origins[id].x + dx, y: drag.origins[id].y + dy });
        }
      }
      return;
    }

    if (drag.kind === 'resize') {
      const dx = pt.x - drag.startX;
      const dy = pt.y - drag.startY;
      let { x, y, w, h } = drag.orig;

      if (drag.handle.includes('e')) w = Math.max(12, drag.orig.w + dx);
      if (drag.handle.includes('s')) h = Math.max(12, drag.orig.h + dy);
      if (drag.handle.includes('w')) {
        const nextW = Math.max(12, drag.orig.w - dx);
        x = drag.orig.x + (drag.orig.w - nextW);
        w = nextW;
      }
      if (drag.handle.includes('n')) {
        const nextH = Math.max(12, drag.orig.h - dy);
        y = drag.orig.y + (drag.orig.h - nextH);
        h = nextH;
      }
      updateElement(drag.id, { x, y, width: w, height: h });
      return;
    }

    if (drag.kind === 'rotate') {
      const angle = (Math.atan2(pt.y - drag.cy, pt.x - drag.cx) * 180) / Math.PI + 90;
      const normalized = ((Math.round(angle) % 360) + 360) % 360;
      updateElement(drag.id, { rotation: e.shiftKey ? Math.round(normalized / 15) * 15 : normalized });
      return;
    }

    if (drag.kind === 'marquee') {
      drag.currX = pt.x;
      drag.currY = pt.y;
      setMarquee({
        x: Math.min(drag.startX, pt.x),
        y: Math.min(drag.startY, pt.y),
        w: Math.abs(pt.x - drag.startX),
        h: Math.abs(pt.y - drag.startY),
      });
    }
  };

  const handlePointerUp = (e?: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    try {
      if (drag.kind === 'pan' && e) {
        const moved = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
        if (moved < 4) deselectAll();
      } else if (drag.kind === 'pencil' && drag.points.length > 2) {
        const xs = drag.points.map(p => p.x);
        const ys = drag.points.map(p => p.y);
        const minX = Math.min(...xs);
        const minY = Math.min(...ys);
        const w = Math.max(10, Math.max(...xs) - minX);
        const h = Math.max(10, Math.max(...ys) - minY);
        const normPts = drag.points.map(p => ({ x: (p.x - minX) / w, y: (p.y - minY) / h }));
        addElement({ type: 'path', x: minX, y: minY, width: w, height: h, points: normPts, stroke: '#6C5CE7', strokeWidth: 4 });
      } else if (drag.kind === 'create') {
        const created = useCanvasStore.getState().elements.find(el => el.id === drag.id);
        if (created && created.width < 15 && created.height < 15) {
          updateElement(drag.id, { width: 140, height: created.type === 'line' ? 4 : 140 });
        }
        setActiveTool('select');
        pushHistory();
      } else if (drag.kind === 'move' || drag.kind === 'resize' || drag.kind === 'rotate') {
        pushHistory();
      } else if (drag.kind === 'marquee') {
        const mx = Math.min(drag.startX, drag.currX);
        const my = Math.min(drag.startY, drag.currY);
        const mw = Math.abs(drag.currX - drag.startX);
        const mh = Math.abs(drag.currY - drag.startY);
        if (mw > 5 && mh > 5) {
          const hits = elements.filter(el =>
            el.visible &&
            el.x < mx + mw &&
            el.x + el.width > mx &&
            el.y < my + mh &&
            el.y + el.height > my
          );
          selectElements(hits.map(h => h.id));
        }
      }
    } finally {
      if (e && e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      dragRef.current = { kind: 'none' };
      setSnapGuides([]);
      setMarquee(null);
      setDraftPath(null);
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const pt = toCanvasCoords(e.clientX, e.clientY);
    const hit = findTopElementAt(pt.x, pt.y);
    if (hit && hit.type === 'text' && !hit.locked) {
      setEditingTextId(hit.id);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      setZoom(zoom + (e.deltaY < 0 ? 0.08 : -0.08));
    } else {
      setPan(panX - e.deltaX * 0.5, panY - e.deltaY * 0.5);
    }
  };

  const editingTextEl = editingTextId ? elements.find(el => el.id === editingTextId) : null;

  return (
    <div className="flex-1 flex h-full min-h-0 overflow-hidden bg-surface-950">
      <Sidebar />
      <AssetsDrawer />

      {/* Central Interactive Artboard Viewport */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onWheel={handleWheel}
        className="flex-1 relative overflow-hidden bg-[#141721] editor-grid flex items-center justify-center"
        style={{
          cursor:
            activeTool === 'hand' || spacePressed ? 'grab' :
            activeTool === 'select' ? 'default' : 'crosshair',
        }}
      >
        <div
          style={{
            transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
            transformOrigin: 'center center',
          }}
          className="relative shadow-[0_24px_80px_rgba(0,0,0,0.6)] rounded-sm ring-1 ring-white/10"
        >
          <canvas
            ref={canvasRef}
            style={{ width: `${width}px`, height: `${height}px` }}
            className="block rounded-sm"
          />

          {/* Inline Double-Click Text Editor Overlay */}
          {editingTextEl && (
            <textarea
              autoFocus
              value={editingTextEl.text || ''}
              onChange={(e) => updateElement(editingTextEl.id, { text: e.target.value })}
              onBlur={() => { setEditingTextId(null); pushHistory(); }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  setEditingTextId(null);
                  pushHistory();
                  deselectAll();
                }
              }}
              onPointerDown={(e) => e.stopPropagation()}
              style={{
                position: 'absolute',
                left: editingTextEl.x,
                top: editingTextEl.y,
                width: editingTextEl.width,
                height: editingTextEl.height,
                fontSize: editingTextEl.fontSize || 24,
                fontFamily: editingTextEl.fontFamily || 'Inter',
                fontWeight: editingTextEl.fontWeight || '400',
                color: editingTextEl.fill || '#111827',
                textAlign: editingTextEl.textAlign || 'left',
              }}
              className="bg-white/90 border-2 border-brand-500 rounded px-1 outline-none resize-none leading-tight shadow-lg z-30"
            />
          )}
        </div>

        {/* Floating Quick Toolbar above selection */}
        <Toolbar zoom={zoom} canvasOffsetLeft={canvasOffset.left} canvasOffsetTop={canvasOffset.top} />
      </div>

      {/* Right Internal Sidebar — Properties Panel */}
      <PropertiesPanel />

      {/* Export Dialog (HCI Rule 4: Closure) */}
      <Modal open={exportOpen} onClose={() => setExportOpen(false)} title="Export Design">
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-surface-50 border border-surface-200 text-xs text-surface-800/70 flex justify-between">
            <span>Artboard Dimensions</span>
            <span className="font-mono font-semibold text-surface-900">{width} × {height} px</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <Button
              variant="primary"
              className="flex-col h-auto py-4 gap-1.5"
              onClick={() => {
                exportCanvasImage(width, height, backgroundColor, elements, 'png');
                setExportOpen(false);
                toast.success('Exported PNG image');
              }}
            >
              <FileImage className="w-5 h-5" />
              <span className="text-xs font-semibold">PNG (Lossless)</span>
            </Button>
            <Button
              variant="secondary"
              className="flex-col h-auto py-4 gap-1.5"
              onClick={() => {
                exportCanvasSVG(width, height, backgroundColor, elements);
                setExportOpen(false);
                toast.success('Exported SVG vector');
              }}
            >
              <FileCode className="w-5 h-5 text-brand-600" />
              <span className="text-xs font-semibold">SVG (Vector)</span>
            </Button>
            <Button
              variant="outline"
              className="flex-col h-auto py-4 gap-1.5"
              onClick={() => {
                const json = JSON.stringify({ width, height, backgroundColor, elements }, null, 2);
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url; a.download = 'cribble-project.json'; a.click();
                URL.revokeObjectURL(url);
                setExportOpen(false);
                toast.success('Exported JSON source');
              }}
            >
              <FileJson className="w-5 h-5 text-emerald-600" />
              <span className="text-xs font-semibold">JSON Project</span>
            </Button>
          </div>
          <div className="flex justify-end pt-2">
            <Button variant="ghost" size="sm" onClick={() => setExportOpen(false)}>
              <Download className="w-3.5 h-3.5" /> Close
            </Button>
          </div>
        </div>
      </Modal>

      {/* Three.js 3D Stage Mockup Modal */}
      <StagePreview3D
        open={preview3DOpen}
        onClose={() => setPreview3DOpen(false)}
        aspectRatio={width / Math.max(1, height)}
        getCanvasDataUrl={() => {
          const off = renderToOffscreenCanvas(width, height, backgroundColor, elements);
          return off.toDataURL('image/png');
        }}
      />
    </div>
  );
}
