'use client';

import React, { useState } from 'react';
import { DIMENSION_PRESETS, DimensionCategory, DimensionPreset } from './dimensions';

interface DimensionSelectorProps {
  currentLabel: string;
  width: number;
  height: number;
  allowedCategories?: DimensionCategory[];
  onSelect: (preset: DimensionPreset) => void;
}

export const DimensionSelector: React.FC<DimensionSelectorProps> = ({
  currentLabel,
  width,
  height,
  allowedCategories,
  onSelect,
}) => {
  const presets = allowedCategories
    ? DIMENSION_PRESETS.filter((p) => allowedCategories.includes(p.category))
    : DIMENSION_PRESETS;
  const [open, setOpen] = useState(false);
  const [customW, setCustomW] = useState(width);
  const [customH, setCustomH] = useState(height);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded bg-surface-container-low border border-outline-variant hover:border-primary cursor-pointer transition-colors"
      >
        <span className="material-symbols-outlined text-[15px] text-primary" aria-hidden="true">
          aspect_ratio
        </span>
        <span className="font-mono text-mono-sm text-on-surface">{currentLabel}</span>
        <span className="text-outline-variant">|</span>
        <span className="font-mono text-mono-sm text-primary tabular-nums">
          {width} × {height}
        </span>
        <span className="material-symbols-outlined text-[14px] text-outline" aria-hidden="true">
          expand_more
        </span>
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1.5 z-40 w-[380px] max-h-[420px] overflow-y-auto rounded-lg bg-surface-container border border-outline-variant shadow-2xl p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-xs">
            <span className="font-title text-title-sm text-on-surface">
              Resize Canvas / Format
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>

          <div className="flex items-center gap-gutter-xs bg-surface-container-lowest border border-outline-variant rounded p-gutter-xs">
            <span className="font-label text-label-sm text-outline px-1">Custom</span>
            <input
              type="number"
              min={100}
              max={10000}
              value={customW}
              onChange={(e) => setCustomW(Math.max(100, Number(e.target.value) || 100))}
              className="w-16 bg-surface-container border border-outline-variant rounded-sm px-1.5 py-0.5 font-mono text-mono-sm text-on-surface text-right"
            />
            <span className="font-mono text-mono-sm text-outline">×</span>
            <input
              type="number"
              min={100}
              max={10000}
              value={customH}
              onChange={(e) => setCustomH(Math.max(100, Number(e.target.value) || 100))}
              className="w-16 bg-surface-container border border-outline-variant rounded-sm px-1.5 py-0.5 font-mono text-mono-sm text-on-surface text-right"
            />
            <button
              type="button"
              onClick={() => {
                onSelect({
                  id: 'custom',
                  label: 'Custom Size',
                  category: 'screen',
                  width: customW,
                  height: customH,
                  subtitle: `${customW} × ${customH} px`,
                  icon: 'aspect_ratio',
                });
                setOpen(false);
              }}
              className="ml-auto px-gutter-sm py-0.5 rounded-sm bg-primary text-on-primary font-label text-label-md cursor-pointer"
            >
              Set
            </button>
          </div>

          <div className="grid grid-cols-1 gap-1">
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  onSelect(preset);
                  setOpen(false);
                }}
                className="flex items-center justify-between px-gutter-sm py-gutter-xs rounded-sm hover:bg-surface-container-high text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                    {preset.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="font-label text-label-md text-on-surface truncate">
                      {preset.label}
                    </div>
                    <div className="font-mono text-mono-sm text-outline truncate">
                      {preset.subtitle}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-mono-sm text-secondary uppercase shrink-0 ml-2">
                  {preset.category}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
