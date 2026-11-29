/* ═══════════════════════════════════════════════════════════════════
   MixerPanel — Multi-Track DSP Mixer, 3-Band EQ, Effects & Live VU
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React from 'react';
import { Volume2, Headphones, Sliders, Plus, Trash2, Sparkles } from 'lucide-react';
import type { AudioEffect, AudioTrack } from '@/types';
import { cn } from '@/lib/utils';

interface MixerPanelProps {
  tracks: AudioTrack[];
  selectedTrackId: string | null;
  masterVolume: number;
  vuLevel: number;
  onSelectTrack: (id: string) => void;
  onUpdateTrack: (id: string, updates: Partial<AudioTrack>) => void;
  onToggleEffect: (trackId: string, effectId: string) => void;
  onUpdateEffectParam: (trackId: string, effectId: string, param: string, value: number) => void;
  onMasterVolumeChange: (v: number) => void;
  onAddTrack: () => void;
  onDeleteTrack: (id: string) => void;
}

export function MixerPanel({
  tracks,
  selectedTrackId,
  masterVolume,
  vuLevel,
  onSelectTrack,
  onUpdateTrack,
  onToggleEffect,
  onUpdateEffectParam,
  onMasterVolumeChange,
  onAddTrack,
  onDeleteTrack,
}: MixerPanelProps) {
  const activeTrack = tracks.find(t => t.id === selectedTrackId) || tracks[0];

  const getEffectLabel = (t: AudioEffect['type']) => ({
    gain: 'Boost Gain',
    'fade-in': 'Fade In',
    'fade-out': 'Fade Out',
    reverb: 'Studio Reverb',
    delay: 'Echo Delay',
    'eq-low': 'Bass EQ (120Hz)',
    'eq-mid': 'Mid EQ (1kHz)',
    'eq-high': 'Treble EQ (6kHz)',
    compressor: 'Dynamics Comp',
  }[t]);

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-4 overflow-y-auto">
      {/* Track Console Channels */}
      <div className="lg:col-span-2 bg-surface-900 border border-white/10 rounded-2xl p-4 text-white flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white/50 flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-brand-400" /> Track Mixer Console
          </h3>
          <button
            onClick={onAddTrack}
            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-xs font-medium flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Channel
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {tracks.map(track => {
            const selected = activeTrack?.id === track.id;
            return (
              <div
                key={track.id}
                onClick={() => onSelectTrack(track.id)}
                className={cn(
                  'p-3 rounded-xl border transition-all cursor-pointer flex flex-col gap-3',
                  selected
                    ? 'bg-brand-500/15 border-brand-400/60'
                    : 'bg-surface-950/70 border-white/10 hover:border-white/25'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold truncate">{track.name}</span>
                  {tracks.length > 1 && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onDeleteTrack(track.id); }}
                      className="p-1 rounded hover:bg-red-500/20 text-white/40 hover:text-red-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Mute & Solo */}
                <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => onUpdateTrack(track.id, { muted: !track.muted })}
                    className={cn(
                      'flex-1 py-1 rounded text-[11px] font-bold border transition-colors',
                      track.muted ? 'bg-red-500/25 border-red-400 text-red-300' : 'bg-white/5 border-white/10 text-white/60'
                    )}
                  >
                    M
                  </button>
                  <button
                    onClick={() => onUpdateTrack(track.id, { solo: !track.solo })}
                    className={cn(
                      'flex-1 py-1 rounded text-[11px] font-bold border transition-colors',
                      track.solo ? 'bg-amber-500/25 border-amber-400 text-amber-300' : 'bg-white/5 border-white/10 text-white/60'
                    )}
                  >
                    S
                  </button>
                </div>

                {/* Volume Fader */}
                <div className="space-y-1" onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-between text-[10px] text-white/50">
                    <span>Level</span>
                    <span className="tabular-nums">{Math.round(track.volume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0} max={1.5} step={0.02}
                    value={track.volume}
                    onChange={(e) => onUpdateTrack(track.id, { volume: Number(e.target.value) })}
                    className="w-full h-1.5 accent-brand-500 cursor-pointer"
                  />
                </div>

                {/* Pan Control */}
                <div className="space-y-1" onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-between text-[10px] text-white/50">
                    <span>Pan</span>
                    <span className="tabular-nums">
                      {track.pan === 0 ? 'Center' : track.pan < 0 ? `L ${Math.abs(Math.round(track.pan * 100))}` : `R ${Math.round(track.pan * 100)}`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-1} max={1} step={0.05}
                    value={track.pan}
                    onChange={(e) => onUpdateTrack(track.id, { pan: Number(e.target.value) })}
                    className="w-full h-1.5 accent-cyan-400 cursor-pointer"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Track DSP Effects & Master VU Bus */}
      <div className="bg-surface-900 border border-white/10 rounded-2xl p-4 text-white flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white/50 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> DSP Effects Rack
          </h3>
          {activeTrack && <span className="text-[11px] text-brand-300 font-medium">{activeTrack.name}</span>}
        </div>

        {activeTrack && (
          <div className="space-y-2.5 flex-1 overflow-y-auto pr-1">
            {activeTrack.effects.map(eff => {
              const firstKey = Object.keys(eff.params)[0] || 'amount';
              const val = eff.params[firstKey] ?? 0;
              const isEq = eff.type.startsWith('eq-');
              return (
                <div key={eff.id} className="p-2.5 rounded-xl bg-surface-950 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">{getEffectLabel(eff.type)}</span>
                    <button
                      onClick={() => onToggleEffect(activeTrack.id, eff.id)}
                      className={cn(
                        'px-2 py-0.5 rounded text-[10px] font-semibold transition-colors',
                        eff.enabled ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-white/5 text-white/40'
                      )}
                    >
                      {eff.enabled ? 'ON' : 'BYPASS'}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={isEq ? -12 : 0}
                      max={isEq ? 12 : 100}
                      step={1}
                      value={val}
                      onChange={(e) => onUpdateEffectParam(activeTrack.id, eff.id, firstKey, Number(e.target.value))}
                      className="flex-1 h-1 accent-cyan-400 cursor-pointer"
                    />
                    <span className="text-[10px] font-mono w-9 text-right text-white/60">
                      {val}{isEq ? 'dB' : '%'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Master Output & Live VU Meter */}
        <div className="pt-3 border-t border-white/10 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold"><Volume2 className="w-3.5 h-3.5 text-brand-400" /> Master Bus</span>
            <span className="font-mono text-white/70">{Math.round(masterVolume * 100)}%</span>
          </div>
          <input
            type="range" min={0} max={1.5} step={0.02} value={masterVolume}
            onChange={(e) => onMasterVolumeChange(Number(e.target.value))}
            className="w-full h-1.5 accent-brand-500 cursor-pointer"
          />
          <div className="flex items-center gap-1.5 pt-1">
            <Headphones className="w-3.5 h-3.5 text-white/40 shrink-0" />
            <div className="flex-1 h-2.5 bg-surface-950 rounded-full overflow-hidden flex gap-0.5 p-0.5 border border-white/10">
              {Array.from({ length: 16 }, (_, idx) => {
                const active = (idx / 16) <= vuLevel;
                const color = idx > 13 ? 'bg-red-500' : idx > 10 ? 'bg-amber-400' : 'bg-emerald-400';
                return <div key={idx} className={cn('flex-1 rounded-xs transition-colors', active ? color : 'bg-white/5')} />;
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
