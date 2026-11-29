/* ═══════════════════════════════════════════════════════════════════
   FilterPanel — Live CSS-Previewed Preset Filters
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui';
import { DEFAULT_FILTERS, FILTER_PRESETS } from '@/lib/constants';
import type { PhotoFilters } from '@/types';
import { buildCssFilter } from './photo-pipeline';
import { cn } from '@/lib/utils';

interface FilterPanelProps {
  imageSrc: string;
  currentFilters: PhotoFilters;
  activePreset: string;
  onSelectPreset: (name: string, filters: PhotoFilters) => void;
}

export function FilterPanel({ imageSrc, activePreset, onSelectPreset }: FilterPanelProps) {
  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-surface-800/60 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-brand-500" /> Filter Presets
        </h3>
        <Button
          size="xs"
          variant="ghost"
          onClick={() => onSelectPreset('None', { ...DEFAULT_FILTERS })}
          className="text-xs"
        >
          <RotateCcw className="w-3 h-3" /> Reset
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {FILTER_PRESETS.map(preset => {
          const isActive = activePreset === preset.name;
          return (
            <button
              key={preset.name}
              onClick={() => onSelectPreset(preset.name, { ...preset.filters })}
              className={cn(
                'group rounded-xl overflow-hidden border text-left transition-all',
                isActive
                  ? 'border-brand-500 ring-2 ring-brand-500/25 bg-brand-50/40'
                  : 'border-surface-200 hover:border-surface-300 bg-white'
              )}
            >
              <div className="h-20 bg-surface-100 overflow-hidden">
                {imageSrc ? (
                  <img
                    src={imageSrc}
                    alt={preset.name}
                    style={{ filter: buildCssFilter(preset.filters) }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <div
                    style={{ filter: buildCssFilter(preset.filters) }}
                    className="w-full h-full bg-gradient-to-br from-brand-500 via-pink-400 to-amber-300"
                  />
                )}
              </div>
              <div className="px-2.5 py-1.5 text-xs font-medium text-surface-900 flex items-center justify-between">
                <span>{preset.name}</span>
                {isActive && <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
