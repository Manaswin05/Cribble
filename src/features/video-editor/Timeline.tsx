/* ═══════════════════════════════════════════════════════════════════
   Timeline — Multi-Track Non-Linear Video & Overlay Timeline
   Supports clip dragging, split at playhead, track mute/lock/hide,
   timeline zoom, and time ruler scrubbing.
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useRef, useState } from 'react';
import {
  Scissors, Plus, Volume2, VolumeX, Lock, Unlock, Eye, EyeOff,
  Film, Type, Music, ZoomIn, ZoomOut, Trash2
} from 'lucide-react';
import type { TextOverlay, VideoClip, VideoTrack } from '@/types';
import { cn, formatTime } from '@/lib/utils';

interface TimelineProps {
  tracks: VideoTrack[];
  textOverlays: TextOverlay[];
  duration: number;
  currentTime: number;
  selectedClipId: string | null;
  selectedOverlayId: string | null;
  onSeek: (t: number) => void;
  onSelectClip: (clipId: string | null) => void;
  onSelectOverlay: (overlayId: string | null) => void;
  onMoveClip: (clipId: string, newStartTime: number) => void;
  onSplitAtPlayhead: () => void;
  onAddTrack: (type: 'video' | 'audio') => void;
  onDeleteTrack: (trackId: string) => void;
  onToggleTrackProp: (trackId: string, prop: 'muted' | 'locked' | 'visible') => void;
}

export function Timeline({
  tracks,
  textOverlays,
  duration,
  currentTime,
  selectedClipId,
  selectedOverlayId,
  onSeek,
  onSelectClip,
  onSelectOverlay,
  onMoveClip,
  onSplitAtPlayhead,
  onAddTrack,
  onDeleteTrack,
  onToggleTrackProp,
}: TimelineProps) {
  const [pxPerSec, setPxPerSec] = useState(42);
  const trackAreaRef = useRef<HTMLDivElement>(null);
  const dragClipRef = useRef<{ id: string; startX: number; origStart: number } | null>(null);

  const totalWidth = Math.max(800, Math.ceil(duration + 4) * pxPerSec);
  const ticks = Array.from({ length: Math.ceil(duration + 4) + 1 }, (_, i) => i);

  const handleRulerPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, e.clientX - rect.left);
    onSeek(Math.min(duration, x / pxPerSec));
  };

  const handleClipPointerDown = (e: React.PointerEvent, clip: VideoClip, trackLocked: boolean) => {
    e.stopPropagation();
    onSelectOverlay(null);
    onSelectClip(clip.id);
    if (trackLocked) return;
    dragClipRef.current = { id: clip.id, startX: e.clientX, origStart: clip.startTime };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleClipPointerMove = (e: React.PointerEvent) => {
    if (!dragClipRef.current) return;
    const dx = e.clientX - dragClipRef.current.startX;
    const nextStart = Math.max(0, dragClipRef.current.origStart + dx / pxPerSec);
    onMoveClip(dragClipRef.current.id, Number(nextStart.toFixed(2)));
  };

  const handleClipPointerUp = () => {
    dragClipRef.current = null;
  };

  return (
    <div className="h-[260px] bg-surface-900 border-t border-white/10 flex flex-col select-none text-white shrink-0">
      {/* Timeline Action Toolbar */}
      <div className="h-9 px-3 border-b border-white/10 flex items-center justify-between bg-surface-950/70">
        <div className="flex items-center gap-1.5">
          <button
            onClick={onSplitAtPlayhead}
            disabled={!selectedClipId}
            className="px-2.5 py-1 rounded-md text-xs font-medium bg-white/5 hover:bg-white/15 disabled:opacity-35 flex items-center gap-1.5 transition-colors"
            title="Split selected clip at playhead"
          >
            <Scissors className="w-3.5 h-3.5 text-brand-400" /> Split at Playhead
          </button>
          <button
            onClick={() => onAddTrack('video')}
            className="px-2 py-1 rounded-md text-xs bg-white/5 hover:bg-white/15 flex items-center gap-1 text-white/75"
          >
            <Plus className="w-3 h-3" /> Video Track
          </button>
          <button
            onClick={() => onAddTrack('audio')}
            className="px-2 py-1 rounded-md text-xs bg-white/5 hover:bg-white/15 flex items-center gap-1 text-white/75"
          >
            <Plus className="w-3 h-3" /> Audio Track
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-white/60">
          <button onClick={() => setPxPerSec(p => Math.max(16, p - 8))} className="p-1 rounded hover:bg-white/10" title="Zoom Out Timeline">
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-[11px] tabular-nums">{pxPerSec}px/s</span>
          <button onClick={() => setPxPerSec(p => Math.min(120, p + 8))} className="p-1 rounded hover:bg-white/10" title="Zoom In Timeline">
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Tracks + Scrollable Timeline Area */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Track Headers */}
        <div className="w-48 bg-surface-950 border-r border-white/10 flex flex-col shrink-0 overflow-y-auto">
          <div className="h-6 border-b border-white/10 px-3 flex items-center text-[10px] font-semibold uppercase tracking-wider text-white/40">
            Tracks
          </div>
          {tracks.map(track => (
            <div key={track.id} className="h-14 px-2.5 border-b border-white/5 flex items-center justify-between gap-1">
              <div className="flex items-center gap-1.5 min-w-0">
                {track.type === 'video' ? <Film className="w-3.5 h-3.5 text-brand-400 shrink-0" /> : <Music className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
                <span className="text-xs font-medium truncate">{track.name}</span>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                <button onClick={() => onToggleTrackProp(track.id, 'muted')} className="p-1 rounded hover:bg-white/10" title="Mute">
                  {track.muted ? <VolumeX className="w-3 h-3 text-red-400" /> : <Volume2 className="w-3 h-3 text-white/50" />}
                </button>
                <button onClick={() => onToggleTrackProp(track.id, 'visible')} className="p-1 rounded hover:bg-white/10" title="Toggle Visibility">
                  {track.visible ? <Eye className="w-3 h-3 text-white/50" /> : <EyeOff className="w-3 h-3 text-amber-400" />}
                </button>
                <button onClick={() => onToggleTrackProp(track.id, 'locked')} className="p-1 rounded hover:bg-white/10" title="Lock Track">
                  {track.locked ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3 text-white/50" />}
                </button>
                {tracks.length > 1 && (
                  <button onClick={() => onDeleteTrack(track.id)} className="p-1 rounded hover:bg-red-500/20 text-white/40 hover:text-red-400" title="Delete Track">
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          ))}
          {/* Dedicated Text Overlays Track */}
          <div className="h-12 px-2.5 border-b border-white/5 flex items-center gap-1.5 text-pink-300">
            <Type className="w-3.5 h-3.5 shrink-0" />
            <span className="text-xs font-medium">Text Overlays</span>
          </div>
        </div>

        {/* Scrollable Clip Lanes */}
        <div ref={trackAreaRef} className="flex-1 overflow-auto relative bg-[#12141E]">
          <div style={{ width: `${totalWidth}px` }} className="relative min-h-full">
            {/* Time Ruler */}
            <div
              onPointerDown={handleRulerPointer}
              className="h-6 bg-surface-900 border-b border-white/10 relative cursor-pointer sticky top-0 z-20"
            >
              {ticks.map(sec => (
                <div key={sec} style={{ left: `${sec * pxPerSec}px` }} className="absolute top-0 bottom-0 border-l border-white/15 pl-1 text-[10px] font-mono text-white/45">
                  {formatTime(sec)}
                </div>
              ))}
            </div>

            {/* Video / Audio Track Lanes */}
            {tracks.map(track => (
              <div key={track.id} className={cn('h-14 border-b border-white/5 relative timeline-track', track.locked && 'opacity-60')}>
                {track.clips.map(clip => {
                  const left = clip.startTime * pxPerSec;
                  const width = Math.max(24, (clip.endTime - clip.startTime) * pxPerSec);
                  const selected = selectedClipId === clip.id;
                  return (
                    <div
                      key={clip.id}
                      onPointerDown={(e) => handleClipPointerDown(e, clip, track.locked)}
                      onPointerMove={handleClipPointerMove}
                      onPointerUp={handleClipPointerUp}
                      style={{ left, width }}
                      className={cn(
                        'absolute top-2 bottom-2 rounded-lg px-2.5 flex items-center justify-between text-xs font-medium cursor-grab active:cursor-grabbing overflow-hidden border transition-shadow',
                        track.type === 'video' ? 'bg-brand-600/80 border-brand-400/60' : 'bg-cyan-600/80 border-cyan-400/60',
                        selected && 'ring-2 ring-white shadow-lg z-10'
                      )}
                    >
                      <span className="truncate">{clip.name}</span>
                      <span className="text-[10px] opacity-70 tabular-nums ml-2 shrink-0">
                        {(clip.endTime - clip.startTime).toFixed(1)}s
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}

            {/* Text Overlay Track Lane */}
            <div className="h-12 border-b border-white/5 relative timeline-track">
              {textOverlays.map(ov => {
                const left = ov.startTime * pxPerSec;
                const width = Math.max(24, (ov.endTime - ov.startTime) * pxPerSec);
                const selected = selectedOverlayId === ov.id;
                return (
                  <div
                    key={ov.id}
                    onClick={() => {
                      onSelectClip(null);
                      onSelectOverlay(ov.id);
                    }}
                    style={{ left, width }}
                    className={cn(
                      'absolute top-2 bottom-2 rounded-lg px-2 flex items-center text-[11px] font-medium bg-pink-600/80 border border-pink-400/60 cursor-pointer truncate',
                      selected && 'ring-2 ring-white z-10'
                    )}
                  >
                    T: {ov.text}
                  </div>
                );
              })}
            </div>

            {/* Playhead Red Indicator */}
            <div
              style={{ left: `${currentTime * pxPerSec}px` }}
              className="absolute top-0 bottom-0 w-0.5 bg-rose-500 pointer-events-none z-30"
            >
              <div className="w-3 h-3 -ml-[5px] bg-rose-500 rotate-45 -mt-1 rounded-xs" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
