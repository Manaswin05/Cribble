'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CanvasLayer, DesignTool, STITCH_IMAGES } from './types';
import { ResilientImage } from './ResilientImage';
import { createProceduralSculptureDataUrl } from './media-utils';
import { DimensionSelector } from './DimensionSelector';
import { DimensionPreset } from './dimensions';

export interface DrawnPath {
  id: string;
  d: string;
  stroke: string;
  width: number;
}

interface DesignStudioProps {
  layers: CanvasLayer[];
  setLayers: React.Dispatch<React.SetStateAction<CanvasLayer[]>>;
  drawnPaths: DrawnPath[];
  setDrawnPaths: React.Dispatch<React.SetStateAction<DrawnPath[]>>;
  artboardSize: { label: string; width: number; height: number };
  onResizeArtboard: (preset: DimensionPreset) => void;
  exportTarget: 'PNG' | 'SVG' | 'JSON';
  setExportTarget: (target: 'PNG' | 'SVG' | 'JSON') => void;
  onMarkDirty: () => void;
  onTriggerExport: (target: 'PNG' | 'SVG' | 'JSON') => void;
}

const COLOR_SWATCHES = ['#84AAFF', '#FF8B70', '#FFB77B', '#E2E2EB', '#1E1F26'];

export const DesignStudio: React.FC<DesignStudioProps> = ({
  layers,
  setLayers,
  drawnPaths,
  setDrawnPaths,
  artboardSize,
  onResizeArtboard,
  exportTarget,
  setExportTarget,
  onMarkDirty,
  onTriggerExport,
}) => {
  const [activeTool, setActiveTool] = useState<DesignTool>('select');
  const [show3DStage, setShow3DStage] = useState(true);
  const [snapGuides, setSnapGuides] = useState(true);
  const [zoom, setZoom] = useState(85);
  const [sidebarTab, setSidebarTab] = useState<'properties' | 'layers'>('properties');
  const [selectedId, setSelectedId] = useState<string>('hero-sculpture');
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [orbitDeg, setOrbitDeg] = useState(28);
  const [isOrbitDragging, setIsOrbitDragging] = useState(false);

  // Undo / Redo history
  const [history, setHistory] = useState<CanvasLayer[][]>([]);
  const [redoStack, setRedoStack] = useState<CanvasLayer[][]>([]);

  const [activeStroke, setActiveStroke] = useState<string | null>(null);

  // Dragging or resizing layer on artboard
  const [dragState, setDragState] = useState<{
    mode: 'move' | 'resize';
    id: string;
    handle?: 'se' | 'ne' | 'sw' | 'nw';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const artboardRef = useRef<HTMLDivElement | null>(null);
  const canvas3DRef = useRef<HTMLCanvasElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const selectedLayer = layers.find((l) => l.id === selectedId) ?? layers[0];

  // Ensure hero sculpture has a CORS-safe procedural fallback if needed
  useEffect(() => {
    setLayers((prev) =>
      prev.map((l) =>
        l.id === 'hero-sculpture' && !l.imageUrl
          ? { ...l, imageUrl: createProceduralSculptureDataUrl() || STITCH_IMAGES.sculptureLayer }
          : l
      )
    );
  }, [setLayers]);

  const pushHistory = (snapshot: CanvasLayer[]) => {
    setHistory((prev) => [...prev.slice(-19), snapshot]);
    setRedoStack([]);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setRedoStack((prev) => [...prev, layers]);
    setLayers(previous);
    setHistory((prev) => prev.slice(0, -1));
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setHistory((prev) => [...prev, layers]);
    setLayers(next);
    setRedoStack((prev) => prev.slice(0, -1));
  };

  // Interactive 3D wireframe preview canvas
  useEffect(() => {
    if (!show3DStage) return;
    const canvas = canvas3DRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let angle = (orbitDeg * Math.PI) / 180;

    const vertices: Array<[number, number, number]> = [
      [-1, -1, -1],
      [1, -1, -1],
      [1, 1, -1],
      [-1, 1, -1],
      [-1, -1, 1],
      [1, -1, 1],
      [1, 1, 1],
      [-1, 1, 1],
    ];
    const edges: Array<[number, number]> = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];

    const render = () => {
      if (!isOrbitDragging) {
        angle += 0.008;
      } else {
        angle = (orbitDeg * Math.PI) / 180;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const cosY = Math.cos(angle);
      const sinY = Math.sin(angle);
      const cosX = Math.cos(0.45);
      const sinX = Math.sin(0.45);

      const project = (v: [number, number, number], scale: number) => {
        const x1 = v[0] * cosY - v[2] * sinY;
        const z1 = v[0] * sinY + v[2] * cosY;
        const y2 = v[1] * cosX - z1 * sinX;
        const z2 = v[1] * sinX + z1 * cosX;
        const factor = 3.2 / (3.2 + z2 * 0.6);
        return [w / 2 + x1 * scale * factor, h / 2 + y2 * scale * factor] as [number, number];
      };

      const outerPts = vertices.map((v) => project(v, 22));
      ctx.strokeStyle = '#84AAFF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const [a, b] of edges) {
        ctx.moveTo(outerPts[a][0], outerPts[a][1]);
        ctx.lineTo(outerPts[b][0], outerPts[b][1]);
      }
      ctx.stroke();

      const innerPts = vertices.map((v) => project([v[0] * 0.52, v[1] * 0.52, v[2] * 0.52], 22));
      ctx.strokeStyle = '#FF8B70';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (const [a, b] of edges) {
        ctx.moveTo(innerPts[a][0], innerPts[a][1]);
        ctx.lineTo(innerPts[b][0], innerPts[b][1]);
      }
      ctx.stroke();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [show3DStage, isOrbitDragging, orbitDeg]);

  const updateSelectedLayer = (patch: Partial<CanvasLayer>, recordHistory = false) => {
    if (!selectedLayer) return;
    if (recordHistory) {
      pushHistory(layers);
    }
    setLayers((prev) => prev.map((l) => (l.id === selectedLayer.id ? { ...l, ...patch } : l)));
    onMarkDirty();
  };

  const handleDeleteSelected = () => {
    if (!selectedLayer || layers.length <= 1) return;
    pushHistory(layers);
    const remaining = layers.filter((l) => l.id !== selectedLayer.id);
    setLayers(remaining);
    setSelectedId(remaining[0]?.id ?? '');
    onMarkDirty();
  };

  const handleAddShape = (tool: DesignTool) => {
    setActiveTool(tool);
    if (tool === 'select' || tool === 'pencil') return;

    pushHistory(layers);
    const id = `layer-${Date.now()}`;
    const count = layers.length + 1;
    let newLayer: CanvasLayer;

    if (tool === 'text') {
      newLayer = {
        id,
        name: `Type_Block_0${count}.txt`,
        type: 'text',
        x: 120,
        y: 120,
        w: 240,
        h: 56,
        rotation: 0,
        radius: 4,
        fill: '#E2E2EB',
        opacity: 100,
        strokeWidth: 0,
        text: 'Editorial Display Block',
        visible: true,
        locked: false,
      };
    } else if (tool === 'ellipse') {
      newLayer = {
        id,
        name: `Ellipse_0${count}.svg`,
        type: 'ellipse',
        x: 180,
        y: 140,
        w: 110,
        h: 110,
        rotation: 0,
        radius: 999,
        fill: '#FF8B70',
        opacity: 85,
        strokeWidth: 2,
        visible: true,
        locked: false,
      };
    } else {
      newLayer = {
        id,
        name: tool === 'roundRect' ? `Card_Frame_0${count}.svg` : `Rect_0${count}.svg`,
        type: 'rect',
        x: 140,
        y: 110,
        w: 150,
        h: 96,
        rotation: 0,
        radius: tool === 'roundRect' ? 12 : 2,
        fill: '#84AAFF',
        opacity: 25,
        strokeWidth: 2,
        visible: true,
        locked: false,
      };
    }

    setLayers((prev) => [...prev, newLayer]);
    setSelectedId(id);
    setActiveTool('select');
    onMarkDirty();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      pushHistory(layers);
      const id = `img-${Date.now()}`;
      const newLayer: CanvasLayer = {
        id,
        name: file.name,
        type: 'image',
        x: 200,
        y: 110,
        w: 260,
        h: 180,
        rotation: 0,
        radius: 6,
        fill: '#84AAFF',
        opacity: 100,
        strokeWidth: 2,
        imageUrl: dataUrl,
        visible: true,
        locked: false,
      };
      setLayers((prev) => [...prev, newLayer]);
      setSelectedId(id);
      setActiveTool('select');
      onMarkDirty();
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleArtboardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeTool !== 'pencil' || !artboardRef.current) return;
    const rect = artboardRef.current.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 760);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 475);
    setActiveStroke(`M ${x} ${y}`);
  };

  const handleArtboardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeTool === 'pencil' && activeStroke && artboardRef.current) {
      const rect = artboardRef.current.getBoundingClientRect();
      const x = Math.round(((e.clientX - rect.left) / rect.width) * 760);
      const y = Math.round(((e.clientY - rect.top) / rect.height) * 475);
      setActiveStroke((prev) => `${prev} L ${x} ${y}`);
      return;
    }

    if (dragState) {
      const scale = zoom / 85;
      const dx = (e.clientX - dragState.startX) / scale;
      const dy = (e.clientY - dragState.startY) / scale;

      if (dragState.mode === 'move') {
        let nextX = Math.round(dragState.origX + dx);
        // Smart center snap guide
        if (snapGuides && Math.abs(nextX + dragState.origW / 2 - 380) < 10) {
          nextX = Math.round(380 - dragState.origW / 2);
        }
        setLayers((prev) =>
          prev.map((l) =>
            l.id === dragState.id
              ? { ...l, x: nextX, y: Math.round(dragState.origY + dy) }
              : l
          )
        );
      } else if (dragState.mode === 'resize') {
        const nextW = Math.max(24, Math.round(dragState.origW + dx));
        const nextH = Math.max(24, Math.round(dragState.origH + dy));
        setLayers((prev) =>
          prev.map((l) =>
            l.id === dragState.id ? { ...l, w: nextW, h: nextH } : l
          )
        );
      }
    }
  };

  const handleArtboardPointerUp = () => {
    if (activeTool === 'pencil' && activeStroke) {
      setDrawnPaths((prev) => [
        ...prev,
        {
          id: `stroke-${Date.now()}`,
          d: activeStroke,
          stroke: selectedLayer?.fill || '#84AAFF',
          width: selectedLayer?.strokeWidth || 2.5,
        },
      ]);
      setActiveStroke(null);
      onMarkDirty();
    }
    if (dragState) {
      setDragState(null);
      onMarkDirty();
    }
  };

  const toolButtons: Array<{ id: DesignTool; label: string; icon: string }> = [
    { id: 'select', label: 'Select and Move (V)', icon: 'near_me' },
    { id: 'rect', label: 'Rectangle Shape (R)', icon: 'rectangle' },
    { id: 'roundRect', label: 'Rounded Rectangle (U)', icon: 'rounded_corner' },
    { id: 'ellipse', label: 'Ellipse Shape (O)', icon: 'circle' },
    { id: 'text', label: 'Typography Tool (T)', icon: 'title' },
    { id: 'pencil', label: 'Freehand Pencil Path (P)', icon: 'draw' },
  ];

  const heroLayer = layers.find((l) => l.id === 'hero-sculpture');
  const headlineLayer = layers.find((l) => l.id === 'headline-block');
  const extraLayers = layers.filter((l) => l.id !== 'hero-sculpture' && l.id !== 'headline-block');

  return (
    <div className="flex-1 grid grid-cols-[52px_1fr_296px] min-h-0">
      {/* Left Tool Rail */}
      <aside
        aria-label="Canvas Tools"
        className="bg-surface-container-low border-r border-outline-variant py-gutter-md flex flex-col items-center justify-between"
      >
        <div className="flex flex-col items-center gap-gutter-sm">
          {toolButtons.map((tool) => {
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                aria-label={tool.label}
                title={tool.label}
                onClick={() => handleAddShape(tool.id)}
                className={`w-9 h-9 rounded-sm border flex items-center justify-center transition-colors duration-state-change cursor-pointer ${
                  active
                    ? 'bg-primary/15 text-primary border-primary'
                    : 'bg-surface-container text-on-surface-variant border-outline-variant hover:text-on-surface hover:bg-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {tool.icon}
                </span>
              </button>
            );
          })}

          <div className="w-6 border-t border-outline-variant my-1" />

          {/* Upload Real Image onto Canvas */}
          <button
            type="button"
            aria-label="Add Photo to Canvas"
            title="Add Photo to Canvas"
            onClick={() => imageInputRef.current?.click()}
            className="w-9 h-9 rounded-sm border bg-surface-container text-on-surface-variant border-outline-variant hover:text-primary hover:border-primary flex items-center justify-center cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add_photo_alternate
            </span>
          </button>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />

          <button
            type="button"
            aria-label="Delete Selected Layer"
            title="Delete Selected Layer"
            disabled={!selectedLayer || layers.length <= 1}
            onClick={handleDeleteSelected}
            className="w-9 h-9 rounded-sm border bg-surface-container text-on-surface-variant border-outline-variant hover:text-secondary hover:border-secondary disabled:opacity-40 flex items-center justify-center cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              delete
            </span>
          </button>
        </div>

        <div className="flex flex-col items-center gap-gutter-sm">
          <button
            type="button"
            aria-label="Undo"
            title="Undo"
            disabled={history.length === 0}
            onClick={handleUndo}
            className="w-9 h-9 rounded-sm border bg-surface-container text-on-surface-variant border-outline-variant hover:text-on-surface hover:bg-surface-container-high disabled:opacity-40 flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              undo
            </span>
          </button>
          <button
            type="button"
            aria-label="Redo"
            title="Redo"
            disabled={redoStack.length === 0}
            onClick={handleRedo}
            className="w-9 h-9 rounded-sm border bg-surface-container text-on-surface-variant border-outline-variant hover:text-on-surface hover:bg-surface-container-high disabled:opacity-40 flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              redo
            </span>
          </button>
        </div>
      </aside>

      {/* Center Infinite Artboard */}
      <main
        onPointerMove={handleArtboardPointerMove}
        onPointerUp={handleArtboardPointerUp}
        className="relative bg-surface-container-lowest overflow-hidden flex flex-col justify-between p-gutter-xl select-none"
        style={{
          backgroundImage: 'radial-gradient(#282A30 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        {/* Top Artboard Info & Zoom Controls */}
        <div className="flex items-center justify-between z-20">
          <DimensionSelector
            currentLabel={artboardSize.label}
            width={artboardSize.width}
            height={artboardSize.height}
            onSelect={onResizeArtboard}
          />

          <div className="inline-flex items-center gap-gutter-xs p-gutter-xs rounded bg-surface-container-low border border-outline-variant">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(50, z - 10))}
              className="text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                remove
              </span>
            </button>
            <span className="font-mono text-mono-sm text-on-surface px-gutter-xs tabular-nums">{zoom}%</span>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(135, z + 10))}
              className="text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                add
              </span>
            </button>
          </div>
        </div>

        {/* Artboard Container */}
        <div
          ref={artboardRef}
          onPointerDown={handleArtboardPointerDown}
          style={{
            transform: `scale(${zoom / 85})`,
            aspectRatio: `${artboardSize.width} / ${artboardSize.height}`,
          }}
          className={`relative mx-auto my-auto w-full max-w-[760px] max-h-[62vh] rounded bg-surface-container border border-outline-variant p-gutter-xl flex flex-col justify-between overflow-hidden transition-transform duration-state-change ${
            activeTool === 'pencil' ? 'cursor-crosshair' : ''
          }`}
        >
          {/* Smart Alignment Snap Guides */}
          {snapGuides && (
            <>
              <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-secondary pointer-events-none z-10" />
              <div className="absolute inset-x-0 top-[44%] border-t border-dashed border-secondary/70 pointer-events-none z-10" />
              <div className="absolute top-3 left-[51%] px-gutter-xs py-0.5 rounded-sm bg-secondary text-on-secondary font-mono text-mono-sm tabular-nums z-10 pointer-events-none">
                24px
              </div>
            </>
          )}

          {/* Freehand Drawing Overlay Layer */}
          <svg
            viewBox="0 0 760 475"
            className="absolute inset-0 w-full h-full pointer-events-none z-20"
            aria-hidden="true"
          >
            {drawnPaths.slice(1).map((p) => (
              <path
                key={p.id}
                d={p.d}
                fill="none"
                stroke={p.stroke}
                strokeWidth={p.width}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            {activeStroke && (
              <path
                d={activeStroke}
                fill="none"
                stroke="#FF8B70"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>

          {/* Artboard Top Strip */}
          <div className="flex items-center justify-between z-0">
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-primary/15 text-primary border border-primary/40 font-mono text-mono-sm">
              CRIBBLE EDITION · 02
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant">ERC-721 READY</span>
          </div>

          {/* Core Artboard Grid */}
          <div className="grid grid-cols-[1.2fr_1fr] gap-gutter-xl items-center my-auto z-10">
            {/* Headline & Freehand Vector Stroke */}
            {headlineLayer && headlineLayer.visible && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedId(headlineLayer.id);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setEditingTextId(headlineLayer.id);
                }}
                style={{
                  transform: `translate(${headlineLayer.x - 48}px, ${headlineLayer.y - 120}px) rotate(${headlineLayer.rotation}deg)`,
                  opacity: headlineLayer.opacity / 100,
                }}
                className={`flex flex-col gap-gutter-md cursor-pointer p-1 rounded-sm transition-colors ${
                  selectedId === headlineLayer.id
                    ? 'ring-1 ring-primary/80 bg-primary/5'
                    : 'hover:ring-1 hover:ring-outline-variant'
                }`}
              >
                {editingTextId === headlineLayer.id ? (
                  <input
                    autoFocus
                    value={headlineLayer.text || ''}
                    onChange={(e) => updateSelectedLayer({ text: e.target.value })}
                    onBlur={() => setEditingTextId(null)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setEditingTextId(null);
                    }}
                    className="font-headline text-display-lg text-on-surface bg-surface-container-lowest border border-primary rounded-sm px-2 py-1 focus:outline-none"
                  />
                ) : (
                  <h1 className="font-headline text-display-lg text-on-surface text-balance" title="Double-click to edit headline">
                    {headlineLayer.text || 'Sculpt Vector & 3D'}
                  </h1>
                )}
                <p className="font-body text-body-md text-on-surface-variant text-pretty max-w-prose">
                  {headlineLayer.subtext}
                </p>
                <svg
                  viewBox="0 0 220 36"
                  className="w-48 h-8 overflow-visible"
                  aria-label="Freehand vector stroke"
                >
                  <path
                    d={drawnPaths[0]?.d || 'M 4 24 C 38 4, 72 34, 114 14 C 148 -2, 178 28, 214 10'}
                    fill="none"
                    stroke="#84AAFF"
                    strokeWidth={selectedLayer?.strokeWidth ?? 2.5}
                    strokeLinecap="round"
                  />
                  <circle cx="4" cy="24" r="3" fill="#FF8B70" />
                  <circle cx="114" cy="14" r="3" fill="#FF8B70" />
                  <circle cx="214" cy="10" r="3" fill="#FF8B70" />
                </svg>
              </div>
            )}

            {/* Selected Sculpture Layer with 8-Handle Resize & Rotation Handle */}
            {heroLayer && heroLayer.visible && (
              <div
                onPointerDown={(e) => {
                  if (activeTool !== 'select' || heroLayer.locked) return;
                  e.stopPropagation();
                  setSelectedId(heroLayer.id);
                  pushHistory(layers);
                  setDragState({
                    mode: 'move',
                    id: heroLayer.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: heroLayer.x,
                    origY: heroLayer.y,
                    origW: heroLayer.w,
                    origH: heroLayer.h,
                  });
                }}
                style={{
                  transform: `translate(${heroLayer.x - 640}px, ${heroLayer.y - 184}px) rotate(${heroLayer.rotation}deg)`,
                  opacity: heroLayer.opacity / 100,
                  borderRadius: `${heroLayer.radius}px`,
                }}
                className={`relative p-gutter-xs bg-surface-container-lowest cursor-move select-none ${
                  selectedId === heroLayer.id
                    ? 'border-2 border-primary'
                    : 'border border-outline-variant hover:border-primary/60'
                }`}
              >
                {selectedId === heroLayer.id && (
                  <>
                    <button
                      type="button"
                      aria-label="Rotate 15 degrees"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateSelectedLayer({ rotation: (heroLayer.rotation + 15) % 360 }, true);
                      }}
                      className="absolute -top-7 left-1/2 -translate-x-1/2 flex flex-col items-center cursor-pointer"
                    >
                      <span className="w-4 h-4 rounded-full bg-surface-container-low border-2 border-primary flex items-center justify-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                      </span>
                      <span className="w-px h-3 bg-primary" />
                    </button>

                    <span className="absolute -top-1.5 -left-1.5 w-2.5 h-2.5 bg-on-surface border border-primary rounded-sm" />
                    <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-on-surface border border-primary rounded-sm" />
                    <span className="absolute -top-1.5 -right-1.5 w-2.5 h-2.5 bg-on-surface border border-primary rounded-sm" />
                    <span className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-2.5 h-2.5 bg-on-surface border border-primary rounded-sm" />
                    <span className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-2.5 bg-on-surface border border-primary rounded-sm" />
                    <span className="absolute -bottom-1.5 -left-1.5 w-2.5 h-2.5 bg-on-surface border border-primary rounded-sm" />
                    <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-on-surface border border-primary rounded-sm" />
                    <span className="absolute -bottom-1.5 -right-1.5 w-2.5 h-2.5 bg-on-surface border border-primary rounded-sm" />
                  </>
                )}

                <ResilientImage
                  src={heroLayer.imageUrl || STITCH_IMAGES.sculptureLayer}
                  alt="3D glassmorphic sculpture vector layer"
                  className="w-full aspect-[4/3] object-cover rounded-sm"
                  fallbackLabel="Hero_Sculpture.png"
                />
              </div>
            )}
          </div>

          {/* User-Added Dynamic Canvas Layers (Shapes, Text, Uploaded Photos) */}
          {extraLayers
            .filter((l) => l.visible)
            .map((layer) => (
              <div
                key={layer.id}
                onPointerDown={(e) => {
                  if (activeTool !== 'select' || layer.locked) return;
                  e.stopPropagation();
                  setSelectedId(layer.id);
                  pushHistory(layers);
                  setDragState({
                    mode: 'move',
                    id: layer.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: layer.x,
                    origY: layer.y,
                    origW: layer.w,
                    origH: layer.h,
                  });
                }}
                onDoubleClick={(e) => {
                  if (layer.type === 'text') {
                    e.stopPropagation();
                    setSelectedId(layer.id);
                    setEditingTextId(layer.id);
                  }
                }}
                style={{
                  left: `${layer.x}px`,
                  top: `${layer.y}px`,
                  width: `${layer.w}px`,
                  height: `${layer.h}px`,
                  transform: `rotate(${layer.rotation}deg)`,
                  borderRadius: layer.type === 'ellipse' ? '9999px' : `${layer.radius}px`,
                  backgroundColor:
                    layer.type === 'text' || layer.type === 'image' ? 'transparent' : `${layer.fill}33`,
                  borderColor: selectedId === layer.id ? '#84AAFF' : layer.fill,
                  borderWidth: `${layer.type === 'image' && selectedId !== layer.id ? 0 : Math.max(1, layer.strokeWidth)}px`,
                  opacity: layer.opacity / 100,
                }}
                className="absolute z-20 flex items-center justify-center cursor-move select-none border overflow-hidden"
              >
                {layer.type === 'image' && layer.imageUrl && (
                  <img
                    src={layer.imageUrl}
                    alt={layer.name}
                    className="w-full h-full object-cover pointer-events-none"
                    style={{ borderRadius: `${layer.radius}px` }}
                  />
                )}
                {layer.type === 'text' &&
                  (editingTextId === layer.id ? (
                    <input
                      autoFocus
                      value={layer.text || ''}
                      onChange={(e) => updateSelectedLayer({ text: e.target.value })}
                      onBlur={() => setEditingTextId(null)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') setEditingTextId(null);
                      }}
                      className="w-full bg-surface-container-lowest text-on-surface font-headline text-headline-md px-2 py-1 border border-primary focus:outline-none"
                    />
                  ) : (
                    <span
                      className="font-headline text-headline-md px-2 truncate"
                      style={{ color: layer.fill }}
                      title="Double-click to edit text"
                    >
                      {layer.text}
                    </span>
                  ))}

                {/* Interactive SE Resize Handle */}
                {selectedId === layer.id && !layer.locked && (
                  <span
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      pushHistory(layers);
                      setDragState({
                        mode: 'resize',
                        id: layer.id,
                        handle: 'se',
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: layer.x,
                        origY: layer.y,
                        origW: layer.w,
                        origH: layer.h,
                      });
                    }}
                    title="Drag to resize"
                    className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-primary border border-on-primary cursor-nwse-resize"
                  />
                )}
              </div>
            ))}

          {/* Artboard Footer */}
          <div className="flex items-center justify-between z-0 pt-gutter-sm border-t border-outline-variant">
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              {layers.length} Layers · {drawnPaths.length} Freehand Path{drawnPaths.length > 1 ? 's' : ''}
            </span>
            <span className="font-mono text-mono-sm text-primary">SVG / PNG / JSON</span>
          </div>
        </div>

        {/* Floating Three.js 3D Stage Preview Inset */}
        <div className="flex items-end justify-between z-10">
          {show3DStage ? (
            <div className="w-64 rounded bg-surface-container-low border border-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-gutter-xs">
                  <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                    view_in_ar
                  </span>
                  <span className="font-label text-label-lg text-on-surface">Three.js 3D Stage</span>
                </div>
                <span className="font-mono text-mono-sm text-primary tabular-nums">60 FPS</span>
              </div>
              <div
                onPointerDown={() => setIsOrbitDragging(true)}
                onPointerMove={(e) => {
                  if (isOrbitDragging) {
                    setOrbitDeg((prev) => (prev + Math.round(e.movementX)) % 360);
                  }
                }}
                onPointerUp={() => setIsOrbitDragging(false)}
                onPointerLeave={() => setIsOrbitDragging(false)}
                title="Drag horizontally to orbit 3D mesh"
                className="h-20 rounded-sm bg-surface-container-lowest border border-outline-variant flex items-center justify-center relative overflow-hidden cursor-ew-resize"
              >
                <canvas ref={canvas3DRef} width={238} height={80} className="w-full h-full" />
                <span className="absolute bottom-1 right-2 font-mono text-mono-sm text-outline tabular-nums pointer-events-none">
                  Orbit: {((orbitDeg % 360) + 360) % 360}°
                </span>
              </div>
            </div>
          ) : (
            <div />
          )}

          <div className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded bg-surface-container-low border border-outline-variant">
            <button
              type="button"
              onClick={() => setShow3DStage((s) => !s)}
              className={`font-label text-label-md flex items-center gap-gutter-xs cursor-pointer ${
                show3DStage ? 'text-on-surface hover:text-primary' : 'text-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {show3DStage ? '3d_rotation' : 'visibility_off'}
              </span>
              <span>{show3DStage ? 'Hide 3D' : 'Show 3D'}</span>
            </button>
            <span className="text-outline-variant">|</span>
            <button
              type="button"
              onClick={() => setSnapGuides((s) => !s)}
              className={`font-label text-label-md flex items-center gap-gutter-xs cursor-pointer ${
                snapGuides ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                grid_on
              </span>
              <span>Snap Guides</span>
            </button>
          </div>
        </div>
      </main>

      {/* Right Properties & Layers Inspector */}
      <aside
        aria-label="Design Inspector"
        className="bg-surface-container-low border-l border-outline-variant flex flex-col min-h-0 overflow-y-auto"
      >
        <div className="p-gutter-sm border-b border-outline-variant grid grid-cols-2 gap-gutter-xs">
          <button
            type="button"
            onClick={() => setSidebarTab('properties')}
            className={`py-gutter-xs rounded-sm font-label text-label-lg cursor-pointer transition-colors ${
              sidebarTab === 'properties'
                ? 'bg-surface-container-high text-on-surface'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Properties
          </button>
          <button
            type="button"
            onClick={() => setSidebarTab('layers')}
            className={`py-gutter-xs rounded-sm font-label text-label-lg cursor-pointer transition-colors ${
              sidebarTab === 'layers'
                ? 'bg-surface-container-high text-on-surface'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Layers ({layers.length})
          </button>
        </div>

        {sidebarTab === 'properties' && selectedLayer ? (
          <div className="p-gutter-md flex flex-col gap-gutter-md">
            {/* Transform */}
            <article className="rounded bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between">
                <div className="flex items-center gap-gutter-xs">
                  <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                    transform
                  </span>
                  <h2 className="font-title text-title-sm text-on-surface">Transform</h2>
                </div>
                <span className="font-mono text-mono-sm text-outline truncate max-w-[110px]">
                  {selectedLayer.name}
                </span>
              </header>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className="flex items-center justify-between px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant focus-within:border-primary">
                  <span className="font-label text-label-sm text-outline">X</span>
                  <input
                    type="number"
                    value={selectedLayer.x}
                    onChange={(e) => updateSelectedLayer({ x: Number(e.target.value) || 0 })}
                    className="w-16 bg-transparent text-right font-mono text-mono-sm text-on-surface tabular-nums focus:outline-none"
                  />
                </label>
                <label className="flex items-center justify-between px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant focus-within:border-primary">
                  <span className="font-label text-label-sm text-outline">Y</span>
                  <input
                    type="number"
                    value={selectedLayer.y}
                    onChange={(e) => updateSelectedLayer({ y: Number(e.target.value) || 0 })}
                    className="w-16 bg-transparent text-right font-mono text-mono-sm text-on-surface tabular-nums focus:outline-none"
                  />
                </label>
                <label className="flex items-center justify-between px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant focus-within:border-primary">
                  <span className="font-label text-label-sm text-outline">W</span>
                  <input
                    type="number"
                    value={selectedLayer.w}
                    onChange={(e) => updateSelectedLayer({ w: Math.max(16, Number(e.target.value) || 16) })}
                    className="w-16 bg-transparent text-right font-mono text-mono-sm text-on-surface tabular-nums focus:outline-none"
                  />
                </label>
                <label className="flex items-center justify-between px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant focus-within:border-primary">
                  <span className="font-label text-label-sm text-outline">H</span>
                  <input
                    type="number"
                    value={selectedLayer.h}
                    onChange={(e) => updateSelectedLayer({ h: Math.max(16, Number(e.target.value) || 16) })}
                    className="w-16 bg-transparent text-right font-mono text-mono-sm text-on-surface tabular-nums focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className="flex items-center justify-between px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant focus-within:border-primary">
                  <span className="material-symbols-outlined text-[14px] text-outline" aria-hidden="true">
                    rotate_right
                  </span>
                  <div className="flex items-center">
                    <input
                      type="number"
                      value={selectedLayer.rotation}
                      onChange={(e) => updateSelectedLayer({ rotation: Number(e.target.value) || 0 })}
                      className="w-10 bg-transparent text-right font-mono text-mono-sm text-on-surface tabular-nums focus:outline-none"
                    />
                    <span className="font-mono text-mono-sm text-outline">°</span>
                  </div>
                </label>
                <label className="flex items-center justify-between px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant focus-within:border-primary">
                  <span className="material-symbols-outlined text-[14px] text-outline" aria-hidden="true">
                    rounded_corner
                  </span>
                  <div className="flex items-center">
                    <input
                      type="number"
                      value={selectedLayer.radius}
                      onChange={(e) => updateSelectedLayer({ radius: Math.max(0, Number(e.target.value) || 0) })}
                      className="w-10 bg-transparent text-right font-mono text-mono-sm text-on-surface tabular-nums focus:outline-none"
                    />
                    <span className="font-mono text-mono-sm text-outline">px</span>
                  </div>
                </label>
              </div>
            </article>

            {/* Appearance */}
            <article className="rounded bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <header className="flex items-center gap-gutter-xs">
                <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                  palette
                </span>
                <h2 className="font-title text-title-sm text-on-surface">Appearance</h2>
              </header>

              <div className="flex items-center justify-between px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant">
                <div className="flex items-center gap-gutter-sm">
                  <span
                    className="w-4 h-4 rounded-sm border border-outline-variant"
                    style={{ backgroundColor: selectedLayer.fill }}
                  />
                  <span className="font-mono text-mono-sm text-on-surface">{selectedLayer.fill}</span>
                </div>
                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  {selectedLayer.opacity}%
                </span>
              </div>

              <div className="flex items-center gap-gutter-xs pt-gutter-xs">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select fill color ${hex}`}
                    onClick={() => updateSelectedLayer({ fill: hex }, true)}
                    style={{ backgroundColor: hex }}
                    className={`w-6 h-6 rounded-sm border cursor-pointer ${
                      selectedLayer.fill === hex ? 'border-on-surface ring-1 ring-primary' : 'border-outline-variant'
                    }`}
                  />
                ))}
              </div>

              <label className="flex flex-col gap-gutter-xs pt-gutter-xs">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-on-surface-variant">Opacity</span>
                  <span className="font-mono text-mono-sm text-primary tabular-nums">
                    {selectedLayer.opacity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={selectedLayer.opacity}
                  onChange={(e) => updateSelectedLayer({ opacity: Number(e.target.value) })}
                  className="w-full h-1.5 rounded-full bg-surface-container-highest accent-primary cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-on-surface-variant">Stroke Width</span>
                  <span className="font-mono text-mono-sm text-primary tabular-nums">
                    {selectedLayer.strokeWidth} px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={12}
                  step={0.5}
                  value={selectedLayer.strokeWidth}
                  onChange={(e) => updateSelectedLayer({ strokeWidth: Number(e.target.value) })}
                  className="w-full h-1.5 rounded-full bg-surface-container-highest accent-primary cursor-pointer"
                />
              </label>
            </article>

            {/* Export Target */}
            <article className="rounded bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between">
                <div className="flex items-center gap-gutter-xs">
                  <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                    ios_share
                  </span>
                  <h2 className="font-title text-title-sm text-on-surface">Export Target</h2>
                </div>
                <button
                  type="button"
                  onClick={() => onTriggerExport(exportTarget)}
                  className="font-label text-label-md text-primary hover:underline cursor-pointer"
                >
                  Download
                </button>
              </header>
              <div className="grid grid-cols-3 gap-gutter-xs">
                {(['PNG', 'SVG', 'JSON'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setExportTarget(fmt)}
                    className={`py-gutter-xs rounded-sm border font-mono text-mono-sm cursor-pointer transition-colors ${
                      exportTarget === fmt
                        ? 'bg-primary/15 border-primary text-primary'
                        : 'bg-surface-container-lowest border-outline-variant text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </article>
          </div>
        ) : (
          <div className="p-gutter-md flex flex-col gap-gutter-xs overflow-y-auto">
            {layers.map((layer) => {
              const isSel = layer.id === selectedId;
              return (
                <div
                  key={layer.id}
                  onClick={() => setSelectedId(layer.id)}
                  className={`flex items-center justify-between px-gutter-sm py-gutter-sm rounded-sm border cursor-pointer transition-colors ${
                    isSel
                      ? 'bg-primary/15 border-primary text-on-surface'
                      : 'bg-surface-container border-outline-variant text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                      {layer.type === 'image'
                        ? 'image'
                        : layer.type === 'text'
                        ? 'title'
                        : layer.type === 'ellipse'
                        ? 'circle'
                        : 'layers'}
                    </span>
                    <span className="font-mono text-mono-sm truncate">{layer.name}</span>
                  </div>
                  <div className="flex items-center gap-gutter-xs shrink-0">
                    <button
                      type="button"
                      aria-label={layer.visible ? 'Hide layer' : 'Show layer'}
                      onClick={(e) => {
                        e.stopPropagation();
                        setLayers((prev) =>
                          prev.map((l) => (l.id === layer.id ? { ...l, visible: !l.visible } : l))
                        );
                      }}
                      className="text-on-surface-variant hover:text-on-surface cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        {layer.visible ? 'visibility' : 'visibility_off'}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={layer.locked ? 'Unlock layer' : 'Lock layer'}
                      onClick={(e) => {
                        e.stopPropagation();
                        setLayers((prev) =>
                          prev.map((l) => (l.id === layer.id ? { ...l, locked: !l.locked } : l))
                        );
                      }}
                      className="text-on-surface-variant hover:text-on-surface cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        {layer.locked ? 'lock' : 'lock_open'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </aside>
    </div>
  );
};
