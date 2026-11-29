/* ═══════════════════════════════════════════════════════════════════
   WaveformView — Interactive Audio Waveform & Region Selector
   Uses WaveSurfer.js when available + clean HTML5 Canvas waveform
   with draggable trim/loop region selection & zoom.
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Scissors } from 'lucide-react';
import type { AudioRegion } from '@/types';
import { formatTime } from '@/lib/utils';

interface WaveformViewProps {
  audioUrl: string;
  trackName: string;
  peaks: number[];
  currentTime: number;
  duration: number;
  regions: AudioRegion[];
  onSeek: (time: number) => void;
  onTrimToRegion?: (start: number, end: number) => void;
  onUpdateRegion?: (start: number, end: number) => void;
}

export function WaveformView({
  audioUrl,
  trackName,
  peaks,
  currentTime,
  duration,
  regions,
  onSeek,
  onTrimToRegion,
  onUpdateRegion,
}: WaveformViewProps) {
  const wsContainerRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<{ destroy: () => void; zoom: (px: number) => void } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [wsLoaded, setWsLoaded] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [dragRegion, setDragRegion] = useState<{ start: number; end: number } | null>(null);
  const dragStartRef = useRef<number | null>(null);

  // Attempt dynamic WaveSurfer.js initialization
  useEffect(() => {
    let active = true;
    setWsLoaded(false);

    async function initWaveSurfer() {
      if (!audioUrl || !wsContainerRef.current) return;
      try {
        const WaveSurfer = (await import('wavesurfer.js')).default;
        if (!active || !wsContainerRef.current) return;
        wsRef.current?.destroy();
        const ws = WaveSurfer.create({
          container: wsContainerRef.current,
          waveColor: '#4B5563',
          progressColor: '#6C5CE7',
          cursorColor: '#00CEC9',
          height: 110,
          barWidth: 2,
          barGap: 2,
          barRadius: 2,
          interact: false,
        });
        ws.load(audioUrl);
        ws.on('ready', () => {
          if (active) setWsLoaded(true);
        });
        wsRef.current = ws;
      } catch {
        setWsLoaded(false);
      }
    }

    initWaveSurfer();
    return () => {
      active = false;
      wsRef.current?.destroy();
      wsRef.current = null;
    };
  }, [audioUrl]);

  // Canvas fallback / interactive region overlay
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Draw background subtle center axis
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    // Draw waveform bars when WaveSurfer isn't rendering underneath
    if (!wsLoaded && peaks.length > 0) {
      const progressRatio = duration > 0 ? currentTime / duration : 0;
      const barCount = Math.min(180, peaks.length * zoomLevel);
      const barW = w / barCount;
      for (let i = 0; i < barCount; i++) {
        const peak = peaks[i % peaks.length];
        const barH = Math.max(4, peak * (h * 0.78));
        const x = i * barW;
        const y = (h - barH) / 2;
        const played = i / barCount <= progressRatio;
        ctx.fillStyle = played ? '#8B5CF6' : 'rgba(255,255,255,0.22)';
        ctx.fillRect(x, y, Math.max(2, barW - 2), barH);
      }
    }

    // Active / selected regions
    const activeRegions = dragRegion
      ? [{ id: 'draft', start: dragRegion.start, end: dragRegion.end, color: 'rgba(0, 206, 201, 0.25)', label: 'Selection' }]
      : regions;

    for (const reg of activeRegions) {
      if (duration <= 0) continue;
      const rx = (reg.start / duration) * w;
      const rw = Math.max(4, ((reg.end - reg.start) / duration) * w);
      ctx.fillStyle = reg.color || 'rgba(0, 206, 201, 0.22)';
      ctx.fillRect(rx, 0, rw, h);
      ctx.strokeStyle = '#00CEC9';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(rx, 0, rw, h);
    }

    // Playhead cursor
    if (duration > 0) {
      const px = (currentTime / duration) * w;
      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();
    }
  }, [peaks, currentTime, duration, regions, dragRegion, wsLoaded, zoomLevel]);

  const timeFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    return ratio * Math.max(0.1, duration);
  };

  return (
    <div className="bg-surface-900 border border-white/10 rounded-2xl p-4 space-y-3 text-white">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold">{trackName}</h4>
          <p className="text-[11px] text-white/45">Click to scrub · Drag across waveform to mark a trim region</p>
        </div>

        <div className="flex items-center gap-2">
          {regions.length > 0 && onTrimToRegion && (
            <button
              onClick={() => onTrimToRegion(regions[0].start, regions[0].end)}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-medium flex items-center gap-1.5 hover:bg-cyan-500/30"
            >
              <Scissors className="w-3.5 h-3.5" />
              Trim ({formatTime(regions[0].start)}–{formatTime(regions[0].end)})
            </button>
          )}
          <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1">
            <button onClick={() => setZoomLevel(z => Math.max(1, z - 1))} className="p-1 rounded hover:bg-white/10"><ZoomOut className="w-3.5 h-3.5" /></button>
            <span className="text-[11px] font-mono px-1">{zoomLevel}x</span>
            <button onClick={() => setZoomLevel(z => Math.min(4, z + 1))} className="p-1 rounded hover:bg-white/10"><ZoomIn className="w-3.5 h-3.5" /></button>
          </div>
        </div>
      </div>

      <div className="relative h-32 bg-surface-950 rounded-xl overflow-hidden border border-white/10 waveform-container">
        <div ref={wsContainerRef} className="absolute inset-0 pointer-events-none opacity-85" />
        <canvas
          ref={canvasRef}
          width={960}
          height={128}
          onPointerDown={(e) => {
            const t = timeFromPointer(e);
            dragStartRef.current = t;
            setDragRegion({ start: t, end: t });
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (dragStartRef.current === null) return;
            const t = timeFromPointer(e);
            setDragRegion({
              start: Math.min(dragStartRef.current, t),
              end: Math.max(dragStartRef.current, t),
            });
          }}
          onPointerUp={(e) => {
            const t = timeFromPointer(e);
            if (dragStartRef.current !== null && Math.abs(t - dragStartRef.current) < 0.2) {
              onSeek(t);
              setDragRegion(null);
            } else if (dragRegion && onUpdateRegion) {
              onUpdateRegion(Number(dragRegion.start.toFixed(2)), Number(dragRegion.end.toFixed(2)));
              setDragRegion(null);
            }
            dragStartRef.current = null;
          }}
          className="relative z-10 w-full h-full cursor-crosshair block"
        />
      </div>
    </div>
  );
}
