/* ═══════════════════════════════════════════════════════════════════
   Dashboard / Landing Page — Three.js Studio Hero + Quick Launchers
   + Visual Starter Templates + Recent Projects (Light & Dark Ready)
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Palette, Image as ImageIcon, Video, Music, ArrowRight,
  Clock, Trash2, Copy, FolderOpen, Sparkles, LayoutTemplate
} from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { HeroScene } from '@/components/three/HeroScene';
import { Button, ConfirmDialog, Badge } from '@/components/ui';
import { useProjectStore } from '@/stores/project-store';
import { useCanvasStore } from '@/stores/canvas-store';
import { CANVAS_TEMPLATES, TemplateMiniPreview } from '@/features/canvas-editor/TemplateGallery';
import type { EditorMode } from '@/types';
import { toast } from 'sonner';

const STUDIOS: {
  id: EditorMode;
  title: string;
  desc: string;
  badge: string;
  accent: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'canvas',
    title: 'Design Canvas',
    desc: 'Vector shapes, typography, layers, smart snap guides & 3D stage mockup.',
    badge: 'Canva-style',
    accent: 'bg-white/90 dark:bg-gradient-to-br dark:from-violet-500/20 dark:to-indigo-500/10 border-slate-200 dark:border-violet-500/30 hover:border-violet-400',
    icon: <Palette className="w-6 h-6 text-violet-600 dark:text-violet-400" />,
  },
  {
    id: 'photo',
    title: 'Photo Studio',
    desc: 'Non-destructive filters, aspect cropper, Before/After split & annotations.',
    badge: 'Pixel Pipeline',
    accent: 'bg-white/90 dark:bg-gradient-to-br dark:from-pink-500/20 dark:to-rose-500/10 border-slate-200 dark:border-pink-500/30 hover:border-pink-400',
    icon: <ImageIcon className="w-6 h-6 text-pink-600 dark:text-pink-400" />,
  },
  {
    id: 'video',
    title: 'Video Editor',
    desc: 'Multi-track timeline, split clips, transitions, captions & WebM export.',
    badge: 'Timeline NLE',
    accent: 'bg-white/90 dark:bg-gradient-to-br dark:from-cyan-500/20 dark:to-sky-500/10 border-slate-200 dark:border-cyan-500/30 hover:border-cyan-400',
    icon: <Video className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />,
  },
  {
    id: 'audio',
    title: 'Audio Studio',
    desc: 'WaveSurfer waveforms, trim regions, 3-band EQ, delay, pan & live VU.',
    badge: 'Web Audio DSP',
    accent: 'bg-white/90 dark:bg-gradient-to-br dark:from-emerald-500/20 dark:to-teal-500/10 border-slate-200 dark:border-emerald-500/30 hover:border-emerald-400',
    icon: <Music className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />,
  },
];

export default function DashboardPage() {
  const router = useRouter();
  const { projects, createProject, setActiveProject, setEditorMode, deleteProject, duplicateProject } = useProjectStore();
  const { loadElements, setCanvasSize, setBackgroundColor } = useCanvasStore();
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const launchStudio = (mode: EditorMode) => {
    const label = STUDIOS.find(s => s.id === mode)?.title || 'Project';
    createProject(`New ${label}`, mode);
    setEditorMode(mode);
    if (mode === 'canvas') {
      setCanvasSize(1200, 800);
      setBackgroundColor('#FFFFFF');
      loadElements([]);
    }
    router.push(`/editor/${mode}`);
  };

  const openExisting = (id: string, type: EditorMode) => {
    const proj = projects.find(p => p.id === id);
    setActiveProject(id);
    setEditorMode(type);
    if (type === 'canvas' && proj?.data && 'elements' in proj.data) {
      setCanvasSize(proj.data.width, proj.data.height);
      setBackgroundColor(proj.data.backgroundColor);
      loadElements(proj.data.elements);
    }
    router.push(`/editor/${type}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0D14] text-slate-900 dark:text-white flex flex-col transition-colors">
      <Header />

      {/* Hero Section with Interactive Three.js 3D Scene */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-white/10">
        <HeroScene className="absolute inset-0 z-0 opacity-95" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-50 via-slate-50/85 to-transparent dark:from-[#0B0D14] dark:via-[#0B0D14]/80 dark:to-transparent z-[1]" />

        <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-8 py-12 sm:py-16">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-2xl space-y-5"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 dark:bg-white/10 border border-brand-200 dark:border-white/15 backdrop-blur-md text-xs font-medium text-brand-700 dark:text-brand-200">
              <Sparkles className="w-3.5 h-3.5 text-brand-500 dark:text-cyan-300" />
              Cribble 2.0 · HCI-Engineered Creative Suite
            </div>

            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.05]">
              Create anything.{' '}
              <span className="bg-gradient-to-r from-brand-600 via-pink-500 to-cyan-500 dark:from-brand-300 dark:via-pink-300 dark:to-cyan-300 bg-clip-text text-transparent">
                Zero friction.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-white/70 leading-relaxed">
              Design vectors, retouch photography, edit multi-track video & master audio in one unified studio — with bring-your-own-key AI and full Web3 customization freedom.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button size="lg" variant="primary" onClick={() => launchStudio('canvas')} className="rounded-xl shadow-xl shadow-brand-500/25">
                Launch Design Canvas <ArrowRight className="w-4 h-4" />
              </Button>
              <Link
                href="/templates"
                className="h-12 px-6 rounded-xl border border-slate-300 dark:border-white/20 bg-white/80 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <LayoutTemplate className="w-4 h-4 text-brand-500 dark:text-cyan-300" /> Browse Templates
              </Link>
            </div>
          </motion.div>

          {/* 4 Studio Launch Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
            {STUDIOS.map((studio, i) => (
              <motion.button
                key={studio.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * i, duration: 0.35 }}
                onClick={() => launchStudio(studio.id)}
                className={`group text-left p-5 rounded-2xl ${studio.accent} border backdrop-blur-xl shadow-sm hover:shadow-xl transition-all hover:-translate-y-1`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-surface-950/80 border border-slate-200 dark:border-white/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                    {studio.icon}
                  </div>
                  <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-full bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-white/80">
                    {studio.badge}
                  </span>
                </div>
                <h3 className="text-base font-bold flex items-center justify-between">
                  {studio.title}
                  <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0 transition-all" />
                </h3>
                <p className="text-xs text-slate-600 dark:text-white/65 mt-1.5 leading-relaxed">{studio.desc}</p>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* Starter Templates Strip */}
      <section className="max-w-7xl w-full mx-auto px-6 sm:px-8 py-10 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Instant Starter Templates</h2>
            <p className="text-xs text-slate-500 dark:text-white/50">Click any layout to open it directly inside the vector Canvas Studio</p>
          </div>
          <Link href="/templates" className="text-xs font-medium text-brand-600 dark:text-brand-300 hover:underline flex items-center gap-1">
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CANVAS_TEMPLATES.map(tpl => (
            <button
              key={tpl.id}
              onClick={() => {
                createProject(tpl.name, 'canvas');
                setCanvasSize(tpl.width, tpl.height);
                setBackgroundColor(tpl.backgroundColor);
                loadElements(tpl.buildElements());
                router.push('/editor/canvas');
              }}
              className="group text-left rounded-2xl overflow-hidden bg-white dark:bg-surface-900 border border-slate-200 dark:border-white/10 hover:border-brand-400 shadow-sm hover:shadow-lg transition-all"
            >
              <div className="h-32">
                <TemplateMiniPreview tpl={tpl} />
              </div>
              <div className="p-3.5">
                <div className="text-sm font-semibold">{tpl.name}</div>
                <div className="text-[11px] text-slate-500 dark:text-white/45 mt-0.5 tabular-nums">{tpl.width} × {tpl.height} px</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Projects Section */}
      <section className="max-w-7xl w-full mx-auto px-6 sm:px-8 pb-16 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Clock className="w-4 h-4 text-brand-500 dark:text-brand-400" /> Recent Projects
          </h2>
          <Badge variant="brand">{projects.length} saved locally</Badge>
        </div>

        {projects.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white dark:bg-surface-900/60 border border-slate-200 dark:border-white/10 text-center space-y-2 shadow-sm">
            <FolderOpen className="w-8 h-8 text-slate-300 dark:text-white/25 mx-auto" />
            <p className="text-sm font-medium text-slate-700 dark:text-white/75">No saved projects yet</p>
            <p className="text-xs text-slate-500 dark:text-white/45">Launch any studio card above or pick a starter template to begin creating.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {projects.map(project => (
              <div
                key={project.id}
                className="group rounded-2xl bg-white dark:bg-surface-900 border border-slate-200 dark:border-white/10 hover:border-brand-400/70 p-4 flex flex-col gap-3 shadow-sm hover:shadow-lg transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold truncate">{project.name}</h3>
                    <p className="text-[11px] text-slate-500 dark:text-white/45 mt-0.5">
                      Updated {new Date(project.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-brand-50 dark:bg-brand-500/20 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-500/30">
                    {project.type}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 mt-auto pt-2 border-t border-slate-100 dark:border-white/10">
                  <Button size="xs" variant="primary" className="flex-1" onClick={() => openExisting(project.id, project.type)}>
                    Open
                  </Button>
                  <button
                    onClick={() => { duplicateProject(project.id); toast.success('Project duplicated'); }}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-600 dark:text-white/65"
                    title="Duplicate"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(project.id)}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-red-50 dark:hover:bg-red-500/20 text-slate-600 dark:text-white/65 hover:text-red-500"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteProject(deleteTarget);
            toast.info('Project deleted');
          }
        }}
        title="Delete project?"
        description="This project will be permanently removed from your workspace storage."
        confirmLabel="Delete Project"
      />
    </div>
  );
}
