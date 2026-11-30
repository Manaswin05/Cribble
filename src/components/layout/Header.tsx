/* ═══════════════════════════════════════════════════════════════════
   Header — Top navigation bar for Dashboard, Templates & Settings
   Adaptive Light/Dark glass UI · Theme toggle · Top-Right User Profile
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Plus, LayoutDashboard, LayoutTemplate, Settings, Sparkles,
  Palette, Image as ImageIcon, Video, Music, Check, Sun, Moon
} from 'lucide-react';
import { Button, Input, Modal } from '@/components/ui';
import { useProjectStore } from '@/stores/project-store';
import { useCanvasStore } from '@/stores/canvas-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useResolvedTheme } from './ThemeProvider';
import { UserMenu } from './UserMenu';
import { CANVAS_PRESETS } from '@/lib/constants';
import type { EditorMode } from '@/types';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const NAV_LINKS = [
  { href: '/', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { href: '/templates', label: 'Templates', icon: <LayoutTemplate className="w-4 h-4" /> },
  { href: '/settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
];

const MODE_OPTIONS: { id: EditorMode; label: string; desc: string; icon: React.ReactNode }[] = [
  { id: 'canvas', label: 'Design Canvas', desc: 'Posters, UI, social graphics', icon: <Palette className="w-4 h-4" /> },
  { id: 'photo', label: 'Photo Studio', desc: 'Filters, crop, color grade', icon: <ImageIcon className="w-4 h-4" /> },
  { id: 'video', label: 'Video Editor', desc: 'Multi-track timeline & export', icon: <Video className="w-4 h-4" /> },
  { id: 'audio', label: 'Audio Studio', desc: 'Waveforms, EQ & mixing', icon: <Music className="w-4 h-4" /> },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { createProject, setEditorMode } = useProjectStore();
  const { setCanvasSize, loadElements } = useCanvasStore();
  const { updateSettings } = useSettingsStore();
  const resolvedTheme = useResolvedTheme();

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('Untitled Creative');
  const [mode, setMode] = useState<EditorMode>('canvas');
  const [selectedPreset, setSelectedPreset] = useState(0);
  const [customW, setCustomW] = useState(1200);
  const [customH, setCustomH] = useState(800);

  const handleCreate = () => {
    const trimmed = name.trim() || 'Untitled Creative';
    createProject(trimmed, mode);
    setEditorMode(mode);
    if (mode === 'canvas') {
      const preset = CANVAS_PRESETS[selectedPreset];
      const w = preset.name === 'Custom' ? customW : preset.width;
      const h = preset.name === 'Custom' ? customH : preset.height;
      setCanvasSize(w, h);
      loadElements([]);
    }
    setModalOpen(false);
    toast.success(`Created "${trimmed}" in ${mode} studio`);
    router.push(`/editor/${mode}`);
  };

  return (
    <>
      <header className="sticky top-0 z-40 h-16 px-4 sm:px-8 bg-white/85 dark:bg-surface-950/85 backdrop-blur-xl border-b border-slate-200 dark:border-white/10 flex items-center justify-between text-slate-900 dark:text-white transition-colors">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-brand-500/25 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-slate-900 via-brand-600 to-cyan-600 dark:from-white dark:via-brand-200 dark:to-cyan-300 bg-clip-text text-transparent">
                Cribble
              </span>
              <span className="text-[10px] text-slate-400 dark:text-white/40 -mt-1 tracking-widest uppercase">Studio 2.0</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map(link => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all',
                    active
                      ? 'bg-brand-50 dark:bg-white/15 text-brand-700 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'
                  )}
                >
                  {link.icon}
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => updateSettings({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })}
            aria-label="Toggle Light/Dark theme"
            title={resolvedTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="w-9 h-9 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/15 flex items-center justify-center text-slate-700 dark:text-white/80 transition-colors"
          >
            {resolvedTheme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-brand-600" />}
          </button>

          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setModalOpen(true)}
            className="rounded-xl shadow-lg shadow-brand-500/25"
          >
            <span className="hidden sm:inline">New Project</span>
            <span className="sm:hidden">New</span>
          </Button>

          <UserMenu />
        </div>
      </header>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create New Project" className="max-w-2xl">
        <div className="space-y-5">
          <Input
            label="Project Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Summer Launch Campaign"
          />

          <div>
            <label className="text-xs font-medium text-surface-800/70 dark:text-white/70 mb-2 block">Choose Studio Mode</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {MODE_OPTIONS.map(opt => (
                <button
                  key={opt.id}
                  onClick={() => setMode(opt.id)}
                  className={cn(
                    'p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5',
                    mode === opt.id
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-500/20 text-brand-700 dark:text-brand-200 ring-2 ring-brand-500/20'
                      : 'border-surface-200 dark:border-white/15 hover:border-surface-300 dark:hover:border-white/30 bg-white dark:bg-surface-950'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className={mode === opt.id ? 'text-brand-600 dark:text-brand-300' : 'text-surface-800/60 dark:text-white/60'}>{opt.icon}</span>
                    {mode === opt.id && <Check className="w-3.5 h-3.5 text-brand-600 dark:text-brand-300" />}
                  </div>
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="text-[11px] text-surface-800/55 dark:text-white/50 leading-tight">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {mode === 'canvas' && (
            <div>
              <label className="text-xs font-medium text-surface-800/70 dark:text-white/70 mb-2 block">Canvas Preset</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
                {CANVAS_PRESETS.map((preset, idx) => (
                  <button
                    key={preset.name}
                    onClick={() => setSelectedPreset(idx)}
                    className={cn(
                      'p-2.5 rounded-xl border text-left transition-all',
                      selectedPreset === idx
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/20 text-brand-700 dark:text-brand-200'
                        : 'border-surface-200 dark:border-white/15 hover:bg-surface-50 dark:hover:bg-white/5'
                    )}
                  >
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <span>{preset.icon}</span>
                      <span>{preset.name}</span>
                    </div>
                    <div className="text-[11px] text-surface-800/50 dark:text-white/50 mt-0.5 tabular-nums">
                      {preset.width} × {preset.height} px
                    </div>
                  </button>
                ))}
              </div>
              {CANVAS_PRESETS[selectedPreset].name === 'Custom' && (
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <Input label="Width" type="number" value={customW} onChange={(e) => setCustomW(Number(e.target.value) || 800)} suffix="px" />
                  <Input label="Height" type="number" value={customH} onChange={(e) => setCustomH(Number(e.target.value) || 600)} suffix="px" />
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-surface-100 dark:border-white/10">
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleCreate}>Create & Open Studio</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
