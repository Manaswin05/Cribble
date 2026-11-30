/* ═══════════════════════════════════════════════════════════════════
   Settings Store — app settings persisted to localStorage
   ═══════════════════════════════════════════════════════════════════ */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppSettings } from '@/types';

interface SettingsState extends AppSettings {
  updateSettings: (updates: Partial<AppSettings>) => void;
  resetSettings: () => void;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  language: 'en',
  autoSave: true,
  autoSaveInterval: 30,
  showGrid: false,
  snapToGrid: false,
  gridSize: 20,
  undoLimit: 50,
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      updateSettings: (updates) => set(s => ({ ...s, ...updates })),
      resetSettings: () => set(DEFAULT_SETTINGS),
    }),
    { name: 'cribble-settings' }
  )
);
