/* ═══════════════════════════════════════════════════════════════════
   Settings Page — General, AI Providers (BYOK), Blockchain & Web3,
   Decentralization Customizer (Freedom of Choice), and HCI Controls
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useState } from 'react';
import { Sliders, ShieldCheck, Info, RotateCcw, Sparkles, Blocks, Wallet } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button, Input, Select, Tabs } from '@/components/ui';
import { useSettingsStore } from '@/stores/settings-store';
import { AIProviderSetup } from '@/features/ai/AIProviderSetup';
import { WalletConnect } from '@/features/blockchain/WalletConnect';
import { SubscriptionPanel } from '@/features/blockchain/SubscriptionPanel';
import { DAOGovernancePanel } from '@/features/blockchain/DAOGovernancePanel';
import { DecentralizationCustomizer } from '@/features/customization/DecentralizationCustomizer';
import { APP_VERSION } from '@/lib/constants';
import { toast } from 'sonner';

export default function SettingsPage() {
  const settings = useSettingsStore();
  const [activeTab, setActiveTab] = useState('ai');

  return (
    <div className="min-h-screen bg-[#0B0D14] text-white flex flex-col">
      <Header />

      <main className="max-w-6xl w-full mx-auto px-6 sm:px-8 py-10 space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold">Studio Settings & Freedom Hub</h1>
          <p className="text-sm text-white/60 mt-1">
            Add your own AI keys, connect Web3 wallets & smart contracts, and customize every internal backend or workspace module.
          </p>
        </div>

        <Tabs
          active={activeTab}
          onChange={setActiveTab}
          className="bg-surface-900 border border-white/10 w-fit flex-wrap"
          tabs={[
            { id: 'ai', label: 'AI Providers (BYOK)', icon: <Sparkles className="w-4 h-4" /> },
            { id: 'blockchain', label: 'Blockchain & Web3', icon: <Wallet className="w-4 h-4" /> },
            { id: 'decentralize', label: 'Freedom Customizer', icon: <Blocks className="w-4 h-4" /> },
            { id: 'general', label: 'Workspace', icon: <Sliders className="w-4 h-4" /> },
            { id: 'hci', label: '8 HCI Rules', icon: <ShieldCheck className="w-4 h-4" /> },
            { id: 'about', label: 'About', icon: <Info className="w-4 h-4" /> },
          ]}
        />

        {activeTab === 'ai' && <AIProviderSetup />}

        {activeTab === 'blockchain' && (
          <div className="space-y-6">
            <WalletConnect />
            <SubscriptionPanel />
            <DAOGovernancePanel />
          </div>
        )}

        {activeTab === 'decentralize' && <DecentralizationCustomizer />}

        {activeTab === 'general' && (
          <div className="p-6 rounded-2xl bg-surface-900 border border-white/10 space-y-5 text-surface-900">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-white">
                <Select
                  label="Workspace Theme"
                  value={settings.theme}
                  options={[
                    { label: 'Studio Dark (Recommended)', value: 'dark' },
                    { label: 'Daylight Light', value: 'light' },
                    { label: 'Follow System', value: 'system' },
                  ]}
                  onChange={(v) => settings.updateSettings({ theme: v as 'dark' | 'light' | 'system' })}
                />
              </div>

              <div className="p-4 rounded-xl bg-white">
                <Input
                  label="Grid Size (px)"
                  type="number"
                  min={4}
                  max={100}
                  value={settings.gridSize}
                  onChange={(e) => settings.updateSettings({ gridSize: Number(e.target.value) || 20 })}
                />
              </div>

              <div className="p-4 rounded-xl bg-white">
                <Input
                  label="Undo History Limit"
                  type="number"
                  min={10}
                  max={200}
                  value={settings.undoLimit}
                  onChange={(e) => settings.updateSettings({ undoLimit: Number(e.target.value) || 50 })}
                />
              </div>

              <div className="p-4 rounded-xl bg-white flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">Auto-Save Workspace</div>
                  <div className="text-xs text-surface-800/60">Every {settings.autoSaveInterval}s locally</div>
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

        {activeTab === 'hci' && (
          <div className="p-6 rounded-2xl bg-surface-900 border border-white/10 space-y-3">
            <h2 className="text-base font-bold">8 Golden Rules of Interface Design (Ben Shneiderman)</h2>
            <p className="text-xs text-white/65">Cribble 2.0 is architected directly around all eight principles:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              {[
                ['1. Strive for Consistency', 'Unified studio header, left tool rail, and right icon-driven Properties Inspector across Canvas, Photo, Video, and Audio.'],
                ['2. Seek Universal Usability', 'Full keyboard shortcuts (Ctrl+Z/C/V/A, tool hotkeys), ARIA attributes, and tooltips with key hints.'],
                ['3. Offer Informative Feedback', 'Live bottom StatusBar, interactive alignment snap lines, hover outlines, and Sonner toast alerts.'],
                ['4. Design Dialogs for Closure', 'Clear New Project wizard, Crop Apply/Clear flow, and Export format completion confirmations.'],
                ['5. Prevent Errors', 'Locked-layer protection, bounds clamping, and ConfirmDialog modals before destructive clears or deletes.'],
                ['6. Permit Easy Reversal', '50-step Undo/Redo history across Canvas and Photo studios plus individual adjustment reset buttons.'],
                ['7. Keep Users in Control', 'Bring-your-own API keys, customizable grid/snap, manual overrides, and freedom-of-choice customization.'],
                ['8. Reduce Short-Term Memory Load', 'Icon-labeled X/Y/W/H/Opacity/Radius controls, visual filter thumbnails, and instant shortcut reference modal.'],
              ].map(([title, body]) => (
                <div key={title} className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="font-semibold text-brand-300">{title}</div>
                  <div className="text-white/65 mt-1 leading-relaxed">{body}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'about' && (
          <div className="p-6 rounded-2xl bg-surface-900 border border-white/10 space-y-2">
            <h2 className="text-lg font-bold">Cribble Creative Suite v{APP_VERSION}</h2>
            <p className="text-xs text-white/65">
              Built with Next.js 15, React 19, Three.js, Zustand, Tailwind CSS v4, Express/MongoDB, Python/FastAPI/CrewAI, and Solidity Web3.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
