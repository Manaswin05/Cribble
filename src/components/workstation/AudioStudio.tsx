'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AudioDspState } from './types';

interface AudioStudioProps {
  dsp: AudioDspState;
  setDsp: React.Dispatch<React.SetStateAction<AudioDspState>>;
  aiProvider?: 'gemini' | 'openai' | 'anthropic' | 'ollama';
  apiKey?: string;
  onSaveApiKey?: (key: string) => void;
}

const TOTAL_SECONDS = 64;

const WAVEFORM_BARS = [
  24, 40, 56, 32, 64, 44, 28, 48, 72, 36, 52, 32, 64, 40, 56, 24, 48,
  84, 64, 96, 76, 60, 88, 72, 100, 68, 84, 56, 92, 76, 88, 64, 96, 72,
  80, 56, 92, 68, 84, 64, 96, 76, 60, 88, 72, 100, 68, 84, 56, 92, 76,
  88, 64, 96, 72, 80, 56, 92, 68,
  36, 52, 32, 64, 40, 56, 24, 48, 36, 52, 32, 64, 40, 56, 24,
];

function formatClock(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(2).padStart(5, '0')}`;
}

function formatShort(sec: number): string {
  const mins = Math.floor(sec / 60);
  const whole = Math.floor(sec % 60);
  return `${String(mins).padStart(2, '0')}:${String(whole).padStart(2, '0')}`;
}

export const AudioStudio: React.FC<AudioStudioProps> = ({
  dsp,
  setDsp,
  aiProvider = 'gemini',
  apiKey = '',
  onSaveApiKey,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playheadSec, setPlayheadSec] = useState(24.18);
  const [vuLeft, setVuLeft] = useState(10); // out of 12
  const [vuRight, setVuRight] = useState(9);
  const [peakDb, setPeakDb] = useState(-3.1);

  // AI Audio Agent state
  const [aiPrompt, setAiPrompt] = useState('Dark cyber synthwave bassline at 124 BPM');
  const [aiStatus, setAiStatus] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [waveformBars, setWaveformBars] = useState<number[]>(WAVEFORM_BARS);
  const [synthConfig, setSynthConfig] = useState<{
    bpm: number;
    waveform: 'sine' | 'triangle' | 'sawtooth' | 'square';
    notes: number[];
    title: string;
  }>({
    bpm: 118,
    waveform: 'sine',
    notes: [110, 110, 164.81, 146.83, 110, 130.81, 196.0, 164.81],
    title: 'Synth_Pulse_118bpm.wav',
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lowNodeRef = useRef<BiquadFilterNode | null>(null);
  const midNodeRef = useRef<BiquadFilterNode | null>(null);
  const highNodeRef = useRef<BiquadFilterNode | null>(null);
  const delayNodeRef = useRef<DelayNode | null>(null);
  const feedbackNodeRef = useRef<GainNode | null>(null);
  const wetGainRef = useRef<GainNode | null>(null);
  const dryGainRef = useRef<GainNode | null>(null);
  const panNodeRef = useRef<StereoPannerNode | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const uploadedBufferRef = useRef<AudioBuffer | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync live DSP parameter changes into Web Audio nodes
  const handleUploadAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      const arrayBuffer = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arrayBuffer);
      uploadedBufferRef.current = decoded;

      // Extract 75 real waveform peak bars
      const ch = decoded.getChannelData(0);
      const bars = 75;
      const blockSize = Math.max(1, Math.floor(ch.length / bars));
      const peaks: number[] = [];
      for (let i = 0; i < bars; i++) {
        let max = 0;
        for (let j = 0; j < blockSize; j++) {
          const val = Math.abs(ch[i * blockSize + j] || 0);
          if (val > max) max = val;
        }
        peaks.push(Math.min(100, Math.max(12, Math.round(max * 100))));
      }
      setWaveformBars(peaks);
      setSynthConfig((prev) => ({ ...prev, title: file.name }));
      setAiStatus(`Loaded real audio: ${file.name} (${decoded.duration.toFixed(1)}s)`);
    } catch {
      setAiStatus('Could not decode audio file. Try MP3 or WAV.');
    }
    e.target.value = '';
  };

  useEffect(() => {
    if (lowNodeRef.current) lowNodeRef.current.gain.value = dsp.lowDb;
    if (midNodeRef.current) midNodeRef.current.gain.value = dsp.midDb;
    if (highNodeRef.current) highNodeRef.current.gain.value = dsp.highDb;
    if (delayNodeRef.current) delayNodeRef.current.delayTime.value = dsp.delayMs / 1000;
    if (feedbackNodeRef.current) feedbackNodeRef.current.gain.value = Math.min(0.85, dsp.feedbackPct / 100);
    if (wetGainRef.current && dryGainRef.current) {
      const wet = dsp.wetDryPct / 100;
      wetGainRef.current.gain.value = wet;
      dryGainRef.current.gain.value = 1 - wet * 0.4;
    }
    if (panNodeRef.current) panNodeRef.current.pan.value = dsp.pan / 100;
    if (masterGainRef.current) {
      masterGainRef.current.gain.value = Math.pow(10, dsp.masterGainDb / 20);
    }
  }, [dsp]);

  // Build in-memory synth loop buffer from current AI/manual synthConfig
  const createSynthPulseBuffer = (ctx: AudioContext): AudioBuffer => {
    const sampleRate = ctx.sampleRate;
    const stepDur = 60 / synthConfig.bpm / 2; // 8th notes
    const notes = synthConfig.notes.length > 0 ? synthConfig.notes : [110, 164.81, 146.83, 130.81];
    const duration = stepDur * notes.length;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(2, length, sampleRate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const stepIdx = Math.floor(t / stepDur) % notes.length;
      const localT = t % stepDur;
      const freq = notes[stepIdx];
      const env = Math.exp(-localT * 6.5);

      let osc = Math.sin(2 * Math.PI * freq * t);
      if (synthConfig.waveform === 'sawtooth') {
        osc = 2 * ((t * freq) % 1) - 1;
      } else if (synthConfig.waveform === 'square') {
        osc = Math.sin(2 * Math.PI * freq * t) >= 0 ? 0.6 : -0.6;
      } else if (synthConfig.waveform === 'triangle') {
        osc = 2 * Math.abs(2 * ((t * freq) % 1) - 1) - 1;
      }

      const sub = osc * 0.34;
      const harm = Math.sin(2 * Math.PI * freq * 2 * t) * 0.14;
      const sample = (sub + harm) * env;
      left[i] = sample;
      right[i] = sample * 0.94 + Math.sin(2 * Math.PI * freq * 1.004 * t) * env * 0.1;
    }
    return buffer;
  };

  const handleGenerateAiAudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiStatus('AI Agent composing synth & DSP...');
    try {
      const res = await fetch('/api/ai-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: aiPrompt,
          provider: aiProvider,
          apiKey,
        }),
      });
      const data = await res.json();
      if (res.ok && data.scaleNotes) {
        uploadedBufferRef.current = null;
        setSynthConfig({
          bpm: Number(data.bpm) || 120,
          waveform: data.waveform || 'triangle',
          notes: data.scaleNotes,
          title: data.title || 'AI_Generated_Track.wav',
        });
        setDsp((prev) => ({
          ...prev,
          lowDb: Number(data.lowDb ?? prev.lowDb),
          midDb: Number(data.midDb ?? prev.midDb),
          highDb: Number(data.highDb ?? prev.highDb),
          delayMs: Number(data.delayMs ?? prev.delayMs),
          wetDryPct: Number(data.wetDryPct ?? prev.wetDryPct),
        }));
        // Update waveform bars to reflect new AI rhythm
        setWaveformBars(
          WAVEFORM_BARS.map((_, i) => {
            const note = data.scaleNotes[i % data.scaleNotes.length] || 200;
            return Math.min(100, Math.max(20, Math.round((note / 420) * 85 + ((i * 17) % 24))));
          })
        );
        setAiStatus(`${data.summary} (${data.source === 'local-agent' ? 'Local Synth Agent' : data.source})`);
      } else {
        setAiStatus('Could not parse AI audio response.');
      }
    } catch {
      setAiStatus('Failed to reach AI Audio Agent.');
    } finally {
      setAiLoading(false);
    }
  };

  const stopAudio = () => {
    try {
      sourceRef.current?.stop();
    } catch {
      // ignore if already stopped
    }
    sourceRef.current = null;
    setIsPlaying(false);
    setVuLeft(10);
    setVuRight(9);
    setPeakDb(-3.1);
  };

  const startAudio = async () => {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!audioCtxRef.current) {
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const low = ctx.createBiquadFilter();
      low.type = 'lowshelf';
      low.frequency.value = 80;
      lowNodeRef.current = low;

      const mid = ctx.createBiquadFilter();
      mid.type = 'peaking';
      mid.frequency.value = 1200;
      mid.Q.value = 1.0;
      midNodeRef.current = mid;

      const high = ctx.createBiquadFilter();
      high.type = 'highshelf';
      high.frequency.value = 8000;
      highNodeRef.current = high;

      const delay = ctx.createDelay(1.5);
      delay.delayTime.value = dsp.delayMs / 1000;
      delayNodeRef.current = delay;

      const feedback = ctx.createGain();
      feedback.gain.value = Math.min(0.85, dsp.feedbackPct / 100);
      feedbackNodeRef.current = feedback;

      const wet = ctx.createGain();
      wet.gain.value = dsp.wetDryPct / 100;
      wetGainRef.current = wet;

      const dry = ctx.createGain();
      dry.gain.value = 1 - (dsp.wetDryPct / 100) * 0.4;
      dryGainRef.current = dry;

      const pan = ctx.createStereoPanner();
      pan.pan.value = dsp.pan / 100;
      panNodeRef.current = pan;

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -0.3;
      limiter.ratio.value = 12;

      const master = ctx.createGain();
      master.gain.value = Math.pow(10, dsp.masterGainDb / 20);
      masterGainRef.current = master;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      // Graph wiring
      low.connect(mid);
      mid.connect(high);
      high.connect(dry);
      high.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wet);
      dry.connect(pan);
      wet.connect(pan);
      pan.connect(limiter);
      limiter.connect(master);
      master.connect(analyser);
      analyser.connect(ctx.destination);
    }

    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    if (sourceRef.current) {
      try {
        sourceRef.current.stop();
      } catch {
        // ignore
      }
    }

    const buffer = uploadedBufferRef.current || createSynthPulseBuffer(ctx);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(lowNodeRef.current!);
    src.start(0);
    sourceRef.current = src;
    setIsPlaying(true);
  };

  const handleUploadAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      const arrayBuffer = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arrayBuffer);
      uploadedBufferRef.current = decoded;

      // Extract 75 real waveform peak bars
      const ch = decoded.getChannelData(0);
      const bars = 75;
      const blockSize = Math.max(1, Math.floor(ch.length / bars));
      const peaks: number[] = [];
      for (let i = 0; i < bars; i++) {
        let max = 0;
        for (let j = 0; j < blockSize; j++) {
          const val = Math.abs(ch[i * blockSize + j] || 0);
          if (val > max) max = val;
        }
        peaks.push(Math.min(100, Math.max(12, Math.round(max * 100))));
      }
      setWaveformBars(peaks);
      setSynthConfig((prev) => ({ ...prev, title: file.name }));
      setAiStatus(`Loaded real audio: ${file.name} (${decoded.duration.toFixed(1)}s)`);
    } catch {
      setAiStatus('Could not decode audio file. Try MP3 or WAV.');
    }
    e.target.value = '';
  };

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let last = performance.now();
    const dataArray = new Uint8Array(analyserRef.current?.frequencyBinCount || 128);

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;

      setPlayheadSec((prev) => {
        const next = prev + dt;
        if (next >= dsp.trimEnd) {
          return dsp.loop ? dsp.trimStart : dsp.trimStart;
        }
        return next;
      });

      if (analyserRef.current) {
        analyserRef.current.getByteTimeDomainData(dataArray);
        let maxAmp = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const val = Math.abs(dataArray[i] - 128) / 128;
          if (val > maxAmp) maxAmp = val;
        }
        const level = Math.min(12, Math.max(1, Math.round(maxAmp * 20)));
        setVuLeft(level);
        setVuRight(Math.max(1, Math.min(12, level - (Math.random() > 0.5 ? 1 : 0))));
        const db = maxAmp > 0.001 ? Math.max(-48, Math.min(-0.3, 20 * Math.log10(maxAmp))) : -48;
        setPeakDb(Number(db.toFixed(1)));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, dsp.trimStart, dsp.trimEnd, dsp.loop]);

  const handleUploadAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      const arrayBuffer = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arrayBuffer);
      uploadedBufferRef.current = decoded;

      // Extract 75 real waveform peak bars
      const ch = decoded.getChannelData(0);
      const bars = 75;
      const blockSize = Math.max(1, Math.floor(ch.length / bars));
      const peaks: number[] = [];
      for (let i = 0; i < bars; i++) {
        let max = 0;
        for (let j = 0; j < blockSize; j++) {
          const val = Math.abs(ch[i * blockSize + j] || 0);
          if (val > max) max = val;
        }
        peaks.push(Math.min(100, Math.max(12, Math.round(max * 100))));
      }
      setWaveformBars(peaks);
      setSynthConfig((prev) => ({ ...prev, title: file.name }));
      setAiStatus(`Loaded real audio: ${file.name} (${decoded.duration.toFixed(1)}s)`);
    } catch {
      setAiStatus('Could not decode audio file. Try MP3 or WAV.');
    }
    e.target.value = '';
  };

  useEffect(() => {
    return () => {
      try {
        sourceRef.current?.stop();
        audioCtxRef.current?.close();
      } catch {
        // ignore cleanup error
      }
    };
  }, []);

  const trimLeftPct = (dsp.trimStart / TOTAL_SECONDS) * 100;
  const trimWidthPct = ((dsp.trimEnd - dsp.trimStart) / TOTAL_SECONDS) * 100;
  const playheadPct = (playheadSec / TOTAL_SECONDS) * 100;

  const handleWaveformClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    setPlayheadSec(Number((ratio * TOTAL_SECONDS).toFixed(2)));
  };

  return (
    <main className="flex-1 p-gutter-lg bg-surface-container-lowest flex flex-col gap-gutter-lg overflow-y-auto">
      {/* WaveSurfer.js + Canvas Waveform Stage */}
      <section
        aria-label="Waveform and Trim Region"
        className="rounded bg-surface-container-low border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <h1 className="font-headline text-headline-md text-on-surface">WaveSurfer DSP Stage</h1>
            <span className="px-gutter-sm py-0.5 rounded-sm bg-primary/15 text-primary font-mono text-mono-sm tabular-nums">
              118 BPM
            </span>
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-sm bg-primary/15 text-primary border border-primary/40 font-label text-label-md hover:bg-primary/25 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                upload_file
              </span>
              <span>Upload Audio (MP3/WAV)</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              onChange={handleUploadAudio}
              className="hidden"
            />
            <span className="font-mono text-mono-sm text-on-surface-variant truncate max-w-[160px]">
              {synthConfig.title}
            </span>
          </div>
          <div className="flex items-center gap-gutter-md">
            <span className="font-mono text-mono-sm text-on-surface-variant">Trim Region:</span>
            <span className="font-mono text-mono-md text-secondary tabular-nums">
              {formatClock(dsp.trimStart)} — {formatClock(dsp.trimEnd)}
            </span>
          </div>
        </div>

        {/* AI Audio Agent Prompt Bar */}
        <form
          onSubmit={handleGenerateAiAudio}
          className="rounded bg-surface-container-lowest border border-outline-variant p-gutter-sm flex flex-wrap items-center gap-gutter-sm"
        >
          <span className="material-symbols-outlined text-[18px] text-secondary ml-1" aria-hidden="true">
            auto_awesome
          </span>
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Describe the audio you want AI to build (e.g. 'Lo-fi chill chords 86 BPM')..."
            className="flex-1 min-w-[220px] bg-transparent font-body text-body-md text-on-surface focus:outline-none"
          />
          {onSaveApiKey && (
            <input
              type="password"
              value={apiKey}
              onChange={(e) => onSaveApiKey(e.target.value)}
              placeholder={`${aiProvider.toUpperCase()} API Key (optional)`}
              className="w-48 px-gutter-sm py-1 rounded-sm bg-surface-container border border-outline-variant font-mono text-mono-sm text-on-surface focus:border-primary focus:outline-none"
            />
          )}
          <button
            type="submit"
            disabled={aiLoading}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-sm bg-secondary text-on-secondary font-label text-label-lg cursor-pointer hover:opacity-90 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {aiLoading ? 'hourglass_top' : 'graphic_eq'}
            </span>
            <span>{aiLoading ? 'Composing…' : `Build Audio (${synthConfig.bpm} BPM)`}</span>
          </button>
          {aiStatus && (
            <span className="w-full font-mono text-mono-sm text-primary px-1">{aiStatus}</span>
          )}
        </form>

        {/* Canvas Waveform Visual with Active Trim Region */}
        <div
          ref={stageRef}
          onClick={handleWaveformClick}
          title="Click waveform to move playhead"
          className="relative h-52 rounded bg-surface-container-lowest border border-outline-variant overflow-hidden flex items-center px-gutter-md cursor-pointer select-none"
        >
          {/* Selected Trim Region Box */}
          <div
            style={{ left: `${trimLeftPct}%`, width: `${trimWidthPct}%` }}
            className="absolute inset-y-0 bg-primary/10 border-x-2 border-primary pointer-events-none z-10"
          >
            <span className="absolute top-2 left-2 px-gutter-xs py-0.5 rounded-sm bg-primary text-on-primary font-mono text-mono-sm tabular-nums">
              IN {formatShort(dsp.trimStart)}
            </span>
            <span className="absolute top-2 right-2 px-gutter-xs py-0.5 rounded-sm bg-primary text-on-primary font-mono text-mono-sm tabular-nums">
              OUT {formatShort(dsp.trimEnd)}
            </span>
          </div>

          {/* Playhead */}
          <div
            style={{ left: `${playheadPct}%` }}
            className="absolute inset-y-0 w-0.5 bg-secondary z-20 pointer-events-none"
          />

          {/* High-density SVG Waveform */}
          <svg
            viewBox="0 0 1000 120"
            className="w-full h-36"
            preserveAspectRatio="none"
            aria-label="Audio waveform"
          >
            <g fill="#84AAFF">
              {waveformBars.map((h, i) => {
                const x = 10 + i * 12 + (i >= 17 ? 12 : 0) + (i >= 30 ? 12 : 0) + (i >= 59 ? 12 : 0);
                const y = (120 - h) / 2;
                const pct = (x / 1000) * 100;
                const insideTrim = pct >= trimLeftPct && pct <= trimLeftPct + trimWidthPct;
                return (
                  <rect
                    key={i}
                    x={x}
                    y={y}
                    width="4"
                    height={h}
                    opacity={insideTrim ? 1 : 0.4}
                  />
                );
              })}
            </g>
          </svg>
        </div>

        {/* Transport Deck */}
        <div className="flex items-center justify-between gap-gutter-md flex-wrap">
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
              onClick={() => (isPlaying ? stopAudio() : startAudio())}
              className="w-9 h-9 rounded-sm bg-primary text-on-primary flex items-center justify-center cursor-pointer hover:bg-primary-container transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {isPlaying ? 'pause' : 'play_arrow'}
              </span>
            </button>
            <button
              type="button"
              aria-label="Toggle Loop"
              onClick={() => setDsp((p) => ({ ...p, loop: !p.loop }))}
              className={`w-9 h-9 rounded-sm border flex items-center justify-center cursor-pointer transition-colors ${
                dsp.loop
                  ? 'bg-primary/15 border-primary text-primary'
                  : 'bg-surface-container border-outline-variant text-on-surface hover:border-primary'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                repeat
              </span>
            </button>
            <span className="ml-gutter-sm font-mono text-mono-md text-secondary tabular-nums">
              {formatClock(playheadSec)}
            </span>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => {
                setPlayheadSec(dsp.trimStart);
                if (!isPlaying) startAudio();
              }}
              className="px-gutter-md py-gutter-xs rounded-sm bg-surface-container border border-outline-variant font-label text-label-lg text-on-surface hover:border-primary cursor-pointer"
            >
              Trim to Selection
            </button>
          </div>
        </div>
      </section>

      {/* Web Audio API DSP Mixer Rack */}
      <section aria-label="Web Audio DSP Mixer" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch">
        {/* 3-Band EQ */}
        <article className="rounded bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between">
            <h2 className="font-title text-title-sm text-on-surface">3-Band EQ</h2>
            <span className="px-gutter-xs py-0.5 rounded-sm bg-primary/15 font-mono text-mono-sm text-primary">
              ACTIVE
            </span>
          </header>
          <div className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <div className="flex justify-between">
                <span className="font-label text-label-md text-on-surface-variant">Low (80 Hz)</span>
                <span className="font-mono text-mono-sm text-primary tabular-nums">
                  {dsp.lowDb >= 0 ? `+${dsp.lowDb.toFixed(1)}` : dsp.lowDb.toFixed(1)} dB
                </span>
              </div>
              <input
                type="range"
                min={-12}
                max={12}
                step={0.2}
                value={dsp.lowDb}
                onChange={(e) => setDsp((p) => ({ ...p, lowDb: Number(e.target.value) }))}
                className="w-full h-1.5 rounded-full bg-surface-container-highest accent-primary cursor-pointer"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <div className="flex justify-between">
                <span className="font-label text-label-md text-on-surface-variant">Mid (1.2 kHz)</span>
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {dsp.midDb >= 0 ? `+${dsp.midDb.toFixed(1)}` : dsp.midDb.toFixed(1)} dB
                </span>
              </div>
              <input
                type="range"
                min={-12}
                max={12}
                step={0.2}
                value={dsp.midDb}
                onChange={(e) => setDsp((p) => ({ ...p, midDb: Number(e.target.value) }))}
                className="w-full h-1.5 rounded-full bg-surface-container-highest accent-primary cursor-pointer"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <div className="flex justify-between">
                <span className="font-label text-label-md text-on-surface-variant">High (8 kHz)</span>
                <span className="font-mono text-mono-sm text-primary tabular-nums">
                  {dsp.highDb >= 0 ? `+${dsp.highDb.toFixed(1)}` : dsp.highDb.toFixed(1)} dB
                </span>
              </div>
              <input
                type="range"
                min={-12}
                max={12}
                step={0.2}
                value={dsp.highDb}
                onChange={(e) => setDsp((p) => ({ ...p, highDb: Number(e.target.value) }))}
                className="w-full h-1.5 rounded-full bg-surface-container-highest accent-primary cursor-pointer"
              />
            </label>
          </div>
        </article>

        {/* Stereo Delay */}
        <article className="rounded bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between">
            <h2 className="font-title text-title-sm text-on-surface">Stereo Delay</h2>
            <span className="px-gutter-xs py-0.5 rounded-sm bg-secondary/15 font-mono text-mono-sm text-secondary">
              1/8 DOT
            </span>
          </header>
          <div className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <div className="flex justify-between">
                <span className="font-label text-label-md text-on-surface-variant">Delay Time</span>
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {dsp.delayMs} ms
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1000}
                value={dsp.delayMs}
                onChange={(e) => setDsp((p) => ({ ...p, delayMs: Number(e.target.value) }))}
                className="w-full h-1.5 rounded-full bg-surface-container-highest accent-secondary cursor-pointer"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <div className="flex justify-between">
                <span className="font-label text-label-md text-on-surface-variant">Feedback</span>
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {dsp.feedbackPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={95}
                value={dsp.feedbackPct}
                onChange={(e) => setDsp((p) => ({ ...p, feedbackPct: Number(e.target.value) }))}
                className="w-full h-1.5 rounded-full bg-surface-container-highest accent-secondary cursor-pointer"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <div className="flex justify-between">
                <span className="font-label text-label-md text-on-surface-variant">Wet / Dry Mix</span>
                <span className="font-mono text-mono-sm text-secondary tabular-nums">
                  {dsp.wetDryPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={dsp.wetDryPct}
                onChange={(e) => setDsp((p) => ({ ...p, wetDryPct: Number(e.target.value) }))}
                className="w-full h-1.5 rounded-full bg-surface-container-highest accent-secondary cursor-pointer"
              />
            </label>
          </div>
        </article>

        {/* Pan & Master Gain */}
        <article className="rounded bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between">
            <h2 className="font-title text-title-sm text-on-surface">Pan &amp; Gain</h2>
            <span className="font-mono text-mono-sm text-on-surface-variant">DSP Bus</span>
          </header>
          <div className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <div className="flex justify-between">
                <span className="font-label text-label-md text-on-surface-variant">Stereo Pan</span>
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {dsp.pan === 0
                    ? 'C (0%)'
                    : dsp.pan < 0
                    ? `L (${Math.abs(dsp.pan)}%)`
                    : `R (${dsp.pan}%)`}
                </span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={dsp.pan}
                onChange={(e) => setDsp((p) => ({ ...p, pan: Number(e.target.value) }))}
                className="w-full h-1.5 rounded-full bg-surface-container-highest accent-primary cursor-pointer"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <div className="flex justify-between">
                <span className="font-label text-label-md text-on-surface-variant">Master Gain</span>
                <span className="font-mono text-mono-sm text-primary tabular-nums">
                  {dsp.masterGainDb >= 0
                    ? `+${dsp.masterGainDb.toFixed(1)}`
                    : dsp.masterGainDb.toFixed(1)}{' '}
                  dB
                </span>
              </div>
              <input
                type="range"
                min={-24}
                max={6}
                step={0.2}
                value={dsp.masterGainDb}
                onChange={(e) => setDsp((p) => ({ ...p, masterGainDb: Number(e.target.value) }))}
                className="w-full h-1.5 rounded-full bg-surface-container-highest accent-primary cursor-pointer"
              />
            </label>
          </div>
          <div className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">Limiter</span>
            <span className="font-mono text-mono-sm text-primary">-0.3 dBFS</span>
          </div>
        </article>

        {/* Live Stereo VU Meter */}
        <article className="rounded bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between">
            <h2 className="font-title text-title-sm text-on-surface">Live VU Meter</h2>
            <span className="font-mono text-mono-sm text-secondary tabular-nums">
              Peak {peakDb} dB
            </span>
          </header>
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="font-mono text-mono-sm text-on-surface-variant w-4">L</span>
              <div className="flex-1 grid grid-cols-12 gap-1">
                {Array.from({ length: 12 }).map((_, idx) => {
                  const lit = idx < vuLeft;
                  const isHot = idx >= 7;
                  return (
                    <span
                      key={idx}
                      className={`h-4 rounded-sm transition-colors duration-75 ${
                        !lit
                          ? 'bg-surface-container-highest'
                          : isHot
                          ? 'bg-secondary'
                          : 'bg-primary'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <span className="font-mono text-mono-sm text-on-surface-variant w-4">R</span>
              <div className="flex-1 grid grid-cols-12 gap-1">
                {Array.from({ length: 12 }).map((_, idx) => {
                  const lit = idx < vuRight;
                  const isHot = idx >= 7;
                  return (
                    <span
                      key={idx}
                      className={`h-4 rounded-sm transition-colors duration-75 ${
                        !lit
                          ? 'bg-surface-container-highest'
                          : isHot
                          ? 'bg-secondary'
                          : 'bg-primary'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between font-mono text-mono-sm text-outline tabular-nums">
            <span>-48</span>
            <span>-24</span>
            <span>-12</span>
            <span>-6</span>
            <span className="text-secondary">0dB</span>
          </div>
        </article>
      </section>
    </main>
  );
};
