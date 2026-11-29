/* ═══════════════════════════════════════════════════════════════════
   PhotoEditor — Full Image Studio inspired by @unlayer/react-image-editor
   Supports ref API (getImage, hasChanges, reset), non-destructive undo/redo,
   live split Before/After comparison, aspect cropper, brush & text overlays.
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  SlidersHorizontal, Sparkles, Crop, PenTool, Type, Upload,
  RotateCw, RotateCcw, FlipHorizontal2, FlipVertical2,
  SplitSquareHorizontal, Undo2, Redo2, Check, X, Download, Image as ImageIcon
} from 'lucide-react';
import { Button, Input, Modal, Slider, ColorPicker, Tooltip } from '@/components/ui';
import { DEFAULT_FILTERS } from '@/lib/constants';
import type { CropRegion, PhotoFilters } from '@/types';
import { FilterPanel } from './FilterPanel';
import { AdjustmentPanel } from './AdjustmentPanel';
import {
  buildCssFilter, createDemoPhotoDataUrl, renderProcessedPhoto, type PhotoAnnotation,
} from './photo-pipeline';
import { cn, deepClone, downloadBlob, generateId } from '@/lib/utils';
import { toast } from 'sonner';

export interface PhotoEditorRef {
  getImage: () => Promise<{ dataUrl: string; blob: Blob | null }>;
  hasChanges: () => boolean;
  reset: () => void;
}

interface PhotoSnapshot {
  filters: PhotoFilters;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
  borderRadius: number;
  crop: CropRegion | null;
  annotations: PhotoAnnotation[];
}

type PhotoToolTab = 'adjust' | 'filters' | 'crop' | 'annotate';

const INITIAL_SNAP: PhotoSnapshot = {
  filters: { ...DEFAULT_FILTERS },
  rotation: 0,
  flipH: false,
  flipV: false,
  borderRadius: 0,
  crop: null,
  annotations: [],
};

export const PhotoEditor = forwardRef<PhotoEditorRef>((_, ref) => {
  const [imageSrc, setImageSrc] = useState<string>('');
  const [snap, setSnap] = useState<PhotoSnapshot>(INITIAL_SNAP);
  const [history, setHistory] = useState<PhotoSnapshot[]>([INITIAL_SNAP]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<PhotoToolTab>('adjust');
  const [activePreset, setActivePreset] = useState('None');
  const [zoom, setZoom] = useState(100);
  const [compareMode, setCompareMode] = useState(false);
  const [comparePos, setComparePos] = useState(50);

  // Interactive crop state
  const [cropDraft, setCropDraft] = useState<CropRegion>({ x: 0.1, y: 0.1, width: 0.8, height: 0.8 });
  const [isCropping, setIsCropping] = useState(false);

  // Annotations (brush + text)
  const [brushMode, setBrushMode] = useState(false);
  const [brushColor, setBrushColor] = useState('#FFFFFF');
  const [brushSize, setBrushSize] = useState(8);
  const [textDraft, setTextDraft] = useState('Studio Edition');
  const [exportOpen, setExportOpen] = useState(false);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const drawingPtsRef = useRef<{ x: number; y: number }[] | null>(null);

  // Load demo photo on first mount so user can test immediately
  useEffect(() => {
    setImageSrc(createDemoPhotoDataUrl());
  }, []);

  // Listen to global Export trigger from EditorHeader
  useEffect(() => {
    const handler = () => setExportOpen(true);
    window.addEventListener('cribble:open-export', handler);
    return () => window.removeEventListener('cribble:open-export', handler);
  }, []);

  const commitSnapshot = (next: PhotoSnapshot) => {
    const sliced = history.slice(0, historyIdx + 1);
    sliced.push(deepClone(next));
    setHistory(sliced);
    setHistoryIdx(sliced.length - 1);
    setSnap(next);
  };

  const undo = () => {
    if (historyIdx <= 0) return;
    const prev = history[historyIdx - 1];
    setHistoryIdx(historyIdx - 1);
    setSnap(deepClone(prev));
  };

  const redo = () => {
    if (historyIdx >= history.length - 1) return;
    const next = history[historyIdx + 1];
    setHistoryIdx(historyIdx + 1);
    setSnap(deepClone(next));
  };

  const getProcessedCanvas = async (): Promise<HTMLCanvasElement | null> => {
    if (!imageSrc) return null;
    const img = imgRef.current || new Image();
    if (!img.src) img.src = imageSrc;
    if (!img.complete) {
      await new Promise<void>(res => { img.onload = () => res(); });
    }
    return renderProcessedPhoto(img, snap);
  };

  useImperativeHandle(ref, () => ({
    getImage: async () => {
      const c = await getProcessedCanvas();
      if (!c) return { dataUrl: '', blob: null };
      const dataUrl = c.toDataURL('image/png');
      const blob = await new Promise<Blob | null>(res => c.toBlob(res, 'image/png'));
      return { dataUrl, blob };
    },
    hasChanges: () => historyIdx > 0,
    reset: () => {
      setSnap(INITIAL_SNAP);
      setHistory([INITIAL_SNAP]);
      setHistoryIdx(0);
      setActivePreset('None');
    },
  }));

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      setImageSrc(reader.result as string);
      setSnap(INITIAL_SNAP);
      setHistory([INITIAL_SNAP]);
      setHistoryIdx(0);
      toast.success(`Loaded "${file.name}"`);
    };
    reader.readAsDataURL(file);
  };

  const applyAspectCrop = (ratio: number | null) => {
    if (!ratio) {
      setCropDraft({ x: 0.1, y: 0.1, width: 0.8, height: 0.8 });
      return;
    }
    if (ratio >= 1) {
      const w = 0.85;
      const h = Math.min(0.85, w / ratio);
      setCropDraft({ x: (1 - w) / 2, y: (1 - h) / 2, width: w, height: h });
    } else {
      const h = 0.85;
      const w = Math.min(0.85, h * ratio);
      setCropDraft({ x: (1 - w) / 2, y: (1 - h) / 2, width: w, height: h });
    }
  };

  const handleExport = async (format: 'png' | 'jpeg' | 'webp') => {
    const canvas = await getProcessedCanvas();
    if (!canvas) return;
    const mime = format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, `cribble-photo.${format}`);
        toast.success(`Exported photo as ${format.toUpperCase()}`);
      }
    }, mime, 0.94);
    setExportOpen(false);
  };

  const updateFilter = (key: keyof PhotoFilters, val: number) => {
    setSnap(prev => ({ ...prev, filters: { ...prev.filters, [key]: val } }));
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!brushMode || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const pt = { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height };
    drawingPtsRef.current = [pt];
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!brushMode || !drawingPtsRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const pt = {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
    drawingPtsRef.current.push(pt);
    const previewAnn: PhotoAnnotation = {
      id: 'live-brush', type: 'brush', x: 0, y: 0, color: brushColor, size: brushSize, points: [...drawingPtsRef.current],
    };
    setSnap(prev => ({
      ...prev,
      annotations: [...prev.annotations.filter(a => a.id !== 'live-brush'), previewAnn],
    }));
  };

  const handleStagePointerUp = () => {
    if (!brushMode || !drawingPtsRef.current) return;
    const finalized: PhotoAnnotation = {
      id: generateId(), type: 'brush', x: 0, y: 0, color: brushColor, size: brushSize, points: drawingPtsRef.current,
    };
    drawingPtsRef.current = null;
    const next = {
      ...snap,
      annotations: [...snap.annotations.filter(a => a.id !== 'live-brush'), finalized],
    };
    commitSnapshot(next);
  };

  const TOOL_TABS: { id: PhotoToolTab; label: string; icon: React.ReactNode }[] = [
    { id: 'adjust', label: 'Adjust', icon: <SlidersHorizontal className="w-4 h-4" /> },
    { id: 'filters', label: 'Filters', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'crop', label: 'Crop', icon: <Crop className="w-4 h-4" /> },
    { id: 'annotate', label: 'Draw', icon: <PenTool className="w-4 h-4" /> },
  ];

  return (
    <div className="flex-1 flex h-full min-h-0 overflow-hidden bg-surface-950">
      {/* Left Studio Rail */}
      <aside className="w-16 bg-surface-900 border-r border-white/10 flex flex-col items-center py-3 gap-2 text-white shrink-0">
        {TOOL_TABS.map(tab => (
          <Tooltip key={tab.id} content={tab.label} side="right">
            <button
              onClick={() => {
                setActiveTab(tab.id);
                setIsCropping(tab.id === 'crop');
                setBrushMode(tab.id === 'annotate');
              }}
              className={cn(
                'w-11 h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-all',
                activeTab === tab.id
                  ? 'bg-brand-500/25 text-brand-300 ring-1 ring-brand-400/50'
                  : 'text-white/55 hover:text-white hover:bg-white/10'
              )}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          </Tooltip>
        ))}

        <div className="w-8 h-px bg-white/10 my-1" />

        <Tooltip content="Upload Photo" side="right">
          <label className="w-11 h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] text-white/60 hover:text-white hover:bg-white/10 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Open</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])} />
          </label>
        </Tooltip>

        <div className="mt-auto flex flex-col gap-1.5">
          <Tooltip content="Undo" side="right">
            <button onClick={undo} disabled={historyIdx <= 0} className="w-9 h-9 rounded-lg flex items-center justify-center text-white/65 hover:bg-white/10 disabled:opacity-30">
              <Undo2 className="w-4 h-4" />
            </button>
          </Tooltip>
          <Tooltip content="Redo" side="right">
            <button onClick={redo} disabled={historyIdx >= history.length - 1} className="w-9 h-9 rounded-lg flex items-center justify-center text-white/65 hover:bg-white/10 disabled:opacity-30">
              <Redo2 className="w-4 h-4" />
            </button>
          </Tooltip>
        </div>
      </aside>

      {/* Center Photo Stage */}
      <div
        className="flex-1 flex flex-col bg-[#12141E] relative overflow-hidden"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const file = e.dataTransfer.files?.[0];
          if (file && file.type.startsWith('image/')) handleFileUpload(file);
        }}
      >
        {/* Top Quick Transform & Compare Bar */}
        <div className="h-11 px-4 bg-surface-900/70 border-b border-white/10 flex items-center justify-between text-white text-xs shrink-0">
          <div className="flex items-center gap-1.5">
            <button onClick={() => commitSnapshot({ ...snap, rotation: (snap.rotation - 90 + 360) % 360 })} className="px-2 py-1 rounded-lg hover:bg-white/10 flex items-center gap-1">
              <RotateCcw className="w-3.5 h-3.5" /> -90°
            </button>
            <button onClick={() => commitSnapshot({ ...snap, rotation: (snap.rotation + 90) % 360 })} className="px-2 py-1 rounded-lg hover:bg-white/10 flex items-center gap-1">
              <RotateCw className="w-3.5 h-3.5" /> +90°
            </button>
            <button onClick={() => commitSnapshot({ ...snap, flipH: !snap.flipH })} className={cn('px-2 py-1 rounded-lg hover:bg-white/10 flex items-center gap-1', snap.flipH && 'bg-brand-500/25 text-brand-300')}>
              <FlipHorizontal2 className="w-3.5 h-3.5" /> Flip H
            </button>
            <button onClick={() => commitSnapshot({ ...snap, flipV: !snap.flipV })} className={cn('px-2 py-1 rounded-lg hover:bg-white/10 flex items-center gap-1', snap.flipV && 'bg-brand-500/25 text-brand-300')}>
              <FlipVertical2 className="w-3.5 h-3.5" /> Flip V
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setCompareMode(!compareMode)}
              className={cn(
                'px-2.5 py-1 rounded-lg border flex items-center gap-1.5 transition-colors',
                compareMode ? 'bg-brand-500 text-white border-brand-400' : 'border-white/15 text-white/75 hover:bg-white/10'
              )}
            >
              <SplitSquareHorizontal className="w-3.5 h-3.5" /> Before / After
            </button>
            <div className="flex items-center gap-2">
              <span className="text-white/50">Zoom</span>
              <input type="range" min={40} max={200} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-20 accent-brand-400" />
              <span className="tabular-nums w-9 text-right">{zoom}%</span>
            </div>
          </div>
        </div>

        {/* Image Stage */}
        <div className="flex-1 flex items-center justify-center p-8 overflow-auto">
          {imageSrc ? (
            <div
              ref={stageRef}
              onPointerDown={handleStagePointerDown}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerUp}
              style={{
                transform: `scale(${zoom / 100})`,
                borderRadius: `${snap.borderRadius}px`,
              }}
              className="relative max-w-full max-h-full shadow-2xl overflow-hidden select-none transition-transform"
            >
              {/* Hidden native img for high-res pixel export */}
              <img
                ref={imgRef}
                src={imageSrc}
                alt="Source"
                className="hidden"
                crossOrigin="anonymous"
              />

              {/* Edited Image Preview */}
              <img
                src={imageSrc}
                alt="Edited preview"
                style={{
                  filter: buildCssFilter(snap.filters),
                  transform: `rotate(${snap.rotation}deg) scaleX(${snap.flipH ? -1 : 1}) scaleY(${snap.flipV ? -1 : 1})`,
                }}
                className="max-h-[65vh] w-auto object-contain block pointer-events-none"
              />

              {/* Temperature & Vignette Live Overlays */}
              {snap.filters.temperature !== 0 && (
                <div
                  className="absolute inset-0 pointer-events-none mix-blend-soft-light"
                  style={{
                    backgroundColor: snap.filters.temperature > 0
                      ? `rgba(255,165,60,${Math.min(0.45, Math.abs(snap.filters.temperature) / 160)})`
                      : `rgba(70,155,255,${Math.min(0.45, Math.abs(snap.filters.temperature) / 160)})`,
                  }}
                />
              )}
              {snap.filters.vignette > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `radial-gradient(circle, transparent 40%, rgba(0,0,0,${Math.min(0.85, snap.filters.vignette / 100)}) 100%)`,
                  }}
                />
              )}

              {/* Vector/Brush Annotations Overlay */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1000 1000" preserveAspectRatio="none">
                {snap.annotations.map(ann =>
                  ann.type === 'brush' && ann.points && ann.points.length > 1 ? (
                    <polyline
                      key={ann.id}
                      fill="none"
                      stroke={ann.color}
                      strokeWidth={ann.size}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={ann.points.map(p => `${p.x * 1000},${p.y * 1000}`).join(' ')}
                    />
                  ) : null
                )}
              </svg>
              {snap.annotations.map(ann =>
                ann.type === 'text' ? (
                  <div
                    key={ann.id}
                    style={{ left: `${ann.x * 100}%`, top: `${ann.y * 100}%`, color: ann.color, fontSize: ann.size }}
                    className="absolute font-bold drop-shadow-md pointer-events-none"
                  >
                    {ann.text}
                  </div>
                ) : null
              )}

              {/* Before/After Comparison Layer */}
              {compareMode && (
                <>
                  <div
                    className="absolute inset-0 overflow-hidden pointer-events-none"
                    style={{ clipPath: `inset(0 ${100 - comparePos}% 0 0)` }}
                  >
                    <img src={imageSrc} alt="Original" className="w-full h-full object-contain" />
                    <span className="absolute top-3 left-3 px-2 py-0.5 text-[10px] font-bold bg-black/70 text-white rounded">BEFORE</span>
                  </div>
                  <span className="absolute top-3 right-3 px-2 py-0.5 text-[10px] font-bold bg-brand-600/90 text-white rounded pointer-events-none">AFTER</span>
                  <div
                    style={{ left: `${comparePos}%` }}
                    className="absolute inset-y-0 w-0.5 bg-white shadow-lg pointer-events-none"
                  />
                  <input
                    type="range"
                    min={0} max={100} value={comparePos}
                    onChange={(e) => setComparePos(Number(e.target.value))}
                    aria-label="Before and after split"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
                  />
                </>
              )}

              {/* Crop Guide Overlay */}
              {isCropping && (
                <div className="absolute inset-0 bg-black/50 pointer-events-none">
                  <div
                    style={{
                      left: `${cropDraft.x * 100}%`,
                      top: `${cropDraft.y * 100}%`,
                      width: `${cropDraft.width * 100}%`,
                      height: `${cropDraft.height * 100}%`,
                    }}
                    className="absolute border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
                  />
                </div>
              )}
            </div>
          ) : (
            <label className="p-12 border-2 border-dashed border-white/15 rounded-2xl text-center text-white/60 cursor-pointer hover:border-brand-400">
              <ImageIcon className="w-10 h-10 mx-auto mb-3 text-brand-400" />
              <p className="text-sm font-medium">Drop a photo here or click to upload</p>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])} />
            </label>
          )}
        </div>
      </div>

      {/* Right Inspector Sidebar */}
      <aside className="w-[300px] h-full bg-white border-l border-surface-200 overflow-y-auto shrink-0">
        {activeTab === 'adjust' && (
          <AdjustmentPanel
            filters={snap.filters}
            borderRadius={snap.borderRadius}
            onChange={updateFilter}
            onCommit={() => commitSnapshot({ ...snap })}
            onRadiusChange={(r) => setSnap(prev => ({ ...prev, borderRadius: r }))}
            onResetAll={() => {
              commitSnapshot({ ...snap, filters: { ...DEFAULT_FILTERS }, borderRadius: 0 });
              setActivePreset('None');
              toast.info('Reset all photo adjustments');
            }}
          />
        )}

        {activeTab === 'filters' && (
          <FilterPanel
            imageSrc={imageSrc}
            currentFilters={snap.filters}
            activePreset={activePreset}
            onSelectPreset={(name, f) => {
              setActivePreset(name);
              commitSnapshot({ ...snap, filters: f });
            }}
          />
        )}

        {activeTab === 'crop' && (
          <div className="p-4 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-surface-800/60 flex items-center gap-1.5">
              <Crop className="w-3.5 h-3.5 text-brand-500" /> Crop Aspect Ratio
            </h3>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { label: 'Free', r: null },
                { label: '1:1', r: 1 },
                { label: '16:9', r: 16 / 9 },
                { label: '4:3', r: 4 / 3 },
                { label: '9:16', r: 9 / 16 },
                { label: '3:2', r: 3 / 2 },
              ].map(item => (
                <Button key={item.label} size="xs" variant="secondary" onClick={() => applyAspectCrop(item.r)}>
                  {item.label}
                </Button>
              ))}
            </div>
            <Slider label="Crop X" value={Math.round(cropDraft.x * 100)} min={0} max={70} suffix="%" onChange={(v) => setCropDraft(c => ({ ...c, x: v / 100 }))} />
            <Slider label="Crop Y" value={Math.round(cropDraft.y * 100)} min={0} max={70} suffix="%" onChange={(v) => setCropDraft(c => ({ ...c, y: v / 100 }))} />
            <Slider label="Crop Width" value={Math.round(cropDraft.width * 100)} min={15} max={100} suffix="%" onChange={(v) => setCropDraft(c => ({ ...c, width: Math.min(1 - c.x, v / 100) }))} />
            <Slider label="Crop Height" value={Math.round(cropDraft.height * 100)} min={15} max={100} suffix="%" onChange={(v) => setCropDraft(c => ({ ...c, height: Math.min(1 - c.y, v / 100) }))} />
            <div className="flex gap-2 pt-2">
              <Button size="sm" variant="primary" className="flex-1" onClick={() => {
                commitSnapshot({ ...snap, crop: cropDraft });
                setIsCropping(false);
                setActiveTab('adjust');
                toast.success('Crop applied to export pipeline');
              }}>
                <Check className="w-3.5 h-3.5" /> Apply Crop
              </Button>
              <Button size="sm" variant="secondary" onClick={() => {
                commitSnapshot({ ...snap, crop: null });
                setIsCropping(false);
              }}>
                <X className="w-3.5 h-3.5" /> Clear
              </Button>
            </div>
          </div>
        )}

        {activeTab === 'annotate' && (
          <div className="p-4 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-surface-800/60 flex items-center gap-1.5">
              <PenTool className="w-3.5 h-3.5 text-brand-500" /> Brush & Watermark
            </h3>
            <p className="text-xs text-surface-800/60">Draw directly on the photo preview with your mouse or add a text watermark.</p>
            <ColorPicker label="Stroke / Text Color" value={brushColor} onChange={setBrushColor} />
            <Slider label="Brush / Font Size" value={brushSize} min={2} max={48} suffix="px" onChange={setBrushSize} />

            <div className="pt-3 border-t border-surface-100 space-y-2.5">
              <Input label="Watermark / Caption" value={textDraft} onChange={(e) => setTextDraft(e.target.value)} />
              <Button
                size="sm"
                variant="secondary"
                className="w-full"
                onClick={() => {
                  if (!textDraft.trim()) return;
                  const ann: PhotoAnnotation = {
                    id: generateId(), type: 'text', x: 0.08, y: 0.88, text: textDraft, color: brushColor, size: Math.max(18, brushSize * 2),
                  };
                  commitSnapshot({ ...snap, annotations: [...snap.annotations, ann] });
                  toast.success('Added text overlay');
                }}
              >
                <Type className="w-3.5 h-3.5" /> Add Text Overlay
              </Button>
              {snap.annotations.length > 0 && (
                <Button size="xs" variant="outline" className="w-full" onClick={() => commitSnapshot({ ...snap, annotations: [] })}>
                  Clear All Annotations ({snap.annotations.length})
                </Button>
              )}
            </div>
          </div>
        )}
      </aside>

      {/* Export Modal */}
      <Modal open={exportOpen} onClose={() => setExportOpen(false)} title="Export Processed Photo">
        <div className="space-y-4">
          <p className="text-xs text-surface-800/70">All color adjustments, temperature, vignette, crop, rotation, corner radius, and annotations will be baked into your exported file.</p>
          <div className="grid grid-cols-3 gap-2.5">
            <Button variant="primary" className="flex-col h-auto py-4" onClick={() => handleExport('png')}>
              <Download className="w-5 h-5" />
              <span className="text-xs">PNG</span>
            </Button>
            <Button variant="secondary" className="flex-col h-auto py-4" onClick={() => handleExport('jpeg')}>
              <Download className="w-5 h-5" />
              <span className="text-xs">JPEG</span>
            </Button>
            <Button variant="outline" className="flex-col h-auto py-4" onClick={() => handleExport('webp')}>
              <Download className="w-5 h-5" />
              <span className="text-xs">WebP</span>
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
});
PhotoEditor.displayName = 'PhotoEditor';
