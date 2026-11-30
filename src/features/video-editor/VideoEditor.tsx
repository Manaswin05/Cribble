/* ═══════════════════════════════════════════════════════════════════
   VideoEditor — Multi-Track Video Studio + Real WebM Export
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Film, Type, Upload, Sparkles, SlidersHorizontal, Trash2, Download, Loader2
} from 'lucide-react';
import { Button, ColorPicker, Input, Modal, Select, Slider } from '@/components/ui';
import { VIDEO_RESOLUTIONS } from '@/lib/constants';
import type { TextOverlay, TransitionType, VideoClip, VideoTrack } from '@/types';
import { VideoPreview } from './VideoPreview';
import { Timeline } from './Timeline';
import { downloadBlob, formatTime, generateId } from '@/lib/utils';
import { toast } from 'sonner';

const INITIAL_TRACKS: VideoTrack[] = [
  {
    id: 'track-v1',
    name: 'Main Video',
    type: 'video',
    muted: false,
    locked: false,
    visible: true,
    clips: [
      {
        id: 'clip-intro',
        src: '',
        name: 'Studio Intro Reel',
        startTime: 0,
        endTime: 6,
        duration: 6,
        trackIndex: 0,
        offsetX: 0,
        volume: 1,
        speed: 1,
        transitions: { in: 'fade', out: 'dissolve' },
      },
      {
        id: 'clip-main',
        src: '',
        name: 'Product Showcase',
        startTime: 6,
        endTime: 14,
        duration: 8,
        trackIndex: 1,
        offsetX: 0,
        volume: 1,
        speed: 1,
        transitions: { in: 'zoom-in', out: 'fade' },
      },
    ],
  },
  {
    id: 'track-a1',
    name: 'Background Score',
    type: 'audio',
    muted: false,
    locked: false,
    visible: true,
    clips: [],
  },
];

const INITIAL_OVERLAYS: TextOverlay[] = [
  {
    id: 'ov-1',
    text: 'CRIBBLE STUDIO 2.0',
    startTime: 0.8,
    endTime: 5.2,
    x: 50,
    y: 78,
    fontSize: 38,
    fontFamily: 'Inter',
    color: '#FFFFFF',
    backgroundColor: 'rgba(108, 92, 231, 0.85)',
  },
];

export function VideoEditor() {
  const [tracks, setTracks] = useState<VideoTrack[]>(INITIAL_TRACKS);
  const [textOverlays, setTextOverlays] = useState<TextOverlay[]>(INITIAL_OVERLAYS);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [resolution, setResolution] = useState<{ width: number; height: number }>({ width: 1920, height: 1080 });

  const [selectedClipId, setSelectedClipId] = useState<string | null>('clip-intro');
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const compCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const duration = useMemo(() => {
    let maxT = 14;
    tracks.forEach(t => t.clips.forEach(c => { maxT = Math.max(maxT, c.endTime); }));
    textOverlays.forEach(o => { maxT = Math.max(maxT, o.endTime); });
    return maxT;
  }, [tracks, textOverlays]);

  // Playback loop
  useEffect(() => {
    if (!isPlaying) return;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setCurrentTime(prev => {
        const next = prev + dt;
        if (next >= duration) {
          setIsPlaying(false);
          return duration;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, duration]);

  // Listen to global Export trigger
  useEffect(() => {
    const handler = () => setExportOpen(true);
    window.addEventListener('cribble:open-export', handler);
    return () => window.removeEventListener('cribble:open-export', handler);
  }, []);

  // Determine active visible video clip at playhead
  const activeClip = useMemo(() => {
    for (const track of tracks) {
      if (track.type !== 'video' || !track.visible) continue;
      const found = track.clips.find(c => currentTime >= c.startTime && currentTime <= c.endTime);
      if (found) return found;
    }
    return null;
  }, [tracks, currentTime]);

  const selectedClip = useMemo(() => {
    for (const t of tracks) {
      const c = t.clips.find(item => item.id === selectedClipId);
      if (c) return c;
    }
    return null;
  }, [tracks, selectedClipId]);

  const selectedOverlay = useMemo(
    () => textOverlays.find(o => o.id === selectedOverlayId) || null,
    [textOverlays, selectedOverlayId]
  );

  const handleUploadMedia = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach(file => {
      const url = URL.createObjectURL(file);
      const isAudio = file.type.startsWith('audio/');
      const probe = document.createElement(isAudio ? 'audio' : 'video');
      probe.src = url;
      probe.onloadedmetadata = () => {
        const clipDur = Math.max(2, Number((probe.duration || 8).toFixed(1)));
        setTracks(prev => prev.map((t, idx) => {
          const targetIdx = isAudio ? prev.findIndex(tr => tr.type === 'audio') : 0;
          if (idx !== (targetIdx === -1 ? 0 : targetIdx)) return t;
          const lastEnd = t.clips.reduce((m, c) => Math.max(m, c.endTime), 0);
          const newClip: VideoClip = {
            id: generateId(),
            src: url,
            name: file.name,
            startTime: lastEnd,
            endTime: lastEnd + clipDur,
            duration: clipDur,
            trackIndex: idx,
            offsetX: 0,
            volume: 1,
            speed: 1,
          };
          setSelectedClipId(newClip.id);
          return { ...t, clips: [...t.clips, newClip] };
        }));
        toast.success(`Added "${file.name}" to timeline`);
      };
    });
  };

  const updateSelectedClip = (updates: Partial<VideoClip>) => {
    if (!selectedClipId) return;
    setTracks(prev => prev.map(t => ({
      ...t,
      clips: t.clips.map(c => c.id === selectedClipId ? { ...c, ...updates } : c),
    })));
  };

  const splitAtPlayhead = () => {
    if (!selectedClip) return;
    if (currentTime <= selectedClip.startTime + 0.2 || currentTime >= selectedClip.endTime - 0.2) {
      toast.warning('Move playhead inside the selected clip to split it');
      return;
    }
    const left: VideoClip = { ...selectedClip, endTime: Number(currentTime.toFixed(2)), duration: Number((currentTime - selectedClip.startTime).toFixed(2)) };
    const right: VideoClip = {
      ...selectedClip,
      id: generateId(),
      name: `${selectedClip.name} (Part 2)`,
      startTime: Number(currentTime.toFixed(2)),
      duration: Number((selectedClip.endTime - currentTime).toFixed(2)),
    };
    setTracks(prev => prev.map(t => ({
      ...t,
      clips: t.clips.flatMap(c => c.id === selectedClip.id ? [left, right] : [c]),
    })));
    setSelectedClipId(right.id);
    toast.success('Clip split at playhead');
  };

  const addTextOverlay = () => {
    const ov: TextOverlay = {
      id: generateId(),
      text: 'New Caption',
      startTime: Number(currentTime.toFixed(1)),
      endTime: Number(Math.min(duration, currentTime + 4).toFixed(1)),
      x: 50,
      y: 80,
      fontSize: 34,
      fontFamily: 'Inter',
      color: '#FFFFFF',
      backgroundColor: 'rgba(15, 23, 42, 0.75)',
    };
    setTextOverlays(prev => [...prev, ov]);
    setSelectedClipId(null);
    setSelectedOverlayId(ov.id);
    toast.success('Added text overlay at playhead');
  };

  // Real client-side WebM render using Canvas captureStream + MediaRecorder
  const exportWebM = async () => {
    const canvas = compCanvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      toast.error('WebM MediaRecorder export is unavailable in this browser');
      return;
    }
    setIsExporting(true);
    setIsPlaying(false);
    setCurrentTime(0);

    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      downloadBlob(blob, 'cribble-video.webm');
      setIsExporting(false);
      setExportOpen(false);
      toast.success('Exported WebM video');
    };

    recorder.start();
    setIsPlaying(true);

    const checkInterval = setInterval(() => {
      setCurrentTime(curr => {
        if (curr >= duration - 0.1) {
          clearInterval(checkInterval);
          setIsPlaying(false);
          recorder.stop();
        }
        return curr;
      });
    }, 150);
  };

  return (
    <div className="flex-1 flex h-full min-h-0 overflow-hidden bg-surface-950">
      {/* Left Media Tools Rail */}
      <aside className="w-56 bg-surface-900 border-r border-white/10 p-3 flex flex-col gap-3 text-white shrink-0">
        <div className="text-xs font-semibold uppercase tracking-wider text-white/45 flex items-center gap-1.5">
          <Film className="w-3.5 h-3.5 text-brand-400" /> Media Bin
        </div>

        <label className="p-4 border-2 border-dashed border-white/15 hover:border-brand-400 rounded-xl flex flex-col items-center gap-1.5 text-center cursor-pointer bg-white/5 transition-colors">
          <Upload className="w-5 h-5 text-brand-400" />
          <span className="text-xs font-medium">Upload Video / Audio</span>
          <span className="text-[10px] text-white/40">MP4, WebM, MP3, WAV</span>
          <input type="file" accept="video/*,audio/*" multiple className="hidden" onChange={(e) => handleUploadMedia(e.target.files)} />
        </label>

        <Button size="sm" variant="secondary" className="w-full justify-start" onClick={addTextOverlay}>
          <Type className="w-4 h-4 text-pink-500" /> Add Text Overlay
        </Button>

        <div className="pt-2 border-t border-white/10 space-y-2">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-white/40 block">Output Resolution</label>
          <select
            value={`${resolution.width}x${resolution.height}`}
            onChange={(e) => {
              const [w, h] = e.target.value.split('x').map(Number);
              setResolution({ width: w, height: h });
            }}
            className="w-full h-8 px-2 text-xs bg-surface-950 border border-white/15 rounded-lg text-white"
          >
            {VIDEO_RESOLUTIONS.map(r => (
              <option key={r.label} value={`${r.width}x${r.height}`}>{r.label} ({r.width}×{r.height})</option>
            ))}
          </select>
        </div>

        <div className="mt-auto p-3 rounded-xl bg-white/5 border border-white/10 text-[11px] text-white/55">
          Drag clips on the timeline below, split at the playhead, or customize transitions in the right inspector.
        </div>
      </aside>

      {/* Center Stage: Preview + Timeline */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        <VideoPreview
          activeClip={activeClip}
          textOverlays={textOverlays}
          currentTime={currentTime}
          duration={duration}
          isPlaying={isPlaying}
          volume={volume}
          muted={muted}
          resolution={resolution}
          onTogglePlay={() => {
            if (currentTime >= duration) setCurrentTime(0);
            setIsPlaying(p => !p);
          }}
          onStop={() => { setIsPlaying(false); setCurrentTime(0); }}
          onSeek={setCurrentTime}
          onVolumeChange={setVolume}
          onToggleMute={() => setMuted(m => !m)}
          canvasRef={compCanvasRef}
        />

        <Timeline
          tracks={tracks}
          textOverlays={textOverlays}
          duration={duration}
          currentTime={currentTime}
          selectedClipId={selectedClipId}
          selectedOverlayId={selectedOverlayId}
          onSeek={setCurrentTime}
          onSelectClip={setSelectedClipId}
          onSelectOverlay={setSelectedOverlayId}
          onMoveClip={(clipId, newStart) => {
            setTracks(prev => prev.map(t => ({
              ...t,
              clips: t.clips.map(c => {
                if (c.id !== clipId) return c;
                const dur = c.endTime - c.startTime;
                return { ...c, startTime: newStart, endTime: Number((newStart + dur).toFixed(2)) };
              }),
            })));
          }}
          onSplitAtPlayhead={splitAtPlayhead}
          onAddTrack={(type) => {
            setTracks(prev => [...prev, {
              id: generateId(),
              name: `${type === 'video' ? 'Video' : 'Audio'} ${prev.length + 1}`,
              type,
              clips: [],
              muted: false,
              locked: false,
              visible: true,
            }]);
          }}
          onDeleteTrack={(id) => setTracks(prev => prev.filter(t => t.id !== id))}
          onToggleTrackProp={(id, prop) => setTracks(prev => prev.map(t => t.id === id ? { ...t, [prop]: !t[prop] } : t))}
        />
      </div>

      {/* Right Clip / Overlay Inspector */}
      <aside className="w-[300px] h-full bg-white border-l border-surface-200 p-4 overflow-y-auto shrink-0 space-y-4">
        <h3 className="text-sm font-semibold text-surface-900 flex items-center gap-2 pb-3 border-b border-surface-100">
          <SlidersHorizontal className="w-4 h-4 text-brand-500" />
          {selectedClip ? 'Clip Inspector' : selectedOverlay ? 'Text Overlay Inspector' : 'Timeline Inspector'}
        </h3>

        {selectedClip && (
          <div className="space-y-4">
            <Input label="Clip Name" value={selectedClip.name} onChange={(e) => updateSelectedClip({ name: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <Input label="Start (s)" type="number" step="0.1" value={selectedClip.startTime} onChange={(e) => updateSelectedClip({ startTime: Math.max(0, Number(e.target.value)) })} />
              <Input label="End (s)" type="number" step="0.1" value={selectedClip.endTime} onChange={(e) => updateSelectedClip({ endTime: Math.max(selectedClip.startTime + 0.5, Number(e.target.value)) })} />
            </div>
            <Slider label="Playback Speed" value={selectedClip.speed} min={0.25} max={3} step={0.25} suffix="x" onChange={(v) => updateSelectedClip({ speed: v })} />
            <Slider label="Clip Volume" value={Math.round(selectedClip.volume * 100)} min={0} max={100} suffix="%" onChange={(v) => updateSelectedClip({ volume: v / 100 })} />

            <Select
              label="Intro Transition"
              icon={<Sparkles className="w-3 h-3" />}
              value={selectedClip.transitions?.in || 'fade'}
              options={[
                { label: 'Fade In', value: 'fade' },
                { label: 'Dissolve', value: 'dissolve' },
                { label: 'Wipe Left', value: 'wipe-left' },
                { label: 'Zoom In', value: 'zoom-in' },
              ]}
              onChange={(v) => updateSelectedClip({ transitions: { ...selectedClip.transitions, in: v as TransitionType } })}
            />
            <Select
              label="Outro Transition"
              icon={<Sparkles className="w-3 h-3" />}
              value={selectedClip.transitions?.out || 'fade'}
              options={[
                { label: 'Fade Out', value: 'fade' },
                { label: 'Dissolve', value: 'dissolve' },
                { label: 'Zoom Out', value: 'zoom-out' },
              ]}
              onChange={(v) => updateSelectedClip({ transitions: { ...selectedClip.transitions, out: v as TransitionType } })}
            />

            <Button
              size="sm"
              variant="danger"
              className="w-full"
              onClick={() => {
                setTracks(prev => prev.map(t => ({ ...t, clips: t.clips.filter(c => c.id !== selectedClip.id) })));
                setSelectedClipId(null);
              }}
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove Clip
            </Button>
          </div>
        )}

        {selectedOverlay && (
          <div className="space-y-4">
            <Input
              label="Overlay Text"
              value={selectedOverlay.text}
              onChange={(e) => setTextOverlays(prev => prev.map(o => o.id === selectedOverlay.id ? { ...o, text: e.target.value } : o))}
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Start (s)" type="number" step="0.1" value={selectedOverlay.startTime}
                onChange={(e) => setTextOverlays(prev => prev.map(o => o.id === selectedOverlay.id ? { ...o, startTime: Number(e.target.value) } : o))}
              />
              <Input
                label="End (s)" type="number" step="0.1" value={selectedOverlay.endTime}
                onChange={(e) => setTextOverlays(prev => prev.map(o => o.id === selectedOverlay.id ? { ...o, endTime: Number(e.target.value) } : o))}
              />
            </div>
            <Slider
              label="X Position" value={selectedOverlay.x} min={10} max={90} suffix="%"
              onChange={(v) => setTextOverlays(prev => prev.map(o => o.id === selectedOverlay.id ? { ...o, x: v } : o))}
            />
            <Slider
              label="Y Position" value={selectedOverlay.y} min={10} max={90} suffix="%"
              onChange={(v) => setTextOverlays(prev => prev.map(o => o.id === selectedOverlay.id ? { ...o, y: v } : o))}
            />
            <Slider
              label="Font Size" value={selectedOverlay.fontSize} min={16} max={96} suffix="px"
              onChange={(v) => setTextOverlays(prev => prev.map(o => o.id === selectedOverlay.id ? { ...o, fontSize: v } : o))}
            />
            <ColorPicker
              label="Text Color" value={selectedOverlay.color}
              onChange={(v) => setTextOverlays(prev => prev.map(o => o.id === selectedOverlay.id ? { ...o, color: v } : o))}
            />
            <Button
              size="sm" variant="danger" className="w-full"
              onClick={() => {
                setTextOverlays(prev => prev.filter(o => o.id !== selectedOverlay.id));
                setSelectedOverlayId(null);
              }}
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove Overlay
            </Button>
          </div>
        )}

        {!selectedClip && !selectedOverlay && (
          <p className="text-xs text-surface-800/50">Select any clip or text overlay on the timeline to edit its timing, speed, volume, and transitions.</p>
        )}
      </aside>

      {/* Export Video Modal */}
      <Modal open={exportOpen} onClose={() => !isExporting && setExportOpen(false)} title="Render & Export Video">
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-surface-50 border border-surface-200 text-xs space-y-1">
            <div className="flex justify-between"><span>Duration</span><span className="font-mono font-semibold">{formatTime(duration)}</span></div>
            <div className="flex justify-between"><span>Resolution</span><span className="font-mono font-semibold">{resolution.width}×{resolution.height}</span></div>
          </div>
          <Button variant="primary" className="w-full" onClick={exportWebM} disabled={isExporting}>
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {isExporting ? 'Rendering Real-Time WebM...' : 'Export WebM Video'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
