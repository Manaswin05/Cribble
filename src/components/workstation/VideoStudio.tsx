'use client';

import React, { useEffect, useRef, useState } from 'react';
import { VideoCaption, VideoClip } from './types';
import { ResilientImage } from './ResilientImage';
import {
  createProceduralPavilionDataUrl,
  createProceduralSculptureDataUrl,
  drawProceduralVideoFrame,
} from './media-utils';
import { DimensionSelector } from './DimensionSelector';
import { DimensionPreset } from './dimensions';

interface VideoStudioProps {
  captions: VideoCaption[];
  setCaptions: React.Dispatch<React.SetStateAction<VideoCaption[]>>;
  clips: VideoClip[];
  setClips: React.Dispatch<React.SetStateAction<VideoClip[]>>;
  videoSize: { label: string; width: number; height: number };
  onResizeVideo: (preset: DimensionPreset) => void;
  aiProvider?: 'gemini' | 'openai' | 'anthropic' | 'ollama';
  apiKey?: string;
}

const TOTAL_DURATION = 42; // 00:42:00

function formatTimecode(sec: number): string {
  const clamped = Math.max(0, Math.min(TOTAL_DURATION, sec));
  const wholeSecs = Math.floor(clamped);
  const frames = Math.floor((clamped - wholeSecs) * 24);
  const mm = String(Math.floor(wholeSecs / 60)).padStart(2, '0');
  const ss = String(wholeSecs % 60).padStart(2, '0');
  const ff = String(frames).padStart(2, '0');
  return `${mm}:${ss}:${ff}`;
}

export async function exportTimelineToWebM(
  clips: VideoClip[],
  captions: VideoCaption[],
  onProgress?: (pct: number) => void
): Promise<Blob | null> {
  if (typeof MediaRecorder === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const totalOutSec = Math.min(
    10,
    Math.max(3, clips.reduce((acc, c) => Math.max(acc, c.start + c.duration), 0))
  );

  const stream = canvas.captureStream(30);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: 'video/webm' }));
    };

    recorder.start();
    const startMs = performance.now();
    const totalMs = totalOutSec * 1000;

    const step = () => {
      const elapsedMs = performance.now() - startMs;
      const t = elapsedMs / 1000;
      if (onProgress) onProgress(Math.min(100, Math.round((elapsedMs / totalMs) * 100)));

      const clipIdx = Math.max(
        0,
        clips.findIndex((c) => t >= c.start && t < c.start + c.duration)
      );
      const clip = clips[clipIdx] || clips[0];
      drawProceduralVideoFrame(ctx, 1280, 720, t, clipIdx, clip?.name || 'Cribble_Reel');

      const cap = captions.find((c) => t >= c.start && t <= c.start + c.duration);
      if (cap) {
        ctx.fillStyle = 'rgba(12, 14, 20, 0.85)';
        ctx.fillRect(240, 610, 800, 54);
        ctx.strokeStyle = '#424753';
        ctx.strokeRect(240, 610, 800, 54);
        ctx.fillStyle = '#E2E2EB';
        ctx.font = '600 24px "Public Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(cap.text, 640, 645);
        ctx.textAlign = 'left';
      }

      if (elapsedMs < totalMs) {
        requestAnimationFrame(step);
      } else {
        recorder.stop();
      }
    };

    requestAnimationFrame(step);
  });
}

export const VideoStudio: React.FC<VideoStudioProps> = ({
  captions,
  setCaptions,
  clips,
  setClips,
  videoSize,
  onResizeVideo,
  aiProvider = 'gemini',
  apiKey = '',
}) => {
  const [binTab, setBinTab] = useState<'clips' | 'fx' | 'text'>('clips');
  const [activeTransition, setActiveTransition] = useState<'Cross Dissolve' | 'Whip Pan'>('Cross Dissolve');
  const [playheadSec, setPlayheadSec] = useState(8.58);
  const [isPlaying, setIsPlaying] = useState(false);
  const [editingCaptionId, setEditingCaptionId] = useState<string | null>(null);
  const [aiPrompt, setAiPrompt] = useState('Fast hype reel with Whip Pan transitions and punchy captions');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState<string | null>(null);
  const [videoTheme, setVideoTheme] = useState<'cyber' | 'celebration' | 'cinematic'>('cyber');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const monitorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoElementsRef = useRef<Record<string, HTMLVideoElement>>({});
  const imageElementsRef = useRef<Record<string, HTMLImageElement>>({});
  const [audioTrack, setAudioTrack] = useState<{ name: string; url: string | null }>({
    name: 'Synth_Pulse_118bpm.wav',
    url: null,
  });

  // Seed thumbnails if empty
  useEffect(() => {
    setClips((prev) =>
      prev.map((c, idx) =>
        c.thumbnail
          ? c
          : {
              ...c,
              thumbnail:
                idx % 2 === 0
                  ? createProceduralSculptureDataUrl()
                  : createProceduralPavilionDataUrl(),
            }
      )
    );
  }, [setClips]);

  // Playback RAF loop
  useEffect(() => {
    if (!isPlaying) return;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      setPlayheadSec((prev) => {
        const next = prev + dt;
        return next >= TOTAL_DURATION ? 0 : next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  // Sync uploaded A1 Audio track playback with timeline playhead
  useEffect(() => {
    const audioEl = audioElRef.current;
    if (!audioEl || !audioTrack.url) return;
    if (isPlaying) {
      if (Math.abs(audioEl.currentTime - playheadSec) > 0.35) {
        audioEl.currentTime = playheadSec % (audioEl.duration || 30);
      }
      if (audioEl.paused) audioEl.play().catch(() => {});
    } else {
      if (!audioEl.paused) audioEl.pause();
    }
  }, [isPlaying, playheadSec, audioTrack.url]);

  const activeClipIndex = clips.findIndex(
    (c) => playheadSec >= c.start && playheadSec < c.start + c.duration
  );
  const activeClip = clips[activeClipIndex >= 0 ? activeClipIndex : 0];

  const activeCaption = captions.find(
    (c) => playheadSec >= c.start && playheadSec <= c.start + c.duration
  );

  // Real Canvas Compositor for Program Monitor (renders real <video>, <img>, or procedural motion + transitions)
  useEffect(() => {
    const canvas = monitorCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const clip = activeClip;

    if (!clip) {
      ctx.fillStyle = '#0C0E14';
      ctx.fillRect(0, 0, w, h);
      return;
    }

    const localTime = Math.max(0, playheadSec - clip.start);

    // Transition opacity/offset near clip start
    let alpha = 1;
    let offsetX = 0;
    if (localTime < 0.45) {
      const p = localTime / 0.45;
      if (activeTransition === 'Cross Dissolve') alpha = 0.25 + 0.75 * p;
      else offsetX = (1 - p) * 140;
    }

    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = alpha;
    ctx.translate(offsetX, 0);

    if (clip.mediaType === 'video' && clip.mediaUrl) {
      let vid = videoElementsRef.current[clip.id];
      if (!vid) {
        vid = document.createElement('video');
        vid.src = clip.mediaUrl;
        vid.muted = true;
        vid.playsInline = true;
        vid.preload = 'auto';
        videoElementsRef.current[clip.id] = vid;
      }
      if (Math.abs(vid.currentTime - localTime) > 0.25 && vid.readyState >= 1) {
        vid.currentTime = localTime % (vid.duration || 10);
      }
      if (isPlaying && vid.paused) {
        vid.play().catch(() => {});
      } else if (!isPlaying && !vid.paused) {
        vid.pause();
      }
      if (vid.readyState >= 2) {
        ctx.drawImage(vid, 0, 0, w, h);
      } else {
        drawProceduralVideoFrame(ctx, w, h, playheadSec, Math.max(0, activeClipIndex), clip.name, videoTheme);
      }
    } else if (clip.mediaType === 'image' && clip.mediaUrl) {
      let img = imageElementsRef.current[clip.id];
      if (!img) {
        img = new Image();
        img.src = clip.mediaUrl;
        imageElementsRef.current[clip.id] = img;
      }
      if (img.complete && img.naturalWidth > 0) {
        const zoom = 1 + (localTime / Math.max(1, clip.duration)) * 0.08;
        const dw = w * zoom;
        const dh = h * zoom;
        ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      } else {
        drawProceduralVideoFrame(ctx, w, h, playheadSec, Math.max(0, activeClipIndex), clip.name, videoTheme);
      }
    } else {
      drawProceduralVideoFrame(ctx, w, h, playheadSec, Math.max(0, activeClipIndex), clip.name, videoTheme);
    }

    ctx.restore();
  }, [playheadSec, activeClip, activeClipIndex, activeTransition, isPlaying, videoTheme]);

  const playheadPct = (playheadSec / TOTAL_DURATION) * 100;

  const handleRulerSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!rulerRef.current) return;
    const rect = rulerRef.current.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    setPlayheadSec(ratio * TOTAL_DURATION);
  };

  const handleSplitAtPlayhead = () => {
    const target = clips.find(
      (c) => playheadSec > c.start + 0.5 && playheadSec < c.start + c.duration - 0.5
    );
    if (!target) return;

    const firstDur = Number((playheadSec - target.start).toFixed(1));
    const secondDur = Number((target.duration - firstDur).toFixed(1));

    const firstHalf: VideoClip = {
      ...target,
      duration: firstDur,
    };
    const secondHalf: VideoClip = {
      id: `${target.id}-split-${Date.now()}`,
      name: target.name.replace(/\.[^.]+$/, '_B$&'),
      duration: secondDur,
      start: playheadSec,
      thumbnail: target.thumbnail,
      mediaUrl: target.mediaUrl,
      mediaType: target.mediaType,
    };

    setClips((prev) => {
      const idx = prev.findIndex((c) => c.id === target.id);
      const next = [...prev];
      next.splice(idx, 1, firstHalf, secondHalf);
      return next;
    });
  };

  const handleAddCaption = () => {
    const id = `cap-${Date.now()}`;
    const newCap: VideoCaption = {
      id,
      text: 'Zero lock-in creative workflow.',
      start: Math.max(0, Math.min(TOTAL_DURATION - 6, playheadSec)),
      duration: 6,
    };
    setCaptions((prev) => [...prev, newCap]);
    setEditingCaptionId(id);
  };

  const handleAiEditVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiStatus('AI Video Director analyzing timeline...');
    try {
      const res = await fetch('/api/ai-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: aiPrompt,
          provider: aiProvider,
          apiKey,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.theme === 'celebration' || data.theme === 'cyber' || data.theme === 'cinematic') {
          setVideoTheme(data.theme);
        }
        if (data.transition === 'Whip Pan' || data.transition === 'Cross Dissolve') {
          setActiveTransition(data.transition);
        }
        if (Array.isArray(data.captions) && data.captions.length > 0) {
          setCaptions(
            data.captions.map((c: { text: string; start: number; duration: number }, idx: number) => ({
              id: `ai-cap-${Date.now()}-${idx}`,
              text: c.text,
              start: Number(c.start) || 0,
              duration: Number(c.duration) || 4,
            }))
          );
        }
        if (typeof data.splitAtSec === 'number') {
          const splitSec = data.splitAtSec;
          setClips((prev) => {
            const target = prev.find(
              (c) => splitSec > c.start + 0.8 && splitSec < c.start + c.duration - 0.8
            );
            if (!target) return prev;
            const firstDur = Number((splitSec - target.start).toFixed(1));
            const secondDur = Number((target.duration - firstDur).toFixed(1));
            const idx = prev.findIndex((c) => c.id === target.id);
            const next = [...prev];
            next.splice(
              idx,
              1,
              { ...target, duration: firstDur },
              {
                ...target,
                id: `${target.id}-ai-${Date.now()}`,
                name: target.name.replace(/\.[^.]+$/, '_Cut$&'),
                start: splitSec,
                duration: secondDur,
              }
            );
            return next;
          });
        }
        setPlayheadSec(0);
        setIsPlaying(true);
        setAiStatus(data.summary || 'AI edit applied and playing.');
      }
    } catch {
      setAiStatus('Unable to reach AI Video Director.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleImportMedia = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const isVideo = file.type.startsWith('video/');
    const lastEnd = clips.reduce((acc, c) => Math.max(acc, c.start + c.duration), 0);

    if (isVideo) {
      const probe = document.createElement('video');
      probe.preload = 'metadata';
      probe.src = url;
      probe.onloadedmetadata = () => {
        const dur = Math.min(18, Math.max(3, Math.round(probe.duration * 10) / 10 || 8));
        setClips((prev) => [
          ...prev,
          {
            id: `clip-${Date.now()}`,
            name: file.name,
            duration: dur,
            start: Math.min(TOTAL_DURATION - dur, lastEnd),
            thumbnail: createProceduralPavilionDataUrl(),
            mediaUrl: url,
            mediaType: 'video',
          },
        ]);
        setPlayheadSec(Math.min(TOTAL_DURATION - dur, lastEnd) + 0.1);
      };
    } else {
      setClips((prev) => [
        ...prev,
        {
          id: `clip-${Date.now()}`,
          name: file.name,
          duration: 8.0,
          start: Math.min(TOTAL_DURATION - 8, lastEnd),
          thumbnail: url,
          mediaUrl: url,
          mediaType: 'image',
        },
      ]);
      setPlayheadSec(Math.min(TOTAL_DURATION - 8, lastEnd) + 0.1);
    }
    e.target.value = '';
  };

  const handleImportAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setAudioTrack({ name: file.name, url });
    setAiStatus(`Added audio track: ${file.name}`);
    e.target.value = '';
  };

  const handleAddStockClip = (label: string, dur: number) => {
    const lastEnd = clips.reduce((acc, c) => Math.max(acc, c.start + c.duration), 0);
    setClips((prev) => [
      ...prev,
      {
        id: `clip-${Date.now()}`,
        name: label,
        duration: dur,
        start: Math.min(TOTAL_DURATION - dur, lastEnd),
        thumbnail: createProceduralSculptureDataUrl(),
        mediaType: 'procedural',
      },
    ]);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Upper Split: Media Bin + Program Monitor */}
      <div className="flex-1 grid grid-cols-[248px_1fr] min-h-0">
        {/* Left Media & Transitions Bin */}
        <aside
          aria-label="Media and Transitions"
          className="bg-surface-container-low border-r border-outline-variant p-gutter-md flex flex-col gap-gutter-md overflow-y-auto"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-sm text-on-surface">Media &amp; Assets</h2>
          </div>

          {/* Prominent Add Video / Photo & Add Audio Buttons */}
          <div className="grid grid-cols-1 gap-gutter-xs">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2 px-gutter-sm rounded-sm bg-primary/15 text-primary border border-primary/40 hover:bg-primary/25 font-label text-label-md flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                video_call
              </span>
              <span>+ Add Video / Photo</span>
            </button>
            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              className="w-full py-2 px-gutter-sm rounded-sm bg-secondary/15 text-secondary border border-secondary/40 hover:bg-secondary/25 font-label text-label-md flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                library_music
              </span>
              <span>+ Add Audio (MP3/WAV)</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleImportMedia}
              className="hidden"
            />
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              onChange={handleImportAudio}
              className="hidden"
            />
            {audioTrack.url && <audio ref={audioElRef} src={audioTrack.url} className="hidden" />}
          </div>

          <div className="grid grid-cols-3 gap-gutter-xs p-gutter-xs rounded bg-surface-container-lowest border border-outline-variant">
            {(['clips', 'fx', 'text'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setBinTab(tab)}
                className={`py-gutter-xs rounded-sm font-label text-label-md capitalize cursor-pointer transition-colors ${
                  binTab === tab
                    ? 'bg-primary/15 text-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab === 'fx' ? 'FX' : tab === 'clips' ? 'Clips' : 'Text'}
              </button>
            ))}
          </div>

          {binTab === 'clips' && (
            <div className="flex flex-col gap-gutter-sm">
              {clips.map((clip) => {
                const isSelected = activeClip?.id === clip.id;
                return (
                  <button
                    key={clip.id}
                    type="button"
                    onClick={() => setPlayheadSec(clip.start + 0.2)}
                    className={`w-full text-left rounded bg-surface-container border p-gutter-xs flex items-center gap-gutter-sm cursor-pointer transition-colors ${
                      isSelected ? 'border-primary' : 'border-outline-variant hover:border-primary/60'
                    }`}
                  >
                    <ResilientImage
                      src={clip.thumbnail}
                      alt={clip.name}
                      className="w-16 h-10 object-cover rounded-sm shrink-0"
                      fallbackLabel=""
                    />
                    <div className="min-w-0">
                      <p className="font-label text-label-lg text-on-surface truncate">
                        {clip.name.replace('.mp4', '')}
                      </p>
                      <p
                        className={`font-mono text-mono-sm tabular-nums ${
                          isSelected ? 'text-primary' : 'text-on-surface-variant'
                        }`}
                      >
                        00:{clip.duration.toFixed(1).padStart(4, '0')}
                      </p>
                    </div>
                  </button>
                );
              })}
              <div className="pt-1 border-t border-outline-variant flex flex-col gap-1">
                <span className="font-mono text-mono-sm text-outline">Quick Stock Clips</span>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => handleAddStockClip('B_Roll_City.mp4', 6)}
                    className="px-2 py-1 rounded-sm bg-surface-container border border-outline-variant hover:border-primary font-mono text-mono-sm text-on-surface cursor-pointer truncate"
                  >
                    + B-Roll
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddStockClip('Outro_Card.mp4', 5)}
                    className="px-2 py-1 rounded-sm bg-surface-container border border-outline-variant hover:border-primary font-mono text-mono-sm text-on-surface cursor-pointer truncate"
                  >
                    + Outro
                  </button>
                </div>
              </div>
            </div>
          )}

          {binTab === 'fx' && (
            <div className="flex flex-col gap-gutter-xs">
              {(['Cross Dissolve', 'Whip Pan'] as const).map((fx) => (
                <button
                  key={fx}
                  type="button"
                  onClick={() => setActiveTransition(fx)}
                  className={`px-gutter-sm py-gutter-sm rounded-sm border text-left font-label text-label-md cursor-pointer ${
                    activeTransition === fx
                      ? 'bg-secondary/15 border-secondary text-secondary'
                      : 'bg-surface-container border-outline-variant text-on-surface hover:border-primary'
                  }`}
                >
                  {fx}
                </button>
              ))}
            </div>
          )}

          {binTab === 'text' && (
            <div className="flex flex-col gap-gutter-xs">
              <button
                type="button"
                onClick={handleAddCaption}
                className="px-gutter-sm py-gutter-sm rounded-sm bg-surface-container border border-outline-variant text-left font-label text-label-md text-on-surface hover:border-primary cursor-pointer"
              >
                + Centered Subtitle Overlay
              </button>
            </div>
          )}

          <div className="pt-gutter-sm border-t border-outline-variant flex flex-col gap-gutter-xs mt-auto">
            <span className="font-label text-label-md text-on-surface-variant">Transitions</span>
            <div className="grid grid-cols-2 gap-gutter-xs">
              {(['Cross Dissolve', 'Whip Pan'] as const).map((tr) => (
                <button
                  key={tr}
                  type="button"
                  onClick={() => setActiveTransition(tr)}
                  className={`px-gutter-sm py-gutter-xs rounded-sm border font-label text-label-md cursor-pointer transition-colors ${
                    activeTransition === tr
                      ? 'bg-secondary/15 border-secondary text-secondary'
                      : 'bg-surface-container border-outline-variant text-on-surface hover:border-primary'
                  }`}
                >
                  {tr}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Program Preview Monitor */}
        <main className="bg-surface-container-lowest p-gutter-lg flex flex-col items-center justify-between gap-gutter-sm min-h-0">
          {/* AI Video Director Bar */}
          <form
            onSubmit={handleAiEditVideo}
            className="w-full max-w-[760px] rounded bg-surface-container-low border border-outline-variant px-gutter-sm py-1.5 flex flex-wrap items-center gap-gutter-sm"
          >
            <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
              auto_awesome
            </span>
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Tell AI how to edit this video (e.g. 'Fast hype reel with Whip Pan & captions')..."
              className="flex-1 min-w-[200px] bg-transparent font-body text-body-sm text-on-surface focus:outline-none"
            />
            <button
              type="submit"
              disabled={aiLoading}
              className="inline-flex items-center gap-1 px-gutter-md py-1 rounded-sm bg-secondary text-on-secondary font-label text-label-md cursor-pointer hover:opacity-90 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                {aiLoading ? 'hourglass_top' : 'movie_edit'}
              </span>
              <span>{aiLoading ? 'Editing…' : 'AI Edit Video'}</span>
            </button>
            {aiStatus && (
              <span className="w-full font-mono text-mono-sm text-primary">{aiStatus}</span>
            )}
          </form>

          <div className="w-full max-w-[760px] flex items-center justify-between z-20">
            <DimensionSelector
              currentLabel={videoSize.label}
              width={videoSize.width}
              height={videoSize.height}
              allowedCategories={['video', 'screen']}
              onSelect={onResizeVideo}
            />
            <span className="font-mono text-mono-md text-secondary tabular-nums">
              {formatTimecode(playheadSec)} / 00:42:00
            </span>
          </div>

          <div
            style={{
              aspectRatio: `${videoSize.width} / ${videoSize.height}`,
              width: videoSize.width >= videoSize.height ? '100%' : 'auto',
              height: videoSize.width < videoSize.height ? '300px' : 'auto',
            }}
            className="relative max-w-[600px] max-h-[300px] rounded bg-surface-container border border-outline-variant overflow-hidden"
          >
            <canvas
              ref={monitorCanvasRef}
              width={960}
              height={540}
              className="w-full h-full object-cover"
            />

            {/* Timed Caption Overlay */}
            {activeCaption && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-gutter-md py-1 rounded bg-surface-container-lowest/90 border border-outline-variant max-w-[90%]">
                {editingCaptionId === activeCaption.id ? (
                  <input
                    type="text"
                    autoFocus
                    value={activeCaption.text}
                    onChange={(e) =>
                      setCaptions((prev) =>
                        prev.map((c) =>
                          c.id === activeCaption.id ? { ...c, text: e.target.value } : c
                        )
                      )
                    }
                    onBlur={() => setEditingCaptionId(null)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setEditingCaptionId(null);
                    }}
                    className="bg-transparent font-label text-label-lg text-on-surface text-center focus:outline-none min-w-[240px]"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingCaptionId(activeCaption.id)}
                    title="Click to edit caption"
                    className="font-label text-label-lg text-on-surface text-center cursor-text whitespace-nowrap truncate max-w-full block"
                  >
                    {activeCaption.text}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Transport & Split Controls */}
          <div className="w-full max-w-[760px] flex items-center justify-between px-gutter-md py-gutter-xs rounded bg-surface-container-low border border-outline-variant">
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                aria-label="Step Back"
                onClick={() => setPlayheadSec((p) => Math.max(0, p - 2))}
                className="w-8 h-8 rounded-sm hover:bg-surface-container-high text-on-surface-variant flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  skip_previous
                </span>
              </button>
              <button
                type="button"
                aria-label="Play / Pause"
                onClick={() => setIsPlaying((p) => !p)}
                className="w-9 h-9 rounded-sm bg-primary text-on-primary flex items-center justify-center cursor-pointer hover:bg-primary-container transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {isPlaying ? 'pause' : 'play_arrow'}
                </span>
              </button>
              <button
                type="button"
                aria-label="Step Forward"
                onClick={() => setPlayheadSec((p) => Math.min(TOTAL_DURATION, p + 2))}
                className="w-8 h-8 rounded-sm hover:bg-surface-container-high text-on-surface-variant flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  skip_next
                </span>
              </button>
            </div>

            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={handleSplitAtPlayhead}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-sm bg-secondary/15 text-secondary border border-secondary font-label text-label-lg hover:bg-secondary/25 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  content_cut
                </span>
                <span>Split at Playhead</span>
              </button>
              <button
                type="button"
                onClick={handleAddCaption}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-sm bg-surface-container text-on-surface border border-outline-variant font-label text-label-lg hover:border-primary transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  closed_caption
                </span>
                <span>+ Caption</span>
              </button>
            </div>
          </div>
        </main>
      </div>

      {/* Bottom Multi-Track Non-Linear Timeline */}
      <section
        aria-label="Multi-Track Timeline"
        className="h-[260px] shrink-0 bg-surface-container-low border-t border-outline-variant flex flex-col"
      >
        {/* Timecode Ruler */}
        <div className="h-8 border-b border-outline-variant grid grid-cols-[120px_1fr] items-center bg-surface-container">
          <div className="px-gutter-md font-mono text-mono-sm text-secondary tabular-nums border-r border-outline-variant h-full flex items-center">
            {formatTimecode(playheadSec)}
          </div>
          <div
            ref={rulerRef}
            onClick={handleRulerSeek}
            title="Click anywhere on ruler to scrub playhead"
            className="relative px-gutter-md h-full flex items-center justify-between font-mono text-mono-sm text-outline tabular-nums cursor-pointer select-none"
          >
            <span>00:00</span>
            <span>00:10</span>
            <span>00:20</span>
            <span>00:30</span>
            <span>00:40</span>
            <div
              style={{ left: `${playheadPct}%` }}
              className="absolute top-0 bottom-0 w-0.5 bg-secondary z-20 pointer-events-none"
            />
          </div>
        </div>

        {/* Tracks */}
        <div className="flex-1 grid grid-rows-3 divide-y divide-outline-variant relative">
          {/* Playhead Line Across Tracks */}
          <div
            style={{ left: `calc(120px + (100% - 120px) * ${playheadPct / 100})` }}
            className="absolute inset-y-0 w-0.5 bg-secondary pointer-events-none z-20"
          />

          {/* V2 Captions Track */}
          <div className="grid grid-cols-[120px_1fr] items-center">
            <div className="px-gutter-md h-full bg-surface-container-low border-r border-outline-variant flex items-center gap-gutter-xs">
              <span className="material-symbols-outlined text-[14px] text-secondary" aria-hidden="true">
                subtitles
              </span>
              <span className="font-label text-label-md text-on-surface-variant">V2 Text</span>
            </div>
            <div className="relative h-full px-gutter-md flex items-center">
              {captions.map((cap) => {
                const leftPct = (cap.start / TOTAL_DURATION) * 100;
                const widthPct = Math.max(12, (cap.duration / TOTAL_DURATION) * 100);
                return (
                  <button
                    key={cap.id}
                    type="button"
                    onClick={() => {
                      setPlayheadSec(cap.start + 0.5);
                      setEditingCaptionId(cap.id);
                    }}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    className="absolute h-9 rounded-sm bg-secondary/20 border border-secondary px-gutter-sm flex items-center overflow-hidden cursor-pointer"
                  >
                    <span className="font-label text-label-md text-secondary truncate">
                      Caption: &quot;{cap.text}&quot;
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* V1 Video Track */}
          <div className="grid grid-cols-[120px_1fr] items-center">
            <div className="px-gutter-md h-full bg-surface-container-low border-r border-outline-variant flex items-center gap-gutter-xs">
              <span className="material-symbols-outlined text-[14px] text-primary" aria-hidden="true">
                videocam
              </span>
              <span className="font-label text-label-md text-on-surface">V1 Video</span>
            </div>
            <div className="px-gutter-md flex items-center gap-gutter-xs overflow-x-auto">
              {clips.map((clip, idx) => {
                const isSel = activeClip?.id === clip.id;
                const widthPct = Math.max(14, (clip.duration / TOTAL_DURATION) * 100);
                return (
                  <React.Fragment key={clip.id}>
                    <button
                      type="button"
                      onClick={() => setPlayheadSec(clip.start + 0.2)}
                      style={{ width: `${widthPct}%` }}
                      className={`h-11 shrink-0 rounded-sm border px-gutter-sm flex items-center justify-between cursor-pointer transition-colors ${
                        isSel
                          ? 'bg-primary/20 border-primary'
                          : 'bg-surface-container-high border-outline-variant hover:border-primary/60'
                      }`}
                    >
                      <span className="font-label text-label-lg text-on-surface truncate">
                        {clip.name}
                      </span>
                      <span
                        className={`font-mono text-mono-sm tabular-nums ml-2 ${
                          isSel ? 'text-primary' : 'text-on-surface-variant'
                        }`}
                      >
                        {clip.duration.toFixed(1)}s
                      </span>
                    </button>
                    {idx < clips.length - 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setActiveTransition((t) =>
                            t === 'Cross Dissolve' ? 'Whip Pan' : 'Cross Dissolve'
                          )
                        }
                        title={`${activeTransition} (click to cycle)`}
                        className="w-6 h-6 rounded-sm bg-secondary text-on-secondary flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          compare_arrows
                        </span>
                      </button>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* A1 Audio Track */}
          <div className="grid grid-cols-[120px_1fr] items-center">
            <div className="px-gutter-md h-full bg-surface-container-low border-r border-outline-variant flex items-center justify-between gap-gutter-xs">
              <div className="flex items-center gap-gutter-xs">
                <span className="material-symbols-outlined text-[14px] text-primary" aria-hidden="true">
                  volume_up
                </span>
                <span className="font-label text-label-md text-on-surface-variant">A1 Audio</span>
              </div>
              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                title="Upload Audio Track"
                className="text-primary hover:underline font-mono text-mono-sm cursor-pointer"
              >
                +
              </button>
            </div>
            <div className="px-gutter-md flex items-center">
              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                title="Click to replace A1 Audio track"
                className="w-[78%] h-10 rounded-sm bg-surface-container border border-primary/50 hover:border-primary px-gutter-sm flex items-center gap-1 cursor-pointer"
              >
                <span className="w-1 h-3 bg-primary/60 rounded-full" />
                <span className="w-1 h-6 bg-primary rounded-full" />
                <span className="w-1 h-4 bg-primary/70 rounded-full" />
                <span className="w-1 h-7 bg-primary rounded-full" />
                <span className="w-1 h-5 bg-primary/80 rounded-full" />
                <span className="w-1 h-3 bg-primary/60 rounded-full" />
                <span className="w-1 h-6 bg-primary rounded-full" />
                <span className="w-1 h-4 bg-primary/70 rounded-full" />
                <span className="ml-gutter-md font-mono text-mono-sm text-on-surface truncate">
                  {audioTrack.name}
                </span>
                <span className="ml-auto font-mono text-mono-sm text-primary shrink-0">
                  {audioTrack.url ? 'Custom Audio' : 'Replace'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
