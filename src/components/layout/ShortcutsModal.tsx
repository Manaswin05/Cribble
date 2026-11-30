/* ═══════════════════════════════════════════════════════════════════
   ShortcutsModal — Universal Usability & Memory Load Reduction
   Displays keyboard shortcuts + Shneiderman's 8 Golden Rules status.
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React from 'react';
import { Keyboard, ShieldCheck } from 'lucide-react';
import { Modal } from '@/components/ui';

const SHORTCUT_LIST = [
  { keys: 'Ctrl + Z', action: 'Undo last edit' },
  { keys: 'Ctrl + Shift + Z', action: 'Redo edit' },
  { keys: 'Ctrl + C / V / X', action: 'Copy / Paste / Cut selected' },
  { keys: 'Delete / Backspace', action: 'Delete selected elements' },
  { keys: 'Ctrl + A', action: 'Select all unlocked layers' },
  { keys: 'Shift + Click', action: 'Multi-select elements' },
  { keys: 'Double Click Text', action: 'Edit text inline on canvas' },
  { keys: 'Space + Drag', action: 'Pan around canvas' },
  { keys: 'Ctrl + / - / 0', action: 'Zoom in / out / reset 100%' },
  { keys: 'Escape', action: 'Deselect all' },
];

const HCI_RULES = [
  'Consistency across Canvas, Photo, Video & Audio studios',
  'Universal usability via keyboard shortcuts & ARIA labels',
  'Informative feedback with live status bar & toasts',
  'Dialog closure for Export, Crop & New Project flows',
  'Error prevention via lock guards & confirmation prompts',
  'Easy reversal with 50-step non-destructive Undo/Redo',
  'User control with BYOK AI, custom grids & workspace settings',
  'Reduced memory load via icon-annotated inspector controls',
];

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard Shortcuts & HCI Principles" className="max-w-xl">
      <div className="space-y-5">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-surface-800/50 flex items-center gap-1.5 mb-2.5">
            <Keyboard className="w-3.5 h-3.5 text-brand-500" /> Canvas & Studio Shortcuts
          </h4>
          <div className="divide-y divide-surface-100 border border-surface-200 rounded-xl overflow-hidden">
            {SHORTCUT_LIST.map(s => (
              <div key={s.keys} className="flex items-center justify-between px-3 py-2 text-xs bg-white">
                <span className="text-surface-800/80">{s.action}</span>
                <kbd className="px-2 py-0.5 font-mono text-[11px] bg-surface-100 border border-surface-200 rounded text-surface-900">
                  {s.keys}
                </kbd>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-surface-800/50 flex items-center gap-1.5 mb-2.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Shneiderman&apos;s 8 Golden Rules Active
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {HCI_RULES.map((rule, i) => (
              <div key={i} className="p-2 rounded-lg bg-surface-50 border border-surface-200/70 text-[11px] text-surface-800/75 flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center shrink-0 text-[10px]">
                  {i + 1}
                </span>
                <span>{rule}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
