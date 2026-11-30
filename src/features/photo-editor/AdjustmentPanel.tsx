/* ═══════════════════════════════════════════════════════════════════
   AdjustmentPanel — Manual Color & Tone Sliders with Icons
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React from 'react';
import {
  Sun, Contrast, Droplets, Palette, Sparkles, CircleDot,
  Flame, Focus, RotateCcw, Square
} from 'lucide-react';
import { Slider, Button } from '@/components/ui';
import { DEFAULT_FILTERS } from '@/lib/constants';
import type { PhotoFilters } from '@/types';

interface AdjustmentPanelProps {
  filters: PhotoFilters;
  borderRadius: number;
  onChange: (key: keyof PhotoFilters, value: number) => void;
  onCommit: () => void;
  onRadiusChange: (r: number) => void;
  onResetAll: () => void;
}

const SLIDERS: {
  key: keyof PhotoFilters;
  label: string;
  min: number;
  max: number;
  step?: number;
  suffix: string;
  icon: React.ReactNode;
}[] = [
  { key: 'brightness', label: 'Brightness', min: 20, max: 200, suffix: '%', icon: <Sun className="w-3.5 h-3.5" /> },
  { key: 'contrast', label: 'Contrast', min: 20, max: 200, suffix: '%', icon: <Contrast className="w-3.5 h-3.5" /> },
  { key: 'saturation', label: 'Saturation', min: 0, max: 220, suffix: '%', icon: <Droplets className="w-3.5 h-3.5" /> },
  { key: 'temperature', label: 'Temperature', min: -80, max: 80, suffix: '', icon: <Flame className="w-3.5 h-3.5" /> },
  { key: 'hue', label: 'Hue Shift', min: -180, max: 180, suffix: '°', icon: <Palette className="w-3.5 h-3.5" /> },
  { key: 'blur', label: 'Blur', min: 0, max: 20, step: 0.5, suffix: 'px', icon: <Focus className="w-3.5 h-3.5" /> },
  { key: 'vignette', label: 'Vignette', min: 0, max: 100, suffix: '%', icon: <CircleDot className="w-3.5 h-3.5" /> },
  { key: 'grayscale', label: 'Grayscale', min: 0, max: 100, suffix: '%', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { key: 'sepia', label: 'Sepia', min: 0, max: 100, suffix: '%', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { key: 'invert', label: 'Invert', min: 0, max: 100, suffix: '%', icon: <Contrast className="w-3.5 h-3.5" /> },
];

export function AdjustmentPanel({
  filters, borderRadius, onChange, onCommit, onRadiusChange, onResetAll,
}: AdjustmentPanelProps) {
  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-surface-800/60">Adjustments</h3>
        <Button size="xs" variant="ghost" onClick={onResetAll}>
          <RotateCcw className="w-3 h-3" /> Reset All
        </Button>
      </div>

      <div className="space-y-3.5">
        {SLIDERS.map(item => (
          <div key={item.key} className="group">
            <div className="flex items-center justify-end -mb-1">
              {filters[item.key] !== DEFAULT_FILTERS[item.key] && (
                <button
                  onClick={() => { onChange(item.key, DEFAULT_FILTERS[item.key]); onCommit(); }}
                  className="text-[10px] text-brand-600 hover:underline"
                >
                  reset
                </button>
              )}
            </div>
            <Slider
              label={item.label}
              icon={item.icon}
              value={filters[item.key]}
              min={item.min}
              max={item.max}
              step={item.step || 1}
              suffix={item.suffix}
              onChange={(v) => onChange(item.key, v)}
              onCommit={onCommit}
            />
          </div>
        ))}

        <div className="pt-2 border-t border-surface-100">
          <Slider
            label="Corner Radius"
            icon={<Square className="w-3.5 h-3.5" />}
            value={borderRadius}
            min={0}
            max={240}
            step={2}
            suffix="px"
            onChange={onRadiusChange}
            onCommit={onCommit}
          />
        </div>
      </div>
    </div>
  );
}
