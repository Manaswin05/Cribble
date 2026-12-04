import React, { useEffect, useRef, useState } from 'react';
import { STITCH_IMAGES, VideoCaption, VideoClip } from '../types';
import { ResilientImage } from './ResilientImage';

interface VideoStudioProps {
  captions: VideoCaption[];
  setCaptions: React.Dispatch<React.SetStateAction<VideoCaption[]>>;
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

export const VideoStudio: React.FC<VideoStudioProps> = ({ captions, setCaptions }) => {
  const [binTab, setBinTab] = useState<'clips' | 'fx' | 'text'>('clips');
  const [activeTransition, setActiveTransition] = useState<'Cross Dissolve' | 'Whip Pan'>('Cross Dissolve');
  const [playheadSec, setPlayheadSec] = useState(8.58); // ~00:08:14
  const [isPlaying, setIsPlaying] = useState(false);
  const [editingCaptionId, setEditingCaptionId] = useState<string | null>(null);

  const [clips, setClips] = useState<VideoClip[]>([
    {
      id: 'clip-1',
      name: 'Neon_Rain_01.mp4',
      duration: 14.2,
      start: 0,
      thumbnail: STITCH_IMAGES.tokyoRainVideo,
      active: true,
    },
    {
      id: 'clip-2',
      name: 'Pavilion_Pan.mp4',
      duration: 18.0,
      start: 14.2,
      thumbnail: STITCH_IMAGES.pavilionPhoto,
      active: false,
    },
  ]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const rulerRef = useRef<HTMLDivElement | null>(null);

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

  const activeClip =
    clips.find((c) => playheadSec >= c.start && playheadSec < c.start + c.duration) ?? clips[0];

  const activeCaption = captions.find(
    (c) => playheadSec >= c.start && playheadSec <= c.start + c.duration
  );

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
      name: target.name.replace('.mp4', '_B.mp4'),
      duration: secondDur,
      start: playheadSec,
      thumbnail: target.thumbnail,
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

  const handleImportMedia = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const lastEnd = clips.reduce((acc, c) => Math.max(acc, c.start + c.duration), 0);
    setClips((prev) => [
      ...prev,
      {
        id: `clip-${Date.now()}`,
        name: file.name,
        duration: 8.0,
        start: Math.min(TOTAL_DURATION - 8, lastEnd),
        thumbnail: file.type.startsWith('image/') ? url : STITCH_IMAGES.tokyoRainVideo,
      },
    ]);
    e.target.value = '';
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
            <h2 className="font-title text-title-sm text-on-surface">Media &amp; FX</h2>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="font-label text-label-md text-primary hover:underline cursor-pointer"
            >
              + Import
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleImportMedia}
              className="hidden"
            />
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
                      fallbackIcon="movie"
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
        <main className="bg-surface-container-lowest p-gutter-lg flex flex-col items-center justify-between gap-gutter-md min-h-0">
          <div className="w-full max-w-[760px] flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">
              Program Monitor · 1920 × 1080
            </span>
            <span className="font-mono text-mono-md text-secondary tabular-nums">
              {formatTimecode(playheadSec)} / 00:42:00
            </span>
          </div>

          <div className="relative w-full max-w-[760px] aspect-[16/9] max-h-[48vh] rounded bg-surface-container border border-outline-variant overflow-hidden">
            <ResilientImage
              src={activeClip?.thumbnail || STITCH_IMAGES.tokyoRainVideo}
              alt="Video preview frame"
              className="w-full h-full object-cover transition-opacity duration-200"
              fallbackIcon="videocam"
              fallbackLabel={activeClip?.name || 'Program Monitor'}
            />

            {/* Timed Caption Overlay */}
            {activeCaption && (
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-gutter-lg py-gutter-xs rounded bg-surface-container-lowest/90 border border-outline-variant max-w-[88%]">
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
                    className="bg-transparent font-title text-title-md text-on-surface text-center focus:outline-none min-w-[260px]"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingCaptionId(activeCaption.id)}
                    title="Click to edit caption"
                    className="font-title text-title-md text-on-surface text-center cursor-text"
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
            <div className="px-gutter-md h-full bg-surface-container-low border-r border-outline-variant flex items-center gap-gutter-xs">
              <span className="material-symbols-outlined text-[14px] text-primary" aria-hidden="true">
                volume_up
              </span>
              <span className="font-label text-label-md text-on-surface-variant">A1 Audio</span>
            </div>
            <div className="px-gutter-md flex items-center">
              <div className="w-[78%] h-10 rounded-sm bg-surface-container border border-primary/50 px-gutter-sm flex items-center gap-1">
                <span className="w-1 h-3 bg-primary/60 rounded-full" />
                <span className="w-1 h-6 bg-primary rounded-full" />
                <span className="w-1 h-4 bg-primary/70 rounded-full" />
                <span className="w-1 h-7 bg-primary rounded-full" />
                <span className="w-1 h-5 bg-primary/80 rounded-full" />
                <span className="w-1 h-3 bg-primary/60 rounded-full" />
                <span className="w-1 h-6 bg-primary rounded-full" />
                <span className="w-1 h-4 bg-primary/70 rounded-full" />
                <span className="ml-gutter-md font-mono text-mono-sm text-on-surface-variant truncate">
                  Synth_Pulse_118bpm.wav
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
