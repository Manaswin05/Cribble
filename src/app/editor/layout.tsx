/* ═══════════════════════════════════════════════════════════════════
   Editor Layout — Unified Shell for /editor/*
   Consistent top bar + studio viewport + bottom status bar (HCI Rule 1)
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { EditorHeader } from '@/components/layout/EditorHeader';
import { StatusBar } from '@/components/layout/StatusBar';
import type { EditorMode } from '@/types';

export default function EditorLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const mode: EditorMode =
    pathname.includes('/photo') ? 'photo' :
    pathname.includes('/video') ? 'video' :
    pathname.includes('/audio') ? 'audio' : 'canvas';

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-surface-950">
      <EditorHeader />
      <main className="flex-1 min-h-0 flex overflow-hidden relative">
        {children}
      </main>
      <StatusBar mode={mode} />
    </div>
  );
}
