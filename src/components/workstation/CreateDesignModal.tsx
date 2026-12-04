'use client';

import React, { useEffect, useRef, useState } from 'react';
import { DIMENSION_PRESETS, DimensionPreset } from './dimensions';
import { StudioId } from './types';

export type ModalCategory =
  | 'for-you'
  | 'presentations'
  | 'social'
  | 'photo'
  | 'videos'
  | 'printables'
  | 'whiteboards'
  | 'screens'
  | 'custom'
  | 'upload';

interface CreateDesignModalProps {
  open: boolean;
  initialCategory?: ModalCategory;
  onClose: () => void;
  onSelect: (studio: StudioId, preset?: DimensionPreset) => void;
  onUploadMedia?: (file: File, targetStudio: 'photo' | 'video' | 'design') => void;
}

const SIDEBAR_ITEMS: Array<{ id: ModalCategory; label: string; icon: string }> = [
  { id: 'for-you', label: 'For you', icon: 'auto_awesome' },
  { id: 'presentations', label: 'Presentations', icon: 'co_present' },
  { id: 'social', label: 'Social media', icon: 'favorite' },
  { id: 'photo', label: 'Photo editor', icon: 'photo_camera' },
  { id: 'videos', label: 'Videos', icon: 'videocam' },
  { id: 'printables', label: 'Printables', icon: 'print' },
  { id: 'whiteboards', label: 'Whiteboards', icon: 'dashboard' },
  { id: 'screens', label: 'Screens & Devices', icon: 'devices' },
  { id: 'custom', label: 'Custom size', icon: 'aspect_ratio' },
  { id: 'upload', label: 'Upload', icon: 'cloud_upload' },
];

export const CreateDesignModal: React.FC<CreateDesignModalProps> = ({
  open,
  initialCategory = 'for-you',
  onClose,
  onSelect,
  onUploadMedia,
}) => {
  const [category, setCategory] = useState<ModalCategory>(initialCategory);

  useEffect(() => {
    if (open) {
      setCategory(initialCategory);
    }
  }, [open, initialCategory]);
  const [search, setSearch] = useState('');
  const [customW, setCustomW] = useState(1920);
  const [customH, setCustomH] = useState(1080);
  const [customStudio, setCustomStudio] = useState<'design' | 'photo' | 'video'>('design');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadTarget, setUploadTarget] = useState<'photo' | 'video' | 'design'>('photo');

  if (!open) return null;

  const getPresetsForCategory = (): Array<{ preset: DimensionPreset; studio: StudioId }> => {
    const q = search.trim().toLowerCase();
    const all = DIMENSION_PRESETS.map((preset) => {
      const studio: StudioId =
        preset.category === 'video'
          ? 'video'
          : preset.category === 'print' && category === 'photo'
          ? 'photo'
          : 'design';
      return { preset, studio };
    });

    if (q) {
      return all.filter(
        ({ preset }) =>
          preset.label.toLowerCase().includes(q) ||
          preset.subtitle.toLowerCase().includes(q) ||
          preset.category.toLowerCase().includes(q)
      );
    }

    switch (category) {
      case 'videos':
        return all
          .filter(({ preset }) => preset.category === 'video' || preset.category === 'screen')
          .map(({ preset }) => ({ preset, studio: 'video' as StudioId }));
      case 'printables':
        return all
          .filter(({ preset }) => preset.category === 'print')
          .map(({ preset }) => ({ preset, studio: 'design' as StudioId }));
      case 'photo':
        return all
          .filter(({ preset }) => preset.category === 'print' || preset.category === 'social')
          .map(({ preset }) => ({ preset, studio: 'photo' as StudioId }));
      case 'screens':
        return all
          .filter(({ preset }) => preset.category === 'screen')
          .map(({ preset }) => ({ preset, studio: 'design' as StudioId }));
      case 'presentations':
        return all
          .filter(({ preset }) => preset.id === 'deck-1280' || preset.id === 'landscape-1080p' || preset.id === 'huge-screen-4k')
          .map(({ preset }) => ({ preset, studio: 'design' as StudioId }));
      case 'social':
        return all
          .filter(({ preset }) => preset.category === 'social' || preset.id === 'portrait-reel')
          .map(({ preset }) => ({ preset, studio: 'design' as StudioId }));
      case 'whiteboards':
        return [
          {
            preset: {
              id: 'whiteboard-main',
              label: 'Whiteboard',
              category: 'screen',
              width: 2560,
              height: 1440,
              subtitle: '2560 × 1440 · Infinite Ideation',
              icon: 'dashboard',
            },
            studio: 'design',
          },
          {
            preset: {
              id: 'whiteboard-flow',
              label: 'Flowchart Whiteboard',
              category: 'screen',
              width: 1920,
              height: 1080,
              subtitle: '1920 × 1080 · Systems & Flows',
              icon: 'account_tree',
            },
            studio: 'design',
          },
        ];
      default:
        return all;
    }
  };

  const items = getPresetsForCategory();

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-gutter-lg"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl h-[82vh] rounded-xl bg-surface-container-low border border-outline-variant shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Modal Header */}
        <header className="px-gutter-xl py-gutter-md border-b border-outline-variant flex items-center justify-between gap-gutter-lg shrink-0">
          <h2 className="font-headline text-headline-lg text-on-surface whitespace-nowrap">
            Create a design
          </h2>

          <div className="flex-1 max-w-xl relative">
            <span
              className="material-symbols-outlined text-[18px] text-outline absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="What would you like to create? (e.g. A4, Reel, 4K, Poster)"
              className="w-full h-10 pl-10 pr-4 rounded-full bg-surface-container-lowest border border-outline-variant font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          <button
            type="button"
            aria-label="Close Create Modal"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface-variant flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </header>

        {/* Body: Left Categories + Right Grid */}
        <div className="flex-1 grid grid-cols-[220px_1fr] min-h-0">
          {/* Left Category Sidebar */}
          <aside className="bg-surface-container-lowest border-r border-outline-variant p-gutter-md flex flex-col gap-1 overflow-y-auto">
            {SIDEBAR_ITEMS.map((item) => {
              const active = category === item.id && !search;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCategory(item.id);
                    setSearch('');
                  }}
                  className={`flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md font-label text-label-lg text-left cursor-pointer transition-colors ${
                    active
                      ? 'bg-primary/15 text-primary border border-primary/40'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Right Content */}
          <div className="p-gutter-xl overflow-y-auto bg-surface-container-low">
            {category === 'custom' && !search ? (
              <div className="max-w-lg flex flex-col gap-gutter-lg">
                <div>
                  <h3 className="font-headline text-headline-md text-on-surface">Custom size</h3>
                  <p className="font-body text-body-sm text-on-surface-variant mt-1">
                    Enter exact pixel dimensions and choose which studio to open.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-gutter-md">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface-variant">Width (px)</span>
                    <input
                      type="number"
                      min={100}
                      max={10000}
                      value={customW}
                      onChange={(e) => setCustomW(Math.max(100, Number(e.target.value) || 100))}
                      className="h-10 px-3 rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface-variant">Height (px)</span>
                    <input
                      type="number"
                      min={100}
                      max={10000}
                      value={customH}
                      onChange={(e) => setCustomH(Math.max(100, Number(e.target.value) || 100))}
                      className="h-10 px-3 rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface focus:border-primary focus:outline-none"
                    />
                  </label>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-md text-on-surface-variant">Target Studio</span>
                  <div className="grid grid-cols-3 gap-gutter-sm">
                    {(['design', 'photo', 'video'] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setCustomStudio(s)}
                        className={`py-2 rounded border font-label text-label-lg capitalize cursor-pointer ${
                          customStudio === s
                            ? 'bg-primary/15 border-primary text-primary'
                            : 'bg-surface-container border-outline-variant text-on-surface-variant'
                        }`}
                      >
                        {s} Studio
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelect(customStudio, {
                      id: 'custom',
                      label: `Custom (${customW}×${customH})`,
                      category: 'screen',
                      width: customW,
                      height: customH,
                      subtitle: `${customW} × ${customH} px`,
                      icon: 'aspect_ratio',
                    });
                    onClose();
                  }}
                  className="h-10 rounded bg-primary text-on-primary font-label text-label-lg cursor-pointer hover:bg-primary-container"
                >
                  Create new {customStudio} ({customW} × {customH})
                </button>
              </div>
            ) : category === 'upload' && !search ? (
              <div className="max-w-lg flex flex-col gap-gutter-lg">
                <div>
                  <h3 className="font-headline text-headline-md text-on-surface">Upload media</h3>
                  <p className="font-body text-body-sm text-on-surface-variant mt-1">
                    Import a real photo or video file directly into an editor.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-gutter-sm">
                  {(
                    [
                      { id: 'photo', label: 'Photo Studio', accept: 'image/*' },
                      { id: 'video', label: 'Video Studio', accept: 'video/*,image/*' },
                      { id: 'design', label: 'Design Canvas', accept: 'image/*' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setUploadTarget(opt.id);
                        fileInputRef.current?.click();
                      }}
                      className="p-gutter-md rounded-lg bg-surface-container border border-outline-variant hover:border-primary flex flex-col items-center gap-2 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[24px] text-primary">
                        cloud_upload
                      </span>
                      <span className="font-label text-label-lg text-on-surface">{opt.label}</span>
                    </button>
                  ))}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file && onUploadMedia) {
                      onUploadMedia(file, uploadTarget);
                      onClose();
                    }
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-md">
                <h3 className="font-headline text-headline-md text-on-surface capitalize">
                  {search ? `Results for "${search}"` : SIDEBAR_ITEMS.find((s) => s.id === category)?.label}
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-gutter-md">
                  {items.map(({ preset, studio }) => (
                    <button
                      key={`${studio}-${preset.id}`}
                      type="button"
                      onClick={() => {
                        onSelect(studio, preset);
                        onClose();
                      }}
                      className="text-left rounded-lg bg-surface-container border border-outline-variant hover:border-primary p-gutter-md flex flex-col gap-gutter-sm cursor-pointer transition-colors group"
                    >
                      <div className="h-20 rounded bg-surface-container-lowest border border-outline-variant flex items-center justify-center group-hover:border-primary/50">
                        <span
                          className="material-symbols-outlined text-[32px] text-primary"
                          aria-hidden="true"
                        >
                          {preset.icon}
                        </span>
                      </div>
                      <div>
                        <div className="font-title text-title-sm text-on-surface truncate">
                          {preset.label}
                        </div>
                        <div className="font-mono text-mono-sm text-outline truncate">
                          {preset.subtitle}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
