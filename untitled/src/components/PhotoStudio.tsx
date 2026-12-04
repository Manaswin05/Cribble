import React, { useRef, useState } from 'react';
import { PhotoPipelineState, STITCH_IMAGES } from '../types';
import { ResilientImage } from './ResilientImage';

interface PhotoStudioProps {
  state: PhotoPipelineState;
  setState: React.Dispatch<React.SetStateAction<PhotoPipelineState>>;
  onReset: () => void;
}

export const PhotoStudio: React.FC<PhotoStudioProps> = ({ state, setState, onReset }) => {
  const [activeTool, setActiveTool] = useState<'tune' | 'crop' | 'lut' | 'brush' | 'watermark'>('tune');
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [activeStroke, setActiveStroke] = useState<string | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const exposureEv = ((state.exposure - 50) / 26.6).toFixed(2);
  const contrastDelta = Math.round((state.contrast - 50) * 1);
  const satDelta = Math.round((state.saturation - 50) * 1.5);
  const highlightsDelta = Math.round((state.highlights - 50) * 1.7);

  // Compute CSS filter string for the graded image
  const brightness = 1 + (state.exposure - 50) / 100;
  const contrast = 1 + (state.contrast - 50) / 100;
  const saturate = 1 + (state.saturation - 50) / 100;
  const sepia = state.activeLut === 'teal-amber' ? 0.14 : 0.08;
  const hueRotate = state.activeLut === 'teal-amber' ? '-6deg' : '4deg';
  const filterString = `brightness(${brightness.toFixed(2)}) contrast(${contrast.toFixed(2)}) saturate(${saturate.toFixed(2)}) sepia(${sepia}) hue-rotate(${hueRotate})`;

  const aspectClass =
    state.aspect === '16:9'
      ? 'max-w-[820px] aspect-[16/9]'
      : state.aspect === '4:3'
      ? 'max-w-[680px] aspect-[4/3]'
      : state.aspect === '1:1'
      ? 'max-w-[520px] aspect-square'
      : 'max-w-[300px] aspect-[9/16]';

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
          { id: `b-${Date.now()}`, points: activeStroke, color: '#FF8B70' },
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
              setState((p) => ({
                ...p,
                activeLut: p.activeLut === 'teal-amber' ? 'matte-film' : 'teal-amber',
                brushActive: false,
              }));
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
        <div className="flex items-center justify-between gap-gutter-md">
          <div className="inline-flex items-center gap-gutter-xs p-gutter-xs rounded bg-surface-container-low border border-outline-variant">
            <span className="font-label text-label-md text-on-surface-variant px-gutter-xs">
              Aspect:
            </span>
            {(['16:9', '4:3', '1:1', '9:16'] as const).map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => setState((p) => ({ ...p, aspect: ratio }))}
                className={`px-gutter-sm py-0.5 rounded-sm font-mono text-mono-sm cursor-pointer transition-colors ${
                  state.aspect === ratio
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>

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

        {/* Photo Viewport with Split Divider & Cropper Corners */}
        <div
          ref={viewportRef}
          onPointerDown={handleViewportPointerDown}
          className={`relative mx-auto my-auto w-full ${aspectClass} max-h-[68vh] rounded bg-surface-container border border-outline-variant overflow-hidden select-none ${
            state.brushActive ? 'cursor-crosshair' : ''
          }`}
        >
          {/* Graded Image */}
          <ResilientImage
            src={STITCH_IMAGES.pavilionPhoto}
            alt="Brutalist concrete pavilion graded photo"
            style={{ filter: filterString }}
            className="w-full h-full object-cover transition-[filter] duration-75"
            fallbackIcon="photo_camera"
            fallbackLabel="Pavilion_RAW_04.dng"
          />

          {/* Left Half Desaturated / Original Simulation Overlay */}
          {state.splitActive && (
            <>
              <div
                style={{ width: `${state.splitPosition}%` }}
                className="absolute inset-y-0 left-0 overflow-hidden border-r-2 border-secondary pointer-events-none"
              >
                <div className="w-full h-full bg-surface-container-lowest/25 backdrop-grayscale" />
              </div>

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

              <span className="absolute top-3 left-3 px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest/85 border border-outline-variant font-mono text-mono-sm text-on-surface pointer-events-none">
                BEFORE · RAW
              </span>
            </>
          )}

          {/* After Label */}
          <span className="absolute top-3 right-3 px-gutter-sm py-gutter-xs rounded-sm bg-primary/90 text-on-primary font-mono text-mono-sm pointer-events-none">
            AFTER · {state.activeLut === 'teal-amber' ? 'TEAL LUT' : 'MATTE FILM'}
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
                stroke="#FF8B70"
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
              3840 × 2160 px
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant">sRGB IEC61966</span>
            <span className="font-mono text-mono-sm text-primary tabular-nums">
              Pipeline: {activeFiltersCount} Filters Active
            </span>
          </div>
          <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
            Zoom: Fit (78%)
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
            <button
              type="button"
              onClick={() => setState((p) => ({ ...p, activeLut: 'teal-amber' }))}
              className={`text-left rounded bg-surface-container border p-gutter-sm flex flex-col gap-gutter-xs cursor-pointer transition-colors ${
                state.activeLut === 'teal-amber'
                  ? 'border-primary'
                  : 'border-outline-variant hover:border-primary'
              }`}
            >
              <h3
                className={`font-title text-title-sm ${
                  state.activeLut === 'teal-amber' ? 'text-primary' : 'text-on-surface'
                }`}
              >
                Teal &amp; Amber
              </h3>
              <p className="font-mono text-mono-sm text-on-surface-variant">
                {state.activeLut === 'teal-amber' ? 'Active LUT' : 'Cinema Grade'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setState((p) => ({ ...p, activeLut: 'matte-film' }))}
              className={`text-left rounded bg-surface-container border p-gutter-sm flex flex-col gap-gutter-xs cursor-pointer transition-colors ${
                state.activeLut === 'matte-film'
                  ? 'border-primary'
                  : 'border-outline-variant hover:border-primary'
              }`}
            >
              <h3
                className={`font-title text-title-sm ${
                  state.activeLut === 'matte-film' ? 'text-primary' : 'text-on-surface'
                }`}
              >
                Matte Film
              </h3>
              <p className="font-mono text-mono-sm text-on-surface-variant">
                {state.activeLut === 'matte-film' ? 'Active LUT' : '35mm Stock'}
              </p>
            </button>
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
