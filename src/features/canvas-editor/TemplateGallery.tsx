/* ═══════════════════════════════════════════════════════════════════
   TemplateGallery — Ready-to-edit Canva-style starter templates
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useMemo, useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { useCanvasStore } from '@/stores/canvas-store';
import type { CanvasElement } from '@/types';
import { generateId } from '@/lib/utils';
import { toast } from 'sonner';

export interface CanvasPresetTemplate {
  id: string;
  name: string;
  category: 'Social' | 'Presentation' | 'Marketing' | 'Print';
  width: number;
  height: number;
  backgroundColor: string;
  accentGradient: string;
  buildElements: () => CanvasElement[];
}

const elBase = (): Omit<CanvasElement, 'id' | 'type' | 'name'> => ({
  x: 100, y: 100, width: 200, height: 200, rotation: 0, opacity: 1,
  fill: '#6C5CE7', stroke: 'transparent', strokeWidth: 0, borderRadius: 0,
  locked: false, visible: true,
});

export const CANVAS_TEMPLATES: CanvasPresetTemplate[] = [
  {
    id: 'launch-poster',
    name: 'Product Launch Drop',
    category: 'Social',
    width: 1080,
    height: 1080,
    backgroundColor: '#0F1117',
    accentGradient: 'from-violet-600 via-purple-600 to-cyan-500',
    buildElements: () => [
      { ...elBase(), id: generateId(), type: 'circle', name: 'Glow Orb', x: 640, y: -120, width: 580, height: 580, fill: '#6C5CE7', opacity: 0.45, borderRadius: 999 },
      { ...elBase(), id: generateId(), type: 'circle', name: 'Cyan Accent', x: -120, y: 660, width: 460, height: 460, fill: '#00CEC9', opacity: 0.35, borderRadius: 999 },
      { ...elBase(), id: generateId(), type: 'rect', name: 'Glass Card', x: 110, y: 180, width: 860, height: 720, fill: '#1B1F2E', stroke: '#6C5CE7', strokeWidth: 3, borderRadius: 36, shadow: { color: 'rgba(0,0,0,0.45)', blur: 32, offsetX: 0, offsetY: 16 } },
      { ...elBase(), id: generateId(), type: 'rect', name: 'Pill Badge', x: 170, y: 245, width: 230, height: 48, fill: '#6C5CE7', borderRadius: 24 },
      { ...elBase(), id: generateId(), type: 'text', name: 'Badge Text', x: 185, y: 258, width: 200, height: 32, fill: '#FFFFFF', text: 'NEW RELEASE 2.0', fontSize: 16, fontWeight: '700', textAlign: 'center' },
      { ...elBase(), id: generateId(), type: 'text', name: 'Hero Headline', x: 170, y: 340, width: 740, height: 190, fill: '#FFFFFF', text: 'CREATE WITHOUT\nBOUNDARIES', fontSize: 74, fontWeight: '800', textAlign: 'left' },
      { ...elBase(), id: generateId(), type: 'text', name: 'Subtitle', x: 170, y: 560, width: 680, height: 90, fill: '#CBD5E1', text: 'Design, photo, video & audio — crafted for modern creators.', fontSize: 28, fontWeight: '400', textAlign: 'left' },
      { ...elBase(), id: generateId(), type: 'rect', name: 'CTA Button', x: 170, y: 710, width: 290, height: 74, fill: '#00CEC9', borderRadius: 18 },
      { ...elBase(), id: generateId(), type: 'text', name: 'CTA Label', x: 185, y: 733, width: 260, height: 36, fill: '#0F1117', text: 'EXPLORE STUDIO →', fontSize: 22, fontWeight: '700', textAlign: 'center' },
    ],
  },
  {
    id: 'youtube-thumb',
    name: 'Tech Creator Thumbnail',
    category: 'Marketing',
    width: 1280,
    height: 720,
    backgroundColor: '#131620',
    accentGradient: 'from-rose-500 via-fuchsia-600 to-indigo-600',
    buildElements: () => [
      { ...elBase(), id: generateId(), type: 'rect', name: 'Left Panel', x: 0, y: 0, width: 680, height: 720, fill: '#1A1F33', borderRadius: 0 },
      { ...elBase(), id: generateId(), type: 'triangle', name: 'Accent Wedge', x: 540, y: 60, width: 680, height: 600, fill: '#6C5CE7', opacity: 0.85 },
      { ...elBase(), id: generateId(), type: 'rect', name: 'Highlight Tag', x: 70, y: 110, width: 240, height: 52, fill: '#FDCB6E', borderRadius: 12 },
      { ...elBase(), id: generateId(), type: 'text', name: 'Tag Text', x: 85, y: 123, width: 210, height: 30, fill: '#111827', text: 'FULL BREAKDOWN', fontSize: 20, fontWeight: '800', textAlign: 'center' },
      { ...elBase(), id: generateId(), type: 'text', name: 'Title', x: 70, y: 200, width: 600, height: 240, fill: '#FFFFFF', text: 'THE FUTURE\nOF DESIGN', fontSize: 82, fontWeight: '800', textAlign: 'left' },
      { ...elBase(), id: generateId(), type: 'text', name: 'Caption', x: 70, y: 480, width: 520, height: 70, fill: '#94A3B8', text: 'AI Workflows + 3D Stage + Web3', fontSize: 28, fontWeight: '500', textAlign: 'left' },
    ],
  },
  {
    id: 'minimal-pitch',
    name: 'Minimal Pitch Deck 16:9',
    category: 'Presentation',
    width: 1920,
    height: 1080,
    backgroundColor: '#F8FAFC',
    accentGradient: 'from-slate-800 to-slate-600',
    buildElements: () => [
      { ...elBase(), id: generateId(), type: 'rect', name: 'Accent Bar', x: 140, y: 220, width: 110, height: 10, fill: '#6C5CE7', borderRadius: 5 },
      { ...elBase(), id: generateId(), type: 'text', name: 'Deck Title', x: 140, y: 270, width: 960, height: 220, fill: '#0F172A', text: 'Creative Platform\nArchitecture 2026', fontSize: 92, fontWeight: '800', textAlign: 'left' },
      { ...elBase(), id: generateId(), type: 'text', name: 'Deck Sub', x: 140, y: 540, width: 820, height: 110, fill: '#475569', text: 'Modular multi-agent AI, Web3 ownership, and zero-friction canvas tooling.', fontSize: 34, fontWeight: '400', textAlign: 'left' },
      { ...elBase(), id: generateId(), type: 'rect', name: 'Metric Card 1', x: 140, y: 740, width: 420, height: 190, fill: '#FFFFFF', stroke: '#E2E8F0', strokeWidth: 2, borderRadius: 24, shadow: { color: 'rgba(15,23,42,0.08)', blur: 24, offsetX: 0, offsetY: 10 } },
      { ...elBase(), id: generateId(), type: 'text', name: 'Stat 1', x: 180, y: 780, width: 340, height: 70, fill: '#6C5CE7', text: '4 Studios', fontSize: 52, fontWeight: '800' },
      { ...elBase(), id: generateId(), type: 'text', name: 'Stat 1 Label', x: 180, y: 860, width: 340, height: 40, fill: '#64748B', text: 'Canvas · Photo · Video · Audio', fontSize: 22, fontWeight: '500' },
      { ...elBase(), id: generateId(), type: 'circle', name: 'Visual Sphere', x: 1300, y: 240, width: 460, height: 460, fill: '#6C5CE7', opacity: 0.9 },
      { ...elBase(), id: generateId(), type: 'circle', name: 'Visual Ring', x: 1220, y: 390, width: 320, height: 320, fill: '#00CEC9', opacity: 0.75 },
    ],
  },
  {
    id: 'swiss-poster',
    name: 'Swiss Exhibition Poster',
    category: 'Print',
    width: 1000,
    height: 1400,
    backgroundColor: '#FAF5EE',
    accentGradient: 'from-orange-500 to-amber-400',
    buildElements: () => [
      { ...elBase(), id: generateId(), type: 'circle', name: 'Sun Disc', x: 180, y: 180, width: 640, height: 640, fill: '#E17055' },
      { ...elBase(), id: generateId(), type: 'rect', name: 'Horizon Block', x: 120, y: 680, width: 760, height: 220, fill: '#1E293B', borderRadius: 0 },
      { ...elBase(), id: generateId(), type: 'text', name: 'Exhibition', x: 120, y: 950, width: 760, height: 150, fill: '#0F172A', text: 'FORM & MOTION', fontSize: 84, fontWeight: '800' },
      { ...elBase(), id: generateId(), type: 'text', name: 'Details', x: 120, y: 1120, width: 760, height: 90, fill: '#475569', text: 'BAUHAUS DIGITAL ARCHIVE · GALLERY 04', fontSize: 26, fontWeight: '600' },
      { ...elBase(), id: generateId(), type: 'line', name: 'Rule', x: 120, y: 1230, width: 760, height: 4, stroke: '#0F172A', strokeWidth: 4 },
    ],
  },
];

export function TemplateMiniPreview({ tpl }: { tpl: CanvasPresetTemplate }) {
  return (
    <div className={`w-full h-full bg-gradient-to-br ${tpl.accentGradient} p-3 flex flex-col justify-between relative overflow-hidden`}>
      {/* Decorative mini wireframe reflecting actual template composition */}
      <div className="absolute -right-5 -bottom-5 w-24 h-24 rounded-full bg-white/15 blur-sm pointer-events-none" />
      <div className="relative z-10 flex items-center justify-between">
        <span className="px-2 py-0.5 text-[9px] font-semibold bg-black/45 text-white rounded-full backdrop-blur-xs">
          {tpl.category}
        </span>
        <span className="text-[9px] font-mono text-white/80 bg-black/30 px-1.5 py-0.5 rounded">
          {tpl.width}×{tpl.height}
        </span>
      </div>

      {/* Miniature design mockup */}
      <div className="relative z-10 my-auto py-1.5">
        <div className="w-3/4 h-2 rounded bg-white/90 mb-1.5" />
        <div className="w-1/2 h-1.5 rounded bg-white/55 mb-2" />
        <div className="inline-flex px-2 py-0.5 rounded-full bg-white/90 text-[8px] font-bold text-slate-900">
          {tpl.name.split(' ')[0]}
        </div>
      </div>

      <Sparkles className="w-3.5 h-3.5 text-white/75 self-end opacity-0 group-hover:opacity-100 transition-opacity relative z-10" />
    </div>
  );
}

export function TemplateGallery() {
  const { loadElements, setCanvasSize, setBackgroundColor } = useCanvasStore();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return CANVAS_TEMPLATES;
    return CANVAS_TEMPLATES.filter(t => t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q));
  }, [query]);

  const applyTemplate = (tpl: CanvasPresetTemplate) => {
    setCanvasSize(tpl.width, tpl.height);
    setBackgroundColor(tpl.backgroundColor);
    loadElements(tpl.buildElements());
    toast.success(`Applied "${tpl.name}" (${tpl.width}×${tpl.height})`);
  };

  return (
    <div className="p-3 space-y-3">
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search templates..."
          className="w-full h-8 pl-8 pr-3 text-xs bg-white/5 border border-white/10 rounded-lg text-white placeholder:text-white/35 focus:outline-none focus:border-brand-400"
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {filtered.map(tpl => (
          <button
            key={tpl.id}
            onClick={() => applyTemplate(tpl)}
            className="group text-left rounded-xl overflow-hidden bg-white/5 border border-white/10 hover:border-brand-400 transition-all"
          >
            <div className="h-24">
              <TemplateMiniPreview tpl={tpl} />
            </div>
            <div className="p-2">
              <div className="text-xs font-medium text-white truncate">{tpl.name}</div>
              <div className="text-[10px] text-white/45 tabular-nums">{tpl.width} × {tpl.height}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
