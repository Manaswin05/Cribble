/* ═══════════════════════════════════════════════════════════════════
   EditorHeader — Unified Studio Top Toolbar
   Consistent across Canvas, Photo, Video & Audio studios (HCI Rule 1)
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft, Undo2, Redo2, Download, Share2, Save,
  Keyboard, Box, Palette, Image as ImageIcon, Video, Music, Check
} from 'lucide-react';
import { Tooltip, Button } from '@/components/ui';
import { useCanvasStore } from '@/stores/canvas-store';
import { useProjectStore } from '@/stores/project-store';
import type { EditorMode } from '@/types';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { ShortcutsModal } from './ShortcutsModal';

const STUDIO_MODES: { id: EditorMode; label: string; path: string; icon: React.ReactNode }[] = [
  { id: 'canvas', label: 'Canvas', path: '/editor/canvas', icon: <Palette className="w-3.5 h-3.5" /> },
  { id: 'photo', label: 'Photo', path: '/editor/photo', icon: <ImageIcon className="w-3.5 h-3.5" /> },
  { id: 'video', label: 'Video', path: '/editor/video', icon: <Video className="w-3.5 h-3.5" /> },
  { id: 'audio', label: 'Audio', path: '/editor/audio', icon: <Music className="w-3.5 h-3.5" /> },
];

export function EditorHeader({ rightSlot }: { rightSlot?: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    undo, redo, historyIndex, history, zoom, setZoom,
    width, height, backgroundColor, elements,
  } = useCanvasStore();
  const { projects, activeProjectId, createProject, updateProject } = useProjectStore();

  const currentMode: EditorMode =
    pathname.includes('/photo') ? 'photo' :
    pathname.includes('/video') ? 'video' :
    pathname.includes('/audio') ? 'audio' : 'canvas';

  const activeProject = projects.find(p => p.id === activeProjectId);
  const [localName, setLocalName] = useState(activeProject?.name || 'Untitled Studio');
  const [savedFlash, setSavedFlash] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const handleSave = () => {
    const title = localName.trim() || 'Untitled Studio';
    if (activeProject) {
      if (currentMode === 'canvas') {
        updateProject(activeProject.id, {
          name: title,
          data: { width, height, backgroundColor, elements, guides: { x: [], y: [] } },
        });
      } else {
        updateProject(activeProject.id, { name: title });
      }
    } else {
      const id = createProject(title, currentMode);
      if (currentMode === 'canvas') {
        updateProject(id, {
          data: { width, height, backgroundColor, elements, guides: { x: [], y: [] } },
        });
      }
    }
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1500);
    toast.success(`Saved "${title}" locally`);
    window.dispatchEvent(new CustomEvent('cribble:save-project', { detail: { name: title, mode: currentMode } }));
  };

  const handleExport = () => {
    window.dispatchEvent(new CustomEvent('cribble:open-export', { detail: { mode: currentMode } }));
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Studio link copied to clipboard');
    } catch {
      toast.info('Share link ready in browser address bar');
    }
  };

  return (
    <>
      <header className="h-12 px-3 bg-surface-900 text-white border-b border-white/10 flex items-center justify-between gap-3 shrink-0 z-30 select-none">
        {/* Left: Back + Name + Studio Mode Tabs */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Tooltip content="Back to Dashboard" side="bottom">
            <Link
              href="/"
              aria-label="Back to Dashboard"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </Tooltip>

          <input
            value={localName}
            onChange={(e) => setLocalName(e.target.value)}
            onBlur={() => {
              if (activeProject && localName.trim()) {
                updateProject(activeProject.id, { name: localName.trim() });
              }
            }}
            aria-label="Project Name"
            className="w-36 sm:w-44 h-8 px-2 text-sm font-medium bg-white/5 hover:bg-white/10 focus:bg-white/10 border border-transparent focus:border-brand-400 rounded-lg outline-none truncate transition-colors"
          />

          <div className="hidden lg:flex items-center gap-0.5 p-0.5 bg-surface-950 rounded-lg border border-white/10">
            {STUDIO_MODES.map(m => {
              const active = currentMode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => router.push(m.path)}
                  className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all',
                    active ? 'bg-brand-500 text-white shadow-sm' : 'text-white/55 hover:text-white hover:bg-white/5'
                  )}
                >
                  {m.icon}
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Undo/Redo + Zoom */}
        {currentMode === 'canvas' && (
          <div className="flex items-center gap-1">
            <Tooltip content="Undo" shortcut="Ctrl+Z" side="bottom">
              <button
                onClick={undo}
                disabled={!canUndo}
                aria-label="Undo"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                <Undo2 className="w-4 h-4" />
              </button>
            </Tooltip>
            <Tooltip content="Redo" shortcut="Ctrl+Shift+Z" side="bottom">
              <button
                onClick={redo}
                disabled={!canRedo}
                aria-label="Redo"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                <Redo2 className="w-4 h-4" />
              </button>
            </Tooltip>
            <div className="h-4 w-px bg-white/10 mx-1" />
            <button
              onClick={() => setZoom(1)}
              className="px-2 py-1 rounded-md text-xs font-mono text-white/75 hover:text-white hover:bg-white/10 tabular-nums"
              title="Click to reset zoom to 100%"
            >
              {Math.round(zoom * 100)}%
            </button>
          </div>
        )}

        {/* Right: 3D Preview, Shortcuts, Save, Share, Export, Extra Slot */}
        <div className="flex items-center gap-1.5">
          {currentMode === 'canvas' && (
            <Tooltip content="3D Stage Mockup (Three.js)" side="bottom">
              <button
                onClick={() => window.dispatchEvent(new CustomEvent('cribble:toggle-3d'))}
                className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 transition-colors"
              >
                <Box className="w-3.5 h-3.5" /> 3D Stage
              </button>
            </Tooltip>
          )}

          {rightSlot}

          <Tooltip content="Keyboard Shortcuts & HCI Guide" side="bottom">
            <button
              onClick={() => setShortcutsOpen(true)}
              aria-label="Keyboard Shortcuts"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            >
              <Keyboard className="w-4 h-4" />
            </button>
          </Tooltip>

          <Tooltip content="Save Project" shortcut="Ctrl+S" side="bottom">
            <button
              onClick={handleSave}
              className="h-8 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-medium text-white/80 hover:text-white bg-white/5 hover:bg-white/15 border border-white/10 transition-colors"
            >
              {savedFlash ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{savedFlash ? 'Saved' : 'Save'}</span>
            </button>
          </Tooltip>

          <Tooltip content="Copy Share Link" side="bottom">
            <button
              onClick={handleShare}
              aria-label="Share"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white/65 hover:text-white hover:bg-white/10 transition-colors"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </Tooltip>

          <Button size="xs" variant="primary" className="h-8 px-3 rounded-lg" onClick={handleExport}>
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </div>
      </header>

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </>
  );
}
