/* ═══════════════════════════════════════════════════════════════════
   AssetsDrawer — Canva-style Left Resource & Layers Panel
   Tabs: Templates · Elements · Text · Uploads · Layers
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useState } from 'react';
import {
  LayoutTemplate, Shapes, Type, Upload, Layers, PanelLeftClose, PanelLeftOpen
} from 'lucide-react';
import { useCanvasStore } from '@/stores/canvas-store';
import { TemplateGallery } from './TemplateGallery';
import { LayersPanel } from './LayersPanel';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type DrawerTab = 'templates' | 'elements' | 'text' | 'uploads' | 'layers';

const TABS: { id: DrawerTab; label: string; icon: React.ReactNode }[] = [
  { id: 'templates', label: 'Templates', icon: <LayoutTemplate className="w-3.5 h-3.5" /> },
  { id: 'elements', label: 'Shapes', icon: <Shapes className="w-3.5 h-3.5" /> },
  { id: 'text', label: 'Text', icon: <Type className="w-3.5 h-3.5" /> },
  { id: 'uploads', label: 'Uploads', icon: <Upload className="w-3.5 h-3.5" /> },
  { id: 'layers', label: 'Layers', icon: <Layers className="w-3.5 h-3.5" /> },
];

export function AssetsDrawer() {
  const [open, setOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<DrawerTab>('templates');
  const { addElement, width, height } = useCanvasStore();

  const centerPos = (w: number, h: number) => ({
    x: Math.round(width / 2 - w / 2),
    y: Math.round(height / 2 - h / 2),
  });

  const handleImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const pos = centerPos(360, 240);
      addElement({
        type: 'image',
        ...pos,
        width: 360,
        height: 240,
        src: reader.result as string,
        name: file.name.replace(/\.[^.]+$/, ''),
      });
      toast.success(`Added "${file.name}" to canvas`);
    };
    reader.readAsDataURL(file);
  };

  if (!open) {
    return (
      <div className="h-full bg-surface-900 border-r border-white/10 p-1.5 flex flex-col items-center">
        <button
          onClick={() => setOpen(true)}
          title="Open Assets & Layers Drawer"
          className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 text-white/70 hover:text-white flex items-center justify-center"
        >
          <PanelLeftOpen className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="w-[288px] h-full bg-surface-900 text-white border-r border-white/10 flex flex-col shrink-0 select-none">
      {/* Drawer Tab Header */}
      <div className="p-2 border-b border-white/10 flex items-center justify-between gap-1">
        <div className="grid grid-cols-5 gap-0.5 flex-1 min-w-0">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              title={t.label}
              className={cn(
                'py-1.5 px-0.5 rounded-lg flex flex-col items-center gap-0.5 text-[10px] font-medium transition-colors truncate',
                activeTab === t.id
                  ? 'bg-brand-500/25 text-brand-300'
                  : 'text-white/50 hover:text-white hover:bg-white/5'
              )}
            >
              {t.icon}
              <span className="truncate max-w-full">{t.label}</span>
            </button>
          ))}
        </div>
        <button
          onClick={() => setOpen(false)}
          title="Collapse drawer"
          className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10"
        >
          <PanelLeftClose className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'templates' && <TemplateGallery />}

        {activeTab === 'elements' && (
          <div className="p-3 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/40">Quick Shapes</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => addElement({ type: 'rect', ...centerPos(200, 200), width: 200, height: 200, fill: '#6C5CE7', borderRadius: 12 })}
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex flex-col items-center gap-2 text-xs"
              >
                <div className="w-9 h-9 rounded-lg bg-brand-500" />
                <span>Rounded Box</span>
              </button>
              <button
                onClick={() => addElement({ type: 'circle', ...centerPos(180, 180), width: 180, height: 180, fill: '#00CEC9' })}
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex flex-col items-center gap-2 text-xs"
              >
                <div className="w-9 h-9 rounded-full bg-cyan-400" />
                <span>Circle</span>
              </button>
              <button
                onClick={() => addElement({ type: 'triangle', ...centerPos(180, 160), width: 180, height: 160, fill: '#FD79A8' })}
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex flex-col items-center gap-2 text-xs"
              >
                <svg viewBox="0 0 36 32" className="w-9 h-9 fill-pink-400"><polygon points="18,2 34,30 2,30" /></svg>
                <span>Triangle</span>
              </button>
              <button
                onClick={() => addElement({ type: 'rect', ...centerPos(260, 64), width: 260, height: 64, fill: '#FDCB6E', borderRadius: 99 })}
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex flex-col items-center gap-2 text-xs"
              >
                <div className="w-12 h-5 rounded-full bg-amber-300 my-2" />
                <span>Pill Badge</span>
              </button>
              <button
                onClick={() => addElement({ type: 'line', ...centerPos(260, 6), width: 260, height: 6, stroke: '#1E293B', strokeWidth: 4 })}
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex flex-col items-center gap-2 text-xs col-span-2"
              >
                <div className="w-full h-1 bg-white/70 rounded my-2" />
                <span>Divider Line</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'text' && (
          <div className="p-3 space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/40">Typography Presets</p>
            <button
              onClick={() => addElement({ type: 'text', ...centerPos(420, 80), width: 420, height: 80, text: 'Add a Heading', fontSize: 52, fontWeight: '800', fill: '#111827' })}
              className="w-full p-3.5 text-left rounded-xl bg-white/5 hover:bg-white/10 border border-white/10"
            >
              <div className="text-lg font-extrabold">Add a Heading</div>
              <div className="text-[10px] text-white/40">52px · Extra Bold</div>
            </button>
            <button
              onClick={() => addElement({ type: 'text', ...centerPos(340, 56), width: 340, height: 56, text: 'Add a Subheading', fontSize: 32, fontWeight: '600', fill: '#334155' })}
              className="w-full p-3 text-left rounded-xl bg-white/5 hover:bg-white/10 border border-white/10"
            >
              <div className="text-sm font-semibold">Add a Subheading</div>
              <div className="text-[10px] text-white/40">32px · Semi Bold</div>
            </button>
            <button
              onClick={() => addElement({ type: 'text', ...centerPos(320, 64), width: 320, height: 64, text: 'Clean body paragraph text for your design.', fontSize: 18, fontWeight: '400', fill: '#475569' })}
              className="w-full p-3 text-left rounded-xl bg-white/5 hover:bg-white/10 border border-white/10"
            >
              <div className="text-xs text-white/80">Add body copy</div>
              <div className="text-[10px] text-white/40">18px · Regular</div>
            </button>
          </div>
        )}

        {activeTab === 'uploads' && (
          <div className="p-3 space-y-3">
            <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-white/15 hover:border-brand-400 rounded-xl cursor-pointer transition-colors bg-white/5">
              <Upload className="w-7 h-7 text-brand-300 mb-2" />
              <span className="text-xs font-medium">Upload Image to Canvas</span>
              <span className="text-[10px] text-white/40 mt-1">PNG, JPG, WebP, SVG</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImageUpload(f);
                }}
              />
            </label>
          </div>
        )}

        {activeTab === 'layers' && <LayersPanel />}
      </div>
    </div>
  );
}
