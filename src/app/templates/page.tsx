/* ═══════════════════════════════════════════════════════════════════
   Templates Page — Searchable Multi-Category Design Templates Gallery
   Light & Dark mode ready with miniature wireframe previews.
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Search, Sparkles, ArrowRight } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button, Tabs } from '@/components/ui';
import {
  CANVAS_TEMPLATES, TemplateMiniPreview, type CanvasPresetTemplate,
} from '@/features/canvas-editor/TemplateGallery';
import { useCanvasStore } from '@/stores/canvas-store';
import { useProjectStore } from '@/stores/project-store';
import { generateId } from '@/lib/utils';

const EXTRA_TEMPLATES: CanvasPresetTemplate[] = [
  ...CANVAS_TEMPLATES,
  {
    id: 'ig-story-promo',
    name: 'Vertical Story Flash Sale',
    category: 'Social',
    width: 1080,
    height: 1920,
    backgroundColor: '#161129',
    accentGradient: 'from-fuchsia-600 to-amber-500',
    buildElements: () => [
      { id: generateId(), type: 'circle', name: 'Top Halo', x: 140, y: 180, width: 800, height: 800, rotation: 0, opacity: 0.35, fill: '#FD79A8', stroke: 'transparent', strokeWidth: 0, borderRadius: 999, locked: false, visible: true },
      { id: generateId(), type: 'text', name: 'Story Headline', x: 120, y: 580, width: 840, height: 260, rotation: 0, opacity: 1, fill: '#FFFFFF', stroke: 'transparent', strokeWidth: 0, borderRadius: 0, text: 'STUDIO\nDROP 40%', fontSize: 104, fontWeight: '800', textAlign: 'center', locked: false, visible: true },
      { id: generateId(), type: 'rect', name: 'Swipe Pill', x: 290, y: 1540, width: 500, height: 96, rotation: 0, opacity: 1, fill: '#00CEC9', stroke: 'transparent', strokeWidth: 0, borderRadius: 48, locked: false, visible: true },
    ],
  },
  {
    id: 'podcast-cover',
    name: 'Audio Podcast Cover',
    category: 'Marketing',
    width: 1400,
    height: 1400,
    backgroundColor: '#0E172A',
    accentGradient: 'from-cyan-500 to-blue-700',
    buildElements: () => [
      { id: generateId(), type: 'rect', name: 'Frame', x: 100, y: 100, width: 1200, height: 1200, rotation: 0, opacity: 1, fill: '#15223B', stroke: '#00CEC9', strokeWidth: 6, borderRadius: 48, locked: false, visible: true },
      { id: generateId(), type: 'text', name: 'Show Title', x: 180, y: 480, width: 1040, height: 260, rotation: 0, opacity: 1, fill: '#FFFFFF', stroke: 'transparent', strokeWidth: 0, borderRadius: 0, text: 'SIGNAL &\nCRAFT', fontSize: 120, fontWeight: '800', textAlign: 'left', locked: false, visible: true },
      { id: generateId(), type: 'text', name: 'Episode Tag', x: 180, y: 820, width: 900, height: 80, rotation: 0, opacity: 0.85, fill: '#67E8F9', stroke: 'transparent', strokeWidth: 0, borderRadius: 0, text: 'WEEKLY DESIGN & AI SESSIONS', fontSize: 34, fontWeight: '600', textAlign: 'left', locked: false, visible: true },
    ],
  },
  {
    id: 'brand-card',
    name: 'Studio Business Card',
    category: 'Print',
    width: 1050,
    height: 600,
    backgroundColor: '#111827',
    accentGradient: 'from-zinc-700 to-zinc-900',
    buildElements: () => [
      { id: generateId(), type: 'rect', name: 'Side Strip', x: 0, y: 0, width: 32, height: 600, rotation: 0, opacity: 1, fill: '#6C5CE7', stroke: 'transparent', strokeWidth: 0, borderRadius: 0, locked: false, visible: true },
      { id: generateId(), type: 'text', name: 'Full Name', x: 96, y: 180, width: 720, height: 80, rotation: 0, opacity: 1, fill: '#FFFFFF', stroke: 'transparent', strokeWidth: 0, borderRadius: 0, text: 'ALEX MERCER', fontSize: 52, fontWeight: '800', textAlign: 'left', locked: false, visible: true },
      { id: generateId(), type: 'text', name: 'Role', x: 96, y: 260, width: 640, height: 50, rotation: 0, opacity: 0.75, fill: '#A29BFE', stroke: 'transparent', strokeWidth: 0, borderRadius: 0, text: 'CREATIVE DIRECTOR · CRIBBLE', fontSize: 24, fontWeight: '500', textAlign: 'left', locked: false, visible: true },
    ],
  },
  {
    id: 'keynote-feature',
    name: 'Keynote Feature Matrix',
    category: 'Presentation',
    width: 1920,
    height: 1080,
    backgroundColor: '#FFFFFF',
    accentGradient: 'from-indigo-500 to-purple-500',
    buildElements: () => [
      { id: generateId(), type: 'text', name: 'Slide Heading', x: 140, y: 120, width: 1200, height: 120, rotation: 0, opacity: 1, fill: '#0F172A', stroke: 'transparent', strokeWidth: 0, borderRadius: 0, text: 'Why Creators Switch', fontSize: 72, fontWeight: '800', textAlign: 'left', locked: false, visible: true },
      { id: generateId(), type: 'rect', name: 'Col 1', x: 140, y: 310, width: 500, height: 560, rotation: 0, opacity: 1, fill: '#F3EEFF', stroke: '#C4A8FF', strokeWidth: 2, borderRadius: 28, locked: false, visible: true },
      { id: generateId(), type: 'rect', name: 'Col 2', x: 710, y: 310, width: 500, height: 560, rotation: 0, opacity: 1, fill: '#ECFEFF', stroke: '#67E8F9', strokeWidth: 2, borderRadius: 28, locked: false, visible: true },
      { id: generateId(), type: 'rect', name: 'Col 3', x: 1280, y: 310, width: 500, height: 560, rotation: 0, opacity: 1, fill: '#FFF1F2', stroke: '#FDA4AF', strokeWidth: 2, borderRadius: 28, locked: false, visible: true },
    ],
  },
];

export default function TemplatesPage() {
  const router = useRouter();
  const { createProject } = useProjectStore();
  const { setCanvasSize, setBackgroundColor, loadElements } = useCanvasStore();

  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return EXTRA_TEMPLATES.filter(t => {
      const catMatch = category === 'All' || t.category === category;
      const qMatch = !query.trim() || t.name.toLowerCase().includes(query.toLowerCase());
      return catMatch && qMatch;
    });
  }, [category, query]);

  const useTemplate = (tpl: CanvasPresetTemplate) => {
    createProject(tpl.name, 'canvas');
    setCanvasSize(tpl.width, tpl.height);
    setBackgroundColor(tpl.backgroundColor);
    loadElements(tpl.buildElements());
    router.push('/editor/canvas');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0D14] text-slate-900 dark:text-white flex flex-col transition-colors">
      <Header />

      <main className="max-w-7xl w-full mx-auto px-6 sm:px-8 py-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold flex items-center gap-2.5">
              <Sparkles className="w-6 h-6 text-brand-500 dark:text-brand-400" /> Creative Templates
            </h1>
            <p className="text-sm text-slate-600 dark:text-white/60 mt-1">Pre-engineered compositions ready to customize in the vector Canvas Studio.</p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 dark:text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search templates..."
              className="w-full h-10 pl-9 pr-3 text-sm bg-white dark:bg-surface-900 border border-slate-200 dark:border-white/15 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-white/35 focus:outline-none focus:border-brand-400"
            />
          </div>
        </div>

        <Tabs
          active={category}
          onChange={setCategory}
          className="w-fit"
          tabs={[
            { id: 'All', label: 'All' },
            { id: 'Social', label: 'Social Media' },
            { id: 'Presentation', label: 'Presentations' },
            { id: 'Print', label: 'Print' },
            { id: 'Marketing', label: 'Marketing' },
          ]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((tpl, i) => (
            <motion.div
              key={tpl.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="group rounded-2xl overflow-hidden bg-white dark:bg-surface-900 border border-slate-200 dark:border-white/10 hover:border-brand-400 shadow-sm hover:shadow-xl transition-all flex flex-col"
            >
              <div className="h-40">
                <TemplateMiniPreview tpl={tpl} />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <h3 className="text-sm font-bold">{tpl.name}</h3>
                <Button size="sm" variant="primary" className="w-full" onClick={() => useTemplate(tpl)}>
                  Use Template <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      </main>
    </div>
  );
}
