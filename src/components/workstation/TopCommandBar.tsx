'use client';

import React, { useState } from 'react';
import { StudioId } from './types';

interface TopCommandBarProps {
  activeStudio: StudioId;
  onSelectStudio: (studio: StudioId) => void;
  onOpenAiCrew: () => void;
  onPrimaryAction: () => void;
  walletAddress: string;
  walletConnected: boolean;
  onToggleWallet: () => void;
  designSaved: boolean;
  photoFileName?: string;
  isExporting?: boolean;
}

const STUDIO_META: Record<
  StudioId,
  { fileName?: string; badge?: string; badgeTone?: 'primary' | 'secondary'; subtitle?: string; primaryLabel: string; primaryIcon: string }
> = {
  design: {
    fileName: 'Q4_Launch_Deck.crb',
    badge: 'Saved',
    badgeTone: 'primary',
    primaryLabel: 'Export',
    primaryIcon: 'download',
  },
  photo: {
    fileName: 'Pavilion_RAW_04.dng',
    badge: 'Non-Destructive',
    badgeTone: 'primary',
    primaryLabel: 'Export PNG',
    primaryIcon: 'download',
  },
  video: {
    fileName: 'Tokyo_Reel_Cut02.mp4',
    badge: '60 FPS',
    badgeTone: 'secondary',
    primaryLabel: 'Export WebM',
    primaryIcon: 'movie',
  },
  audio: {
    fileName: 'Synth_Pulse_Master.wav',
    badge: '48kHz · 24-bit',
    badgeTone: 'primary',
    primaryLabel: 'Export WAV',
    primaryIcon: 'audio_file',
  },
  settings: {
    subtitle: 'Settings · AI & Freedom Customizer',
    primaryLabel: 'Save Manifest',
    primaryIcon: 'save',
  },
};

export const TopCommandBar: React.FC<TopCommandBarProps> = ({
  activeStudio,
  onSelectStudio,
  onOpenAiCrew,
  onPrimaryAction,
  walletAddress,
  walletConnected,
  onToggleWallet,
  designSaved,
  photoFileName,
  isExporting,
}) => {
  const [copiedWallet, setCopiedWallet] = useState(false);
  const meta = STUDIO_META[activeStudio];

  const handleWalletClick = () => {
    onToggleWallet();
    if (navigator.clipboard && walletConnected) {
      navigator.clipboard.writeText('0x71C98B4F22A19E08D4C2119A4').catch(() => {});
      setCopiedWallet(true);
      setTimeout(() => setCopiedWallet(false), 1500);
    }
  };

  const tabs: Array<{ id: StudioId; label: string; icon: string }> = [
    { id: 'design', label: 'Design', icon: 'polyline' },
    { id: 'photo', label: 'Photo', icon: 'photo_filter' },
    { id: 'video', label: 'Video', icon: 'movie_edit' },
    { id: 'audio', label: 'Audio', icon: 'graphic_eq' },
  ];

  const displayBadge = activeStudio === 'design' ? (designSaved ? 'Saved' : 'Edited') : meta.badge;
  const displayFileName = activeStudio === 'photo' && photoFileName ? photoFileName : meta.fileName;

  return (
    <header className="h-[52px] shrink-0 bg-surface-container-low border-b border-outline-variant px-gutter-lg flex items-center justify-between gap-gutter-md z-30">
      {/* Left Brand & Active File */}
      <div className="flex items-center gap-gutter-md min-w-0">
        <button
          type="button"
          onClick={() => onSelectStudio('design')}
          className="flex items-center gap-gutter-sm shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-primary rounded-sm"
        >
          <div className="w-7 h-7 rounded-sm bg-primary text-on-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              deployed_code
            </span>
          </div>
          <span className="font-headline text-headline-md text-on-surface tracking-tight whitespace-nowrap">
            Cribble 2.0
          </span>
        </button>

        <span className="text-outline-variant shrink-0 hidden sm:inline">|</span>

        {meta.subtitle ? (
          <span className="font-mono text-mono-sm text-on-surface-variant truncate hidden md:inline">
            {meta.subtitle}
          </span>
        ) : (
          <div className="hidden md:flex items-center gap-gutter-xs min-w-0">
            <span className="font-mono text-mono-sm text-on-surface-variant truncate max-w-[180px]">
              {displayFileName}
            </span>
            {displayBadge && (
              <span
                className={`px-gutter-xs py-0.5 rounded-sm bg-surface-container-high font-mono text-mono-sm whitespace-nowrap shrink-0 ${
                  meta.badgeTone === 'secondary' ? 'text-secondary' : 'text-primary'
                }`}
              >
                {displayBadge}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Center Studio Switcher */}
      <nav aria-label="Creative Studios" className="shrink-0">
        <div
          role="tablist"
          aria-label="Creative Studios"
          className="inline-flex items-center gap-gutter-xs p-gutter-xs rounded bg-surface-container-lowest border border-outline-variant"
        >
          {tabs.map((tab) => {
            const isSelected = activeStudio === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectStudio(tab.id)}
                className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-sm font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change cursor-pointer ${
                  isSelected
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {tab.icon}
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Right Global AI, Web3, Settings & Export */}
      <div className="flex items-center gap-gutter-sm shrink-0">
        <button
          type="button"
          onClick={onOpenAiCrew}
          className="inline-flex items-center justify-center gap-gutter-xs h-8 px-gutter-md rounded bg-surface-container-high text-on-surface border border-outline-variant font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change hover:border-primary hover:text-primary cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
            auto_awesome
          </span>
          <span>AI Crew</span>
        </button>

        <button
          type="button"
          onClick={handleWalletClick}
          title={walletConnected ? 'Click to toggle or copy address' : 'Connect Web3 Wallet'}
          className={`hidden sm:inline-flex items-center gap-gutter-xs h-8 px-gutter-sm rounded bg-surface-container-lowest border font-mono text-mono-sm whitespace-nowrap shrink-0 transition-colors duration-state-change cursor-pointer ${
            walletConnected
              ? 'border-outline-variant text-on-surface-variant hover:border-primary hover:text-on-surface'
              : 'border-secondary/50 text-secondary hover:border-secondary'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${walletConnected ? 'bg-primary' : 'bg-outline'}`} />
          <span>{copiedWallet ? 'Copied' : walletConnected ? walletAddress : 'Connect'}</span>
        </button>

        <button
          type="button"
          aria-label="Settings and Freedom Customizer"
          aria-pressed={activeStudio === 'settings'}
          onClick={() => onSelectStudio(activeStudio === 'settings' ? 'design' : 'settings')}
          className={`inline-flex items-center justify-center w-8 h-8 rounded-sm border transition-colors duration-state-change cursor-pointer shrink-0 ${
            activeStudio === 'settings'
              ? 'bg-primary/15 text-primary border-primary'
              : 'bg-surface-container text-on-surface-variant border-outline-variant hover:bg-surface-container-high hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            settings
          </span>
        </button>

        <button
          type="button"
          disabled={isExporting}
          onClick={onPrimaryAction}
          className="inline-flex items-center justify-center gap-gutter-xs h-8 px-gutter-md rounded bg-primary text-on-primary font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change hover:bg-primary-container cursor-pointer disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {isExporting ? 'hourglass_top' : meta.primaryIcon}
          </span>
          <span>{isExporting ? 'Rendering…' : meta.primaryLabel}</span>
        </button>
      </div>
    </header>
  );
};
