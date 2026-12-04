'use client';

import React from 'react';
import { StudioId } from './types';

interface PreviewModalProps {
  open: boolean;
  onClose: () => void;
  studio: StudioId;
  previewImageUrl: string | null;
  dimensionsLabel: string;
  onExport: () => void;
}

export const PreviewModal: React.FC<PreviewModalProps> = ({
  open,
  onClose,
  studio,
  previewImageUrl,
  dimensionsLabel,
  onExport,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-gutter-xl print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-lg bg-surface-container-low border border-outline-variant shadow-2xl flex flex-col overflow-hidden print:border-none print:shadow-none"
      >
        <header className="h-[52px] px-gutter-lg border-b border-outline-variant flex items-center justify-between print:hidden">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
              visibility
            </span>
            <h2 className="font-headline text-headline-md text-on-surface">
              Final Product Preview · {studio.toUpperCase()}
            </h2>
            <span className="px-gutter-sm py-0.5 rounded-sm bg-surface-container-high font-mono text-mono-sm text-primary">
              {dimensionsLabel}
            </span>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-gutter-xs h-8 px-gutter-md rounded bg-surface-container-high text-on-surface border border-outline-variant font-label text-label-lg hover:border-primary cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                print
              </span>
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={onExport}
              className="inline-flex items-center gap-gutter-xs h-8 px-gutter-md rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                download
              </span>
              <span>Export</span>
            </button>

            <button
              type="button"
              aria-label="Close Preview"
              onClick={onClose}
              className="w-8 h-8 rounded-sm hover:bg-surface-container-high text-on-surface-variant flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        </header>

        <div className="p-gutter-xl bg-surface-container-lowest flex items-center justify-center min-h-[380px] max-h-[75vh] overflow-auto print:bg-white">
          {previewImageUrl ? (
            <img
              src={previewImageUrl}
              alt="Final product preview"
              className="max-w-full max-h-[65vh] rounded border border-outline-variant shadow-lg object-contain print:border-none print:shadow-none"
            />
          ) : (
            <div className="flex flex-col items-center gap-gutter-sm text-center p-gutter-xl">
              <span className="material-symbols-outlined text-[42px] text-primary" aria-hidden="true">
                {studio === 'video' ? 'movie' : 'graphic_eq'}
              </span>
              <h3 className="font-headline text-headline-md text-on-surface">
                {studio === 'video' ? 'Video Timeline Ready to Render' : '24-Bit Audio Master Ready'}
              </h3>
              <p className="font-body text-body-md text-on-surface-variant max-w-md">
                {studio === 'video'
                  ? `Formatted at ${dimensionsLabel}. Click Export to render a real WebM video file with your clips, transitions, and captions.`
                  : 'Your AI-composed & DSP-processed audio track is ready. Click Export to download the 24-bit WAV file.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
