'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PhotoPipelineState } from './types';
import { createProceduralPavilionDataUrl } from './media-utils';
import { DimensionSelector } from './DimensionSelector';
import { DimensionPreset } from './dimensions';

interface PhotoStudioProps {
  state: PhotoPipelineState;
  setState: React.Dispatch<React.SetStateAction<PhotoPipelineState>>;
  onReset: () => void;
}

export function computePhotoFilterString(state: PhotoPipelineState): string {
  const brightness = 1 + (state.exposure - 50) / 100;
  const contrast = 1 + (state.contrast - 50) / 100 + (state.highlights - 50) / 250;
  const saturate = state.activeLut === 'bw-cinema' ? 0 : 1 + (state.saturation - 50) / 100;
  const sepia =
    state.activeLut === 'teal-amber'
      ? 0.14
      : state.activeLut === 'matte-film'
      ? 0.08
      : state.activeLut === 'bw-cinema'
      ? 0.05
      : 0;
  const hueRotate =
    state.activeLut === 'teal-amber'
      ? '-6deg'
      : state.activeLut === 'matte-film'
      ? '4deg'
      : state.activeLut === 'cyber-neon'
      ? '14deg'
      : '0deg';
  return `brightness(${brightness.toFixed(2)}) contrast(${contrast.toFixed(2)}) saturate(${saturate.toFixed(2)}) sepia(${sepia}) hue-rotate(${hueRotate})`;
}

export async function exportPhotoToPng(state: PhotoPipelineState): Promise<Blob | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const targetRatio =
        state.targetWidth && state.targetHeight
          ? state.targetWidth / state.targetHeight
          : state.aspect === '16:9'
          ? 16 / 9
          : state.aspect === '4:3'
          ? 4 / 3
          : state.aspect === '1:1'
          ? 1
          : 9 / 16;

      const outW = targetRatio < 1 ? 1080 : 1920;
      const outH = Math.round(outW / targetRatio);

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }

      // Cover crop calculation
      const srcRatio = img.width / img.height;
      let sx = 0,
        sy = 0,
        sw = img.width,
        sh = img.height;
      if (srcRatio > targetRatio) {
        sw = img.height * targetRatio;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / targetRatio;
        sy = (img.height - sh) / 2;
      }

      ctx.filter = computePhotoFilterString(state);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
      ctx.filter = 'none';

      // Draw brush strokes scaled from 820x461 viewBox
      for (const s of state.brushStrokes) {
        const parts = s.points.trim().split(/\s+/);
        ctx.beginPath();
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 0; i < parts.length; i++) {
          if ((parts[i] === 'M' || parts[i] === 'L') && i + 2 < parts.length) {
            const px = (Number(parts[i + 1]) / 820) * outW;
            const py = (Number(parts[i + 2]) / 461) * outH;
            if (parts[i] === 'M') ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
            i += 2;
          }
        }
        ctx.stroke();
      }

      // Watermark
      if (state.watermarkActive) {
        ctx.fillStyle = 'rgba(12, 14, 20, 0.78)';
        ctx.fillRect(outW - 250, outH - 56, 224, 34);
        ctx.strokeStyle = '#424753';
        ctx.strokeRect(outW - 250, outH - 56, 224, 34);
        ctx.fillStyle = '#E2E2EB';
        ctx.font = '600 14px "JetBrains Mono", monospace';
        ctx.fillText('© CRIBBLE STUDIO', outW - 224, outH - 34);
      }

      canvas.toBlob((blob) => resolve(blob), 'image/png');
    };
    img.onerror = () => resolve(null);
    img.src = state.sourceUrl || createProceduralPavilionDataUrl();
  });
}

export const PhotoStudio: React.FC<PhotoStudioProps> = ({ state, setState, onReset }) => {
  const [activeTool, setActiveTool] = useState<'tune' | 'crop' | 'lut' | 'brush' | 'watermark'>('tune');
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [activeStroke, setActiveStroke] = useState<string | null>(null);
  const [imgDims, setImgDims] = useState<{ w: number; h: number }>({ w: 1280, h: 720 });
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Initialize procedural photo on client mount if sourceUrl is empty
  useEffect(() => {
    if (!state.sourceUrl) {
      const url = createProceduralPavilionDataUrl();
      if (url) {
        setState((prev) => ({ ...prev, sourceUrl: url }));
      }
    }
  }, [state.sourceUrl, setState]);

  const exposureEv = ((state.exposure - 50) / 26.6).toFixed(2);
  const contrastDelta = Math.round((state.contrast - 50) * 1);
  const satDelta = Math.round((state.saturation - 50) * 1.5);
  const highlightsDelta = Math.round((state.highlights - 50) * 1.7);

  const filterString = computePhotoFilterString(state);

  const aspectClass =
    state.aspect === '16:9'
      ? 'max-w-[820px] aspect-[16/9]'
      : state.aspect === '4:3'
      ? 'max-w-[680px] aspect-[4/3]'
      : state.aspect === '1:1'
      ? 'max-w-[520px] aspect-square'
      : 'max-w-[300px] aspect-[9/16]';

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const probe = new Image();
      probe.onload = () => setImgDims({ w: probe.naturalWidth, h: probe.naturalHeight });
      probe.src = dataUrl;
      setState((prev) => ({
        ...prev,
        sourceUrl: dataUrl,
        fileName: file.name,
        brushStrokes: [],
      }));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();

    if (isDraggingSplit && state.splitActive) {
      const pct = Math.min(96, Math.max(4, ((e.clientX - rect.left) / rect.width) * 100));
      setState((prev) => ({ ...prev, splitPosition: Math.round(pct) }));
      return;
    }

    if (state.brushActive && activeStroke) {
      const x = Math.round(((e.clientX - rect.left) / rect.width) * 820);
      const y = Math.round(((e.clientY - rect.top) / rect.height) * 461);
      setActiveStroke((prev) => `${prev} L ${x} ${y}`);
    }
  };

  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!state.brushActive || !viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 820);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 461);
    setActiveStroke(`M ${x} ${y}`);
  };

  const handleViewportPointerUp = () => {
    setIsDraggingSplit(false);
    if (state.brushActive && activeStroke) {
      setState((prev) => ({
        ...prev,
        brushStrokes: [
          ...prev.brushStrokes,
          { id: `b-${Date.now()}`, points: activeStroke, color: state.brushColor || '#FF8B70' },
        ],
      }));
      setActiveStroke(null);
    }
  };

  const activeFiltersCount =
    1 +
    (state.exposure !== 50 ? 1 : 0) +
    (state.contrast !== 50 ? 1 : 0) +
    (state.saturation !== 50 ? 1 : 0) +
    (state.highlights !== 50 ? 1 : 0) +
    (state.watermarkActive ? 1 : 0);

  const lutLabel =
    state.activeLut === 'teal-amber'
      ? 'TEAL LUT'
      : state.activeLut === 'matte-film'
      ? 'MATTE FILM'
      : state.activeLut === 'cyber-neon'
      ? 'CYBER NEON'
      : 'B&W CINEMA';

  return (
    <div className="flex-1 grid grid-cols-[52px_1fr_304px] min-h-0">
      {/* Left Tool Rail */}
      <aside
        aria-label="Photo Tools"
        className="bg-surface-container-low border-r border-outline-variant py-gutter-md flex flex-col items-center justify-between"
      >
        <div className="flex flex-col items-center gap-gutter-sm">
          <button
            type="button"
            aria-label="Upload Photo"
            title="Upload Real Photo"
            onClick={() => fileInputRef.current?.click()}
            className="w-9 h-9 rounded-sm border bg-primary/15 text-primary border-primary/50 hover:bg-primary/25 flex items-center justify-center cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add_photo_alternate
            </span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
          />

          <button
            type="button"
            aria-label="Adjustments & Tone"
            title="Adjustments & Tone"
            onClick={() => {
              setActiveTool('tune');
              setState((p) => ({ ...p, brushActive: false }));
            }}
            className={`w-9 h-9 rounded-sm border flex items-center justify-center cursor-pointer transition-colors ${
              activeTool === 'tune'
                ? 'bg-primary/15 text-primary border-primary'
                : 'bg-surface-container text-on-surface-variant border-outline-variant hover:text-on-surface hover:bg-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              tune
            </span>
          </button>

          <button
            type="button"
            aria-label="Aspect Cropper"
            title="Aspect Cropper"
            onClick={() => {
              setActiveTool('crop');
              const order: Array<PhotoPipelineState['aspect']> = ['16:9', '4:3', '1:1', '9:16'];
              const next = order[(order.indexOf(state.aspect) + 1) % order.length];
              setState((p) => ({ ...p, aspect: next, brushActive: false }));
            }}
            className={`w-9 h-9 rounded-sm border flex items-center justify-center cursor-pointer transition-colors ${
              activeTool === 'crop'
                ? 'bg-primary/15 text-primary border-primary'
                : 'bg-surface-container text-on-surface-variant border-outline-variant hover:text-on-surface hover:bg-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              crop
            </span>
          </button>

          <button
            type="button"
            aria-label="Preset LUTs"
            title="Switch Preset LUT"
            onClick={() => {
              setActiveTool('lut');
              const luts: Array<PhotoPipelineState['activeLut']> = [
                'teal-amber',
                'matte-film',
                'cyber-neon',
                'bw-cinema',
              ];
              const next = luts[(luts.indexOf(state.activeLut) + 1) % luts.length];
              setState((p) => ({ ...p, activeLut: next, brushActive: false }));
            }}
            className={`w-9 h-9 rounded-sm border flex items-center justify-center cursor-pointer transition-colors ${
              activeTool === 'lut'
                ? 'bg-primary/15 text-primary border-primary'
                : 'bg-surface-container text-on-surface-variant border-outline-variant hover:text-on-surface hover:bg-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              auto_fix_high
            </span>
          </button>

          <button
            type="button"
            aria-label="Brush Annotation"
            title="Toggle Brush Annotation"
            onClick={() => {
              setActiveTool('brush');
              setState((p) => ({ ...p, brushActive: !p.brushActive }));
            }}
            className={`w-9 h-9 rounded-sm border flex items-center justify-center cursor-pointer transition-colors ${
              state.brushActive
                ? 'bg-primary/15 text-primary border-primary'
                : 'bg-surface-container text-on-surface-variant border-outline-variant hover:text-on-surface hover:bg-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              brush
            </span>
          </button>

          <button
            type="button"
            aria-label="Watermark Overlay"
            title="Toggle Watermark Overlay"
            onClick={() => {
              setActiveTool('watermark');
              setState((p) => ({ ...p, watermarkActive: !p.watermarkActive }));
            }}
            className={`w-9 h-9 rounded-sm border flex items-center justify-center cursor-pointer transition-colors ${
              state.watermarkActive
                ? 'bg-primary/15 text-primary border-primary'
                : 'bg-surface-container text-on-surface-variant border-outline-variant hover:text-on-surface hover:bg-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              branding_watermark
            </span>
          </button>

          <span className="w-6 border-t border-outline-variant my-gutter-xs" />

          <button
            type="button"
            aria-label="Before/After Split Comparison"
            title="Toggle Before/After Split Comparison"
            onClick={() => setState((p) => ({ ...p, splitActive: !p.splitActive }))}
            className={`w-9 h-9 rounded-sm border flex items-center justify-center cursor-pointer transition-colors ${
              state.splitActive
                ? 'bg-secondary/15 text-secondary border-secondary'
                : 'bg-surface-container text-on-surface-variant border-outline-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              compare
            </span>
          </button>
        </div>

        <div className="flex flex-col items-center gap-gutter-sm">
          <button
            type="button"
            aria-label="Reset Pipeline"
            title="Reset Pipeline"
            onClick={onReset}
            className="w-9 h-9 rounded-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              restart_alt
            </span>
          </button>
        </div>
      </aside>

      {/* Central Before/After Photo Stage */}
      <main
        className="bg-surface-container-lowest p-gutter-lg flex flex-col justify-between gap-gutter-md min-h-0"
        onPointerMove={handleViewportPointerMove}
        onPointerUp={handleViewportPointerUp}
      >
        {/* Top Aspect & Comparison Bar */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md z-20">
          <div className="flex items-center gap-gutter-sm">
            <DimensionSelector
              currentLabel={state.dimensionLabel || state.aspect}
              width={state.targetWidth || 1920}
              height={state.targetHeight || 1080}
              allowedCategories={['print', 'social']}
              onSelect={(preset: DimensionPreset) =>
                setState((p) => ({
                  ...p,
                  aspect: preset.label,
                  dimensionLabel: preset.label,
                  targetWidth: preset.width,
                  targetHeight: preset.height,
                }))
              }
            />
            <div className="hidden xl:inline-flex items-center gap-gutter-xs p-gutter-xs rounded bg-surface-container-low border border-outline-variant">
              {(
                [
                  { label: '16:9', w: 1920, h: 1080 },
                  { label: 'A4', w: 2480, h: 3508 },
                  { label: 'B5', w: 2079, h: 2953 },
                  { label: '1:1', w: 1080, h: 1080 },
                  { label: '9:16', w: 1080, h: 1920 },
                ] as const
              ).map((ratio) => (
                <button
                  key={ratio.label}
                  type="button"
                  onClick={() =>
                    setState((p) => ({
                      ...p,
                      aspect: ratio.label,
                      dimensionLabel: ratio.label,
                      targetWidth: ratio.w,
                      targetHeight: ratio.h,
                    }))
                  }
                  className={`px-gutter-sm py-0.5 rounded-sm font-mono text-mono-sm cursor-pointer transition-colors ${
                    state.aspect === ratio.label
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {ratio.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-surface-container-low border border-outline-variant hover:border-primary text-on-surface font-label text-label-md cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[15px] text-primary" aria-hidden="true">
                upload
              </span>
              <span>Load Photo</span>
            </button>

            <button
              type="button"
              onClick={() => setState((p) => ({ ...p, splitActive: !p.splitActive }))}
              className="inline-flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded bg-surface-container-low border border-outline-variant hover:border-secondary cursor-pointer transition-colors"
            >
              <span
                className={`material-symbols-outlined text-[16px] ${
                  state.splitActive ? 'text-secondary' : 'text-on-surface-variant'
                }`}
                aria-hidden="true"
              >
                compare
              </span>
              <span className="font-label text-label-md text-on-surface">
                {state.splitActive ? 'Split Comparison Active' : 'Split Comparison Off'}
              </span>
            </button>
          </div>
        </div>

        {/* Photo Viewport with Split Divider & Cropper Corners */}
        <div
          ref={viewportRef}
          onPointerDown={handleViewportPointerDown}
          style={{
            aspectRatio: `${state.targetWidth || 1920} / ${state.targetHeight || 1080}`,
          }}
          className={`relative mx-auto my-auto max-w-full max-h-[66vh] rounded bg-surface-container border border-outline-variant overflow-hidden select-none ${
            state.brushActive ? 'cursor-crosshair' : ''
          }`}
        >
          {/* Graded Image */}
          {state.sourceUrl && (
            <img
              src={state.sourceUrl}
              alt="Graded photo viewport"
              style={{ filter: filterString }}
              className="w-full h-full object-cover transition-[filter] duration-75"
              draggable={false}
            />
          )}

          {/* Left Half Original RAW Unfiltered Comparison */}
          {state.splitActive && state.sourceUrl && (
            <>
              <div
                style={{ clipPath: `inset(0 ${100 - state.splitPosition}% 0 0)` }}
                className="absolute inset-0 pointer-events-none"
              >
                <img
                  src={state.sourceUrl}
                  alt="Original ungraded photo"
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              </div>

              <div
                style={{ left: `${state.splitPosition}%` }}
                className="absolute inset-y-0 w-0.5 bg-secondary pointer-events-none z-10"
              />

              {/* Draggable Split Handle */}
              <button
                type="button"
                aria-label="Drag to adjust before/after comparison split"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setIsDraggingSplit(true);
                }}
                style={{ left: `${state.splitPosition}%` }}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-secondary text-on-secondary flex items-center justify-center z-20 cursor-ew-resize shadow-md"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  drag_indicator
                </span>
              </button>

              <span className="absolute top-3 left-3 px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest/85 border border-outline-variant font-mono text-mono-sm text-on-surface pointer-events-none z-10">
                BEFORE · RAW
              </span>
            </>
          )}

          {/* After Label */}
          <span className="absolute top-3 right-3 px-gutter-sm py-gutter-xs rounded-sm bg-primary/90 text-on-primary font-mono text-mono-sm pointer-events-none z-10">
            AFTER · {lutLabel}
          </span>

          {/* Brush Annotation Strokes */}
          <svg
            viewBox="0 0 820 461"
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
            aria-hidden="true"
          >
            {state.brushStrokes.map((s) => (
              <path
                key={s.id}
                d={s.points}
                fill="none"
                stroke={s.color}
                strokeWidth={3.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            {activeStroke && (
              <path
                d={activeStroke}
                fill="none"
                stroke={state.brushColor || '#FF8B70'}
                strokeWidth={3.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>

          {/* Watermark Annotation Badge */}
          {state.watermarkActive && (
            <div className="absolute bottom-3 right-3 px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest/80 border border-outline-variant flex items-center gap-gutter-xs pointer-events-none z-10">
              <span className="material-symbols-outlined text-[14px] text-primary" aria-hidden="true">
                verified
              </span>
              <span className="font-mono text-mono-sm text-on-surface">© CRIBBLE STUDIO</span>
            </div>
          )}
        </div>

        {/* Bottom Pixel Pipeline Telemetry */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-gutter-md">
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              {imgDims.w} × {imgDims.h} px
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant">sRGB IEC61966</span>
            <span className="font-mono text-mono-sm text-primary tabular-nums">
              Pipeline: {activeFiltersCount} Filters Active
            </span>
          </div>
          <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
            Aspect: {state.aspect}
          </span>
        </div>
      </main>

      {/* Right Pixel Pipeline Inspector */}
      <aside
        aria-label="Photo Adjustments"
        className="bg-surface-container-low border-l border-outline-variant p-gutter-md flex flex-col gap-gutter-md overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
          <h2 className="font-title text-title-md text-on-surface">Pixel Pipeline</h2>
          <button
            type="button"
            onClick={onReset}
            className="font-label text-label-md text-primary hover:underline cursor-pointer"
          >
            Reset All
          </button>
        </div>

        {/* LUT Presets */}
        <section className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-lg text-on-surface-variant">Color Presets</span>
          <div className="grid grid-cols-2 gap-gutter-sm">
            {(
              [
                { id: 'teal-amber', name: 'Teal & Amber', sub: 'Cinema Grade' },
                { id: 'matte-film', name: 'Matte Film', sub: '35mm Stock' },
                { id: 'cyber-neon', name: 'Cyber Neon', sub: 'High Pop' },
                { id: 'bw-cinema', name: 'B&W Cinema', sub: 'Silver Halide' },
              ] as const
            ).map((lut) => (
              <button
                key={lut.id}
                type="button"
                onClick={() => setState((p) => ({ ...p, activeLut: lut.id }))}
                className={`text-left rounded bg-surface-container border p-gutter-sm flex flex-col gap-gutter-xs cursor-pointer transition-colors ${
                  state.activeLut === lut.id
                    ? 'border-primary'
                    : 'border-outline-variant hover:border-primary'
                }`}
              >
                <h3
                  className={`font-title text-title-sm ${
                    state.activeLut === lut.id ? 'text-primary' : 'text-on-surface'
                  }`}
                >
                  {lut.name}
                </h3>
                <p className="font-mono text-mono-sm text-on-surface-variant">
                  {state.activeLut === lut.id ? 'Active LUT' : lut.sub}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* Manual Filter Sliders */}
        <section className="rounded bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-md">
          <span className="font-title text-title-sm text-on-surface">Tone &amp; Color</span>

          <label className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-variant">Exposure</span>
              <span className="font-mono text-mono-sm text-primary tabular-nums">
                {Number(exposureEv) >= 0 ? `+${exposureEv}` : exposureEv} EV
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={state.exposure}
              onChange={(e) => setState((p) => ({ ...p, exposure: Number(e.target.value) }))}
              className="w-full h-1.5 rounded-full bg-surface-container-highest accent-primary cursor-pointer"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-variant">Contrast</span>
              <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                {contrastDelta >= 0 ? `+${contrastDelta}` : contrastDelta}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={state.contrast}
              onChange={(e) => setState((p) => ({ ...p, contrast: Number(e.target.value) }))}
              className="w-full h-1.5 rounded-full bg-surface-container-highest accent-primary cursor-pointer"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-variant">Saturation</span>
              <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                {satDelta >= 0 ? `+${satDelta}` : satDelta}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={state.saturation}
              onChange={(e) => setState((p) => ({ ...p, saturation: Number(e.target.value) }))}
              className="w-full h-1.5 rounded-full bg-surface-container-highest accent-primary cursor-pointer"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-variant">Highlights</span>
              <span className="font-mono text-mono-sm text-secondary tabular-nums">
                {highlightsDelta >= 0 ? `+${highlightsDelta}` : highlightsDelta}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={state.highlights}
              onChange={(e) => setState((p) => ({ ...p, highlights: Number(e.target.value) }))}
              className="w-full h-1.5 rounded-full bg-surface-container-highest accent-secondary cursor-pointer"
            />
          </label>
        </section>

        {/* Brush & Watermark Annotations */}
        <section className="rounded bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <span className="font-title text-title-sm text-on-surface">Annotations</span>
            <span className="font-mono text-mono-sm text-primary">
              Watermark {state.watermarkActive ? 'ON' : 'OFF'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              onClick={() => setState((p) => ({ ...p, brushActive: !p.brushActive }))}
              className={`py-gutter-xs px-gutter-sm rounded-sm border font-label text-label-md cursor-pointer transition-colors ${
                state.brushActive
                  ? 'bg-primary/15 border-primary text-primary'
                  : 'bg-surface-container-high border-outline-variant text-on-surface hover:border-primary'
              }`}
            >
              Brush Stroke
            </button>
            <button
              type="button"
              onClick={() => setState((p) => ({ ...p, watermarkActive: !p.watermarkActive }))}
              className={`py-gutter-xs px-gutter-sm rounded-sm border font-label text-label-md cursor-pointer transition-colors ${
                state.watermarkActive
                  ? 'bg-primary/15 border-primary text-primary'
                  : 'bg-surface-container-high border-outline-variant text-on-surface hover:border-primary'
              }`}
            >
              Watermark
            </button>
          </div>
          {state.brushStrokes.length > 0 && (
            <button
              type="button"
              onClick={() => setState((p) => ({ ...p, brushStrokes: [] }))}
              className="text-left font-mono text-mono-sm text-secondary hover:underline cursor-pointer"
            >
              Clear {state.brushStrokes.length} brush stroke{state.brushStrokes.length > 1 ? 's' : ''}
            </button>
          )}
        </section>
      </aside>
    </div>
  );
};
