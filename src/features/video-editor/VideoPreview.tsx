/* ═══════════════════════════════════════════════════════════════════
   VideoPreview — Responsive Composited Video + Text Overlay Player
   Supports both uploaded HTML5 videos and procedural studio demo clips,
   applying clip transitions, playback speed, and timed text overlays.
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useEffect, useRef } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize2, SkipBack, SkipForward, Square } from 'lucide-react';
import type { TextOverlay, VideoClip } from '@/types';
import { formatTime } from '@/lib/utils';

interface VideoPreviewProps {
  activeClip: VideoClip | null;
  textOverlays: TextOverlay[];
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  volume: number;
  muted: boolean;
  resolution: { width: number; height: number };
  onTogglePlay: () => void;
  onStop: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
}

export function VideoPreview({
  activeClip,
  textOverlays,
  currentTime,
  duration,
  isPlaying,
  volume,
  muted,
  resolution,
  onTogglePlay,
  onStop,
  onSeek,
  onVolumeChange,
  onToggleMute,
  canvasRef,
}: VideoPreviewProps) {
  const internalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const compCanvasRef = canvasRef || internalCanvasRef;
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync underlying HTMLVideoElement if active clip has a real video src
  useEffect(() => {
    const vid = videoElRef.current;
    if (!vid || !activeClip?.src) return;
    if (vid.src !== activeClip.src) {
      vid.src = activeClip.src;
    }
    const localTime = Math.max(0, (currentTime - activeClip.startTime) * (activeClip.speed || 1));
    if (Math.abs(vid.currentTime - localTime) > 0.25) {
      vid.currentTime = localTime;
    }
    vid.playbackRate = activeClip.speed || 1;
    vid.volume = muted ? 0 : Math.min(1, volume * (activeClip.volume ?? 1));
    if (isPlaying && vid.paused) {
      vid.play().catch(() => {});
    } else if (!isPlaying && !vid.paused) {
      vid.pause();
    }
  }, [activeClip, currentTime, isPlaying, volume, muted]);

  // Composite frame onto preview canvas (used for both display & WebM export)
  useEffect(() => {
    const canvas = compCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#090B10';
    ctx.fillRect(0, 0, w, h);

    if (activeClip) {
      const elapsed = Math.max(0, currentTime - activeClip.startTime);
      const clipDur = Math.max(0.1, activeClip.endTime - activeClip.startTime);
      let alpha = 1;
      let scale = 1;
      let wipeOffset = 0;

      if (activeClip.transitions?.in === 'fade' || activeClip.transitions?.in === 'dissolve') {
        alpha = Math.min(1, elapsed / 0.75);
      }
      if (activeClip.transitions?.out === 'fade' || activeClip.transitions?.out === 'dissolve') {
        alpha = Math.min(alpha, Math.min(1, (clipDur - elapsed) / 0.75));
      }
      if (activeClip.transitions?.in === 'zoom-in') {
        scale = 0.85 + 0.15 * Math.min(1, elapsed / 0.8);
      }
      if (activeClip.transitions?.in === 'wipe-left') {
        wipeOffset = Math.max(0, (1 - Math.min(1, elapsed / 0.75)) * w);
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.translate(w / 2, h / 2);
      ctx.scale(scale, scale);
      ctx.translate(-w / 2 + wipeOffset, -h / 2);

      const vid = videoElRef.current;
      if (activeClip.src && vid && vid.readyState >= 2) {
        ctx.drawImage(vid, 0, 0, w, h);
      } else {
        // Procedural animated studio backdrop for demo clips without file upload
        const hue = (currentTime * 35 + activeClip.trackIndex * 70) % 360;
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, `hsl(${hue}, 70%, 24%)`);
        grad.addColorStop(0.5, `hsl(${(hue + 55) % 360}, 75%, 36%)`);
        grad.addColorStop(1, `hsl(${(hue + 110) % 360}, 65%, 18%)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Animated motion rings
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 3;
        for (let r = 1; r <= 4; r++) {
          const radius = ((currentTime * 60 + r * 55) % 280) + 40;
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, radius, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = '700 34px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(activeClip.name, w / 2, h / 2 - 8);
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = '500 16px JetBrains Mono, monospace';
        ctx.fillText(`Clip ${formatTime(elapsed)} / ${formatTime(clipDur)}`, w / 2, h / 2 + 28);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '500 20px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No clip at playhead', w / 2, h / 2);
    }

    // Active Timed Text Overlays
    const activeTexts = textOverlays.filter(t => currentTime >= t.startTime && currentTime <= t.endTime);
    for (const overlay of activeTexts) {
      ctx.save();
      const px = (overlay.x / 100) * w;
      const py = (overlay.y / 100) * h;
      ctx.font = `700 ${overlay.fontSize * (w / 960)}px ${overlay.fontFamily || 'Inter'}, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (overlay.backgroundColor && overlay.backgroundColor !== 'transparent') {
        const metrics = ctx.measureText(overlay.text);
        const padX = 20;
        const padY = 12;
        ctx.fillStyle = overlay.backgroundColor;
        ctx.fillRect(px - metrics.width / 2 - padX, py - overlay.fontSize / 2 - padY, metrics.width + padX * 2, overlay.fontSize + padY * 2);
      }
      ctx.fillStyle = overlay.color;
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 10;
      ctx.fillText(overlay.text, px, py);
      ctx.restore();
    }
  }, [activeClip, textOverlays, currentTime, compCanvasRef]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else containerRef.current.requestFullscreen().catch(() => {});
  };

  return (
    <div ref={containerRef} className="flex-1 min-h-0 flex flex-col bg-[#0D0F17] p-4 gap-3">
      {/* Hidden video element driving decoded frames */}
      <video ref={videoElRef} className="hidden" playsInline crossOrigin="anonymous" />

      {/* Preview Viewport */}
      <div className="flex-1 min-h-0 flex items-center justify-center relative">
        <div className="relative h-full max-h-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/10 flex items-center justify-center">
          <canvas
            ref={compCanvasRef}
            width={960}
            height={540}
            className="w-full h-full object-contain"
          />
          <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/60 text-[10px] font-mono text-white/75">
            {resolution.width}×{resolution.height}
          </span>
        </div>
      </div>

      {/* Transport & Scrubbing Controls */}
      <div className="h-12 px-4 bg-surface-900 rounded-xl border border-white/10 flex items-center justify-between gap-4 text-white shrink-0">
        <div className="flex items-center gap-1.5">
          <button onClick={() => onSeek(Math.max(0, currentTime - 5))} className="p-1.5 rounded-lg hover:bg-white/10 text-white/70 hover:text-white" title="-5s">
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            onClick={onTogglePlay}
            className="w-9 h-9 rounded-xl bg-brand-500 hover:bg-brand-600 flex items-center justify-center shadow-lg shadow-brand-500/25"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <button onClick={onStop} className="p-1.5 rounded-lg hover:bg-white/10 text-white/70 hover:text-white" title="Stop">
            <Square className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => onSeek(Math.min(duration, currentTime + 5))} className="p-1.5 rounded-lg hover:bg-white/10 text-white/70 hover:text-white" title="+5s">
            <SkipForward className="w-4 h-4" />
          </button>
          <span className="ml-2 text-xs font-mono tabular-nums text-white/80">
            {formatTime(currentTime)} <span className="text-white/35">/ {formatTime(duration)}</span>
          </span>
        </div>

        {/* Scrub Bar */}
        <input
          type="range"
          min={0}
          max={Math.max(1, duration)}
          step={0.05}
          value={currentTime}
          onChange={(e) => onSeek(Number(e.target.value))}
          className="flex-1 h-1.5 accent-brand-500 cursor-pointer"
        />

        {/* Volume & Fullscreen */}
        <div className="flex items-center gap-2">
          <button onClick={onToggleMute} className="p-1.5 rounded-lg hover:bg-white/10 text-white/70">
            {muted || volume === 0 ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            className="w-20 h-1 accent-brand-400 cursor-pointer"
          />
          <button onClick={toggleFullscreen} className="p-1.5 rounded-lg hover:bg-white/10 text-white/70" title="Fullscreen">
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
