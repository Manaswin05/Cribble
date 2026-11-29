/* ═══════════════════════════════════════════════════════════════════
   Settings Page — Light/Dark Theme, General, AI Providers (BYOK),
   Blockchain & Web3, Decentralization Customizer, and HCI Controls
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useState } from 'react';
import {
  Sliders, ShieldCheck, Info, RotateCcw, Sparkles, Blocks, Wallet, Sun, Moon, Monitor
} from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button, Input, Tabs } from '@/components/ui';
import { useSettingsStore } from '@/stores/settings-store';
import { AIProviderSetup } from '@/features/ai/AIProviderSetup';
import { WalletConnect } from '@/features/blockchain/WalletConnect';
import { SubscriptionPanel } from '@/features/blockchain/SubscriptionPanel';
import { DAOGovernancePanel } from '@/features/blockchain/DAOGovernancePanel';
import { DecentralizationCustomizer } from '@/features/customization/DecentralizationCustomizer';
import { APP_VERSION } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const THEME_CARDS: { id: 'light' | 'dark' | 'system'; label: string; desc: string; icon: React.ReactNode }[] = [
  { id: 'light', label: 'Light Mode', desc: 'Crisp studio daylight palette', icon: <Sun className="w-5 h-5 text-amber-500" /> },
  { id: 'dark', label: 'Dark Mode', desc: 'High-contrast obsidian workspace', icon: <Moon className="w-5 h-5 text-brand-400" /> },
  { id: 'system', label: 'System Sync', desc: 'Match OS light/dark setting', icon: <Monitor className="w-5 h-5 text-cyan-500" /> },
];

export default function SettingsPage() {
  const settings = useSettingsStore();
  const [activeTab, setActiveTab] = useState('general');

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0D14] text-slate-900 dark:text-white flex flex-col transition-colors">
      <Header />

      <main className="max-w-6xl w-full mx-auto px-6 sm:px-8 py-10 space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold">Studio Settings & Freedom Hub</h1>
          <p className="text-sm text-slate-600 dark:text-white/60 mt-1">
            Switch between Light & Dark mode, configure your own AI keys, connect Web3 wallets, and customize internal modules.
          </p>
        </div>

        <Tabs
          active={activeTab}
          onChange={setActiveTab}
          className="w-fit flex-wrap"
          tabs={[
            { id: 'general', label: 'Appearance & Workspace', icon: <Sliders className="w-4 h-4" /> },
            { id: 'ai', label: 'AI Providers (BYOK)', icon: <Sparkles className="w-4 h-4" /> },
            { id: 'blockchain', label: 'Blockchain & Web3', icon: <Wallet className="w-4 h-4" /> },
            { id: 'decentralize', label: 'Freedom Customizer', icon: <Blocks className="w-4 h-4" /> },
            { id: 'hci', label: '8 HCI Rules', icon: <ShieldCheck className="w-4 h-4" /> },
            { id: 'about', label: 'About', icon: <Info className="w-4 h-4" /> },
          ]}
        />

        {activeTab === 'general' && (
          <div className="p-6 rounded-2xl bg-white dark:bg-surface-900 border border-slate-200 dark:border-white/10 space-y-6 shadow-sm">
            {/* Visual Theme Switcher Cards */}
            <div className="space-y-3">
              <h2 className="text-sm font-bold">Interface Theme (Light / Dark Mode)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {THEME_CARDS.map(card => {
                  const selected = settings.theme === card.id;
                  return (
                    <button
                      key={card.id}
                      onClick={() => {
                        settings.updateSettings({ theme: card.id });
                        toast.success(`Theme set to ${card.label}`);
                      }}
                      className={cn(
                        'p-4 rounded-xl border text-left transition-all flex items-center gap-3',
                        selected
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/20 ring-2 ring-brand-500/20'
                          : 'border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/25 bg-slate-50 dark:bg-surface-950/60'
                      )}
                    >
                      <div className="w-10 h-10 rounded-xl bg-white dark:bg-surface-900 border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0">
                        {card.icon}
                      </div>
                      <div>
                        <div className="text-sm font-bold">{card.label}</div>
                        <div className="text-xs text-slate-500 dark:text-white/55">{card.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-white/10">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-surface-950/60 border border-slate-200 dark:border-white/10">
                <Input
                  label="Grid Size (px)"
                  type="number"
                  min={4}
                  max={100}
                  value={settings.gridSize}
                  onChange={(e) => settings.updateSettings({ gridSize: Number(e.target.value) || 20 })}
                />
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-surface-950/60 border border-slate-200 dark:border-white/10">
                <Input
                  label="Undo History Limit"
                  type="number"
                  min={10}
                  max={200}
                  value={settings.undoLimit}
                  onChange={(e) => settings.updateSettings({ undoLimit: Number(e.target.value) || 50 })}
                />
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-surface-950/60 border border-slate-200 dark:border-white/10 flex items-center justify-between sm:col-span-2">
                <div>
                  <div className="text-sm font-semibold">Auto-Save Workspace</div>
                  <div className="text-xs text-slate-500 dark:text-white/60">Every {settings.autoSaveInterval}s locally</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoSave}
                  onChange={(e) => settings.updateSettings({ autoSave: e.target.checked })}
                  className="w-4 h-4 accent-brand-500"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  settings.resetSettings();
                  toast.info('Settings restored to defaults');
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
              </Button>
            </div>
          </div>
        )}

        {activeTab === 'ai' && <AIProviderSetup />}

        {activeTab === 'blockchain' && (
          <div className="space-y-6">
            <WalletConnect />
            <SubscriptionPanel />
            <DAOGovernancePanel />
          </div>
        )}

        {activeTab === 'decentralize' && <DecentralizationCustomizer />}

        {activeTab === 'hci' && (
          <div className="p-6 rounded-2xl bg-white dark:bg-surface-900 border border-slate-200 dark:border-white/10 space-y-3 shadow-sm">
            <h2 className="text-base font-bold">8 Golden Rules of Interface Design (Ben Shneiderman)</h2>
            <p className="text-xs text-slate-600 dark:text-white/65">Cribble 2.0 is architected directly around all eight principles:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              {[
                ['1. Strive for Consistency', 'Unified studio header, left tool rail, and right icon-driven Properties Inspector across Canvas, Photo, Video, and Audio.'],
                ['2. Seek Universal Usability', 'Full keyboard shortcuts (Ctrl+Z/C/V/A, tool hotkeys), ARIA attributes, Light/Dark themes, and tooltips.'],
                ['3. Offer Informative Feedback', 'Live bottom StatusBar, interactive alignment snap lines, hover outlines, and Sonner toast alerts.'],
                ['4. Design Dialogs for Closure', 'Clear New Project wizard, Crop Apply/Clear flow, and Export format completion confirmations.'],
                ['5. Prevent Errors', 'Locked-layer protection, bounds clamping, and ConfirmDialog modals before destructive clears or deletes.'],
                ['6. Permit Easy Reversal', '50-step Undo/Redo history across Canvas and Photo studios plus individual adjustment reset buttons.'],
                ['7. Keep Users in Control', 'Bring-your-own API keys, Light/Dark preference, customizable grid/snap, and freedom-of-choice customization.'],
                ['8. Reduce Short-Term Memory Load', 'Icon-labeled X/Y/W/H/Opacity/Radius controls, visual filter thumbnails, and instant shortcut reference modal.'],
              ].map(([title, body]) => (
                <div key={title} className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                  <div className="font-semibold text-brand-600 dark:text-brand-300">{title}</div>
                  <div className="text-slate-600 dark:text-white/65 mt-1 leading-relaxed">{body}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'about' && (
          <div className="p-6 rounded-2xl bg-white dark:bg-surface-900 border border-slate-200 dark:border-white/10 space-y-2 shadow-sm">
            <h2 className="text-lg font-bold">Cribble Creative Suite v{APP_VERSION}</h2>
            <p className="text-xs text-slate-600 dark:text-white/65">
              Built with Next.js 15, React 19, Three.js, Zustand, Tailwind CSS v4, Express/MongoDB, Python/FastAPI/CrewAI, and Solidity Web3.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
