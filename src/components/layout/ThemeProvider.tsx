/* ═══════════════════════════════════════════════════════════════════
   ThemeProvider — Syncs Light / Dark / System preference onto <html>
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useEffect } from 'react';
import { useSettingsStore } from '@/stores/settings-store';

export function useResolvedTheme(): 'light' | 'dark' {
  const theme = useSettingsStore((s) => s.theme);
  const [sysDark, setSysDark] = React.useState(true);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setSysDark(mq.matches);
    const handler = (e: MediaQueryListEvent) => setSysDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  if (theme === 'system') return sysDark ? 'dark' : 'light';
  return theme;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const resolved = useResolvedTheme();

  useEffect(() => {
    const root = document.documentElement;
    if (resolved === 'dark') {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
    }
  }, [resolved]);

  return <>{children}</>;
}
