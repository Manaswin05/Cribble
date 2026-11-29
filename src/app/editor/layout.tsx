/* ═══════════════════════════════════════════════════════════════════
   Editor Layout — Unified Shell for /editor/*
   Mounts AIAssistant drawer and optional MERN Cloud Sync on Save.
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { EditorHeader } from '@/components/layout/EditorHeader';
import { StatusBar } from '@/components/layout/StatusBar';
import { AIAssistant } from '@/features/ai/AIAssistant';
import { useCustomizationStore } from '@/stores/customization-store';
import { useProjectStore } from '@/stores/project-store';
import { backendClient } from '@/services/backend-client';
import type { EditorMode } from '@/types';
import { toast } from 'sonner';

export default function EditorLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [aiOpen, setAiOpen] = useState(false);

  const mode: EditorMode =
    pathname.includes('/photo') ? 'photo' :
    pathname.includes('/video') ? 'video' :
    pathname.includes('/audio') ? 'audio' : 'canvas';

  useEffect(() => {
    const toggleAi = () => setAiOpen(o => !o);
    const onSaveProject = async () => {
      const { storageStrategy } = useCustomizationStore.getState();
      if (storageStrategy !== 'mern-cloud') return;
      const { projects, activeProjectId } = useProjectStore.getState();
      const active = projects.find(p => p.id === activeProjectId);
      if (active) {
        const ok = await backendClient.syncProject(active);
        if (ok) toast.success('Synced project to MongoDB MERN backend');
      }
    };

    window.addEventListener('cribble:toggle-ai', toggleAi);
    window.addEventListener('cribble:save-project', onSaveProject);
    return () => {
      window.removeEventListener('cribble:toggle-ai', toggleAi);
      window.removeEventListener('cribble:save-project', onSaveProject);
    };
  }, []);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-surface-950">
      <EditorHeader />
      <main className="flex-1 min-h-0 flex overflow-hidden relative">
        {children}
        <AIAssistant open={aiOpen} onClose={() => setAiOpen(false)} />
      </main>
      <StatusBar mode={mode} />
    </div>
  );
}
