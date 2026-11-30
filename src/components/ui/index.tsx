/* ═══════════════════════════════════════════════════════════════════
   Design System — Reusable UI primitives
   Button, Input, Slider, ColorPicker, Modal, Tooltip, Select, Tabs
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { forwardRef, useState, useRef, useEffect, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

/* ── Button ──────────────────────────────────────────────────────── */
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700 shadow-sm',
  secondary: 'bg-surface-100 dark:bg-white/10 text-surface-900 dark:text-white hover:bg-surface-200 dark:hover:bg-white/15 active:bg-surface-300',
  ghost: 'text-surface-800 dark:text-white/80 hover:bg-surface-100 dark:hover:bg-white/10 active:bg-surface-200',
  danger: 'bg-error text-white hover:bg-red-600 active:bg-red-700',
  outline: 'border border-surface-300 dark:border-white/20 text-surface-800 dark:text-white hover:bg-surface-50 dark:hover:bg-white/10 active:bg-surface-100',
};

const sizeClasses: Record<ButtonSize, string> = {
  xs: 'h-6 px-2 text-xs rounded',
  sm: 'h-8 px-3 text-sm rounded-lg',
  md: 'h-10 px-4 text-sm rounded-lg',
  lg: 'h-12 px-6 text-base rounded-xl',
  icon: 'h-9 w-9 rounded-lg flex items-center justify-center',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', icon, loading, children, className, disabled, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-all duration-150',
        'disabled:opacity-50 disabled:pointer-events-none',
        'focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2',
        variantClasses[variant], sizeClasses[size], className
      )}
      {...props}
    >
      {loading ? <span className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" /> : icon}
      {children}
    </button>
  )
);
Button.displayName = 'Button';

/* ── Input ───────────────────────────────────────────────────────── */
interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: ReactNode;
  error?: string;
  suffix?: string;
}

export const Input = forwardRef<HTMLInputElement, InputFieldProps>(
  ({ label, icon, error, suffix, className, ...props }, ref) => (
    <div className="flex flex-col gap-1">
      {label && <label className="text-xs font-medium text-surface-800/75 dark:text-white/70">{label}</label>}
      <div className="relative flex items-center">
        {icon && <span className="absolute left-2.5 text-surface-800/45 dark:text-white/45">{icon}</span>}
        <input
          ref={ref}
          className={cn(
            'w-full h-8 px-3 text-sm bg-surface-100 dark:bg-surface-950 border border-surface-200 dark:border-white/15 rounded-lg text-surface-900 dark:text-white',
            'focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent',
            'placeholder:text-surface-800/35 dark:placeholder:text-white/30 transition-all',
            icon && 'pl-8', suffix && 'pr-8', error && 'border-error',
            className
          )}
          {...props}
        />
        {suffix && <span className="absolute right-2.5 text-xs text-surface-800/45 dark:text-white/45">{suffix}</span>}
      </div>
      {error && <p className="text-xs text-error">{error}</p>}
    </div>
  )
);
Input.displayName = 'Input';

/* ── Slider ──────────────────────────────────────────────────────── */
interface SliderProps {
  label?: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  onCommit?: () => void;
  icon?: ReactNode;
  suffix?: string;
}

export function Slider({ label, value, min = 0, max = 100, step = 1, onChange, onCommit, icon, suffix }: SliderProps) {
  const pct = max === min ? 0 : ((value - min) / (max - min)) * 100;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-surface-800/75 dark:text-white/70 flex items-center gap-1.5">
            {icon && <span className="text-surface-800/45 dark:text-white/45">{icon}</span>}
            {label}
          </span>
          <span className="text-xs text-surface-800/55 dark:text-white/55 tabular-nums">{value}{suffix}</span>
        </div>
      )}
      <input
        type="range"
        min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-brand-500"
        style={{
          background: `linear-gradient(to right, #6C5CE7 ${pct}%, #E4E4E7 ${pct}%)`,
        }}
      />
    </div>
  );
}

/* ── ColorPicker ─────────────────────────────────────────────────── */
interface ColorPickerProps {
  label?: string;
  value: string;
  onChange: (color: string) => void;
  presets?: string[];
  icon?: ReactNode;
}

const defaultPresets = ['#6C5CE7', '#FD79A8', '#E17055', '#FDCB6E', '#00CEC9', '#55EFC4', '#74B9FF', '#2D3436', '#636E72', '#DFE6E9', '#FFFFFF', 'transparent'];

export function ColorPicker({ label, value, onChange, presets = defaultPresets, icon }: ColorPickerProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <span className="text-xs font-medium text-surface-800/75 dark:text-white/70 flex items-center gap-1.5">
          {icon && <span className="text-surface-800/45 dark:text-white/45">{icon}</span>}
          {label}
        </span>
      )}
      <div className="flex items-center gap-2">
        <div className="relative">
          <div
            className="w-8 h-8 rounded-lg border border-surface-200 dark:border-white/15 cursor-pointer shadow-sm"
            style={{ backgroundColor: value === 'transparent' ? undefined : value }}
          >
            {value === 'transparent' && (
              <div className="w-full h-full rounded-lg canvas-checkerboard" />
            )}
          </div>
          <input
            type="color"
            value={value === 'transparent' ? '#ffffff' : value}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
        </div>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 h-8 px-2 text-xs font-mono bg-surface-100 dark:bg-surface-950 border border-surface-200 dark:border-white/15 rounded-lg text-surface-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
      </div>
      <div className="flex flex-wrap gap-1.5 mt-1">
        {presets.map(c => (
          <button
            key={c}
            onClick={() => onChange(c)}
            className={cn(
              'w-5 h-5 rounded border transition-all',
              value === c ? 'ring-2 ring-brand-400 ring-offset-1 border-brand-400' : 'border-surface-200 hover:scale-110',
              c === 'transparent' && 'canvas-checkerboard'
            )}
            style={{ backgroundColor: c === 'transparent' ? undefined : c }}
          />
        ))}
      </div>
    </div>
  );
}

/* ── Modal ───────────────────────────────────────────────────────── */
interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
}

export function Modal({ open, onClose, title, children, className }: ModalProps) {
  useEffect(() => {
    if (open) {
      const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
      window.addEventListener('keydown', handler);
      return () => window.removeEventListener('keydown', handler);
    }
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4"
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', duration: 0.3 }}
            className={cn('relative bg-white dark:bg-surface-900 text-surface-900 dark:text-white border border-slate-200 dark:border-white/15 rounded-2xl shadow-2xl max-w-lg w-full max-h-[85vh] overflow-hidden', className)}
          >
            {title && (
              <div className="flex items-center justify-between px-6 py-4 border-b border-surface-100 dark:border-white/10">
                <h2 className="text-lg font-semibold">{title}</h2>
                <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-white/10 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className="p-6 overflow-y-auto max-h-[calc(85vh-80px)]">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ── Tooltip ─────────────────────────────────────────────────────── */
interface TooltipProps {
  content: string;
  children: ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  shortcut?: string;
}

export function Tooltip({ content, children, side = 'top', shortcut }: TooltipProps) {
  const [show, setShow] = useState(false);
  const posClass = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  }[side];

  return (
    <div className="relative inline-flex" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.1 }}
            className={cn('absolute z-50 px-2.5 py-1.5 text-xs font-medium text-white bg-surface-900 rounded-lg whitespace-nowrap pointer-events-none shadow-lg', posClass)}
          >
            <span>{content}</span>
            {shortcut && <kbd className="ml-1.5 px-1 py-0.5 text-[10px] bg-white/20 rounded">{shortcut}</kbd>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── Select ──────────────────────────────────────────────────────── */
interface SelectProps {
  label?: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
  icon?: ReactNode;
}

export function Select({ label, value, options, onChange, icon }: SelectProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <span className="text-xs font-medium text-surface-800/75 dark:text-white/70 flex items-center gap-1.5">
          {icon && <span className="text-surface-800/45 dark:text-white/45">{icon}</span>}
          {label}
        </span>
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 px-2 text-sm bg-surface-100 dark:bg-surface-950 border border-surface-200 dark:border-white/15 text-surface-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-400 cursor-pointer"
      >
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

/* ── Tabs ─────────────────────────────────────────────────────────── */
interface TabsProps {
  tabs: { id: string; label: string; icon?: ReactNode }[];
  active: string;
  onChange: (id: string) => void;
  className?: string;
}

export function Tabs({ tabs, active, onChange, className }: TabsProps) {
  return (
    <div className={cn('flex gap-1 p-1 bg-slate-100 dark:bg-surface-900 border border-slate-200/80 dark:border-white/10 rounded-xl', className)}>
      {tabs.map(tab => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg transition-all',
            active === tab.id
              ? 'bg-white dark:bg-brand-500 text-brand-600 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          {tab.icon}
          {tab.label}
        </button>
      ))}
    </div>
  );
}

/* ── Section Header ──────────────────────────────────────────────── */
interface SectionProps {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
}

export function Section({ title, icon, children, defaultOpen = true }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-surface-100 dark:border-white/10 last:border-0">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-surface-800/65 dark:text-white/60 uppercase tracking-wider hover:bg-surface-50 dark:hover:bg-white/5 transition-colors"
      >
        {icon && <span className="text-surface-800/45 dark:text-white/45">{icon}</span>}
        {title}
        <svg className={cn('w-3 h-3 ml-auto transition-transform', open && 'rotate-180')} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-3 flex flex-col gap-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── ConfirmDialog (HCI Rule 5: Error Prevention & Rule 4: Closure) ── */
interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: 'danger' | 'primary';
}

export function ConfirmDialog({
  open, onClose, onConfirm, title, description, confirmLabel = 'Confirm', variant = 'danger',
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} className="max-w-md">
      <p className="text-sm text-surface-800/70 mb-6 leading-relaxed">{description}</p>
      <div className="flex items-center justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
        <Button
          variant={variant}
          size="sm"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

/* ── Badge ────────────────────────────────────────────────────────── */
export function Badge({
  children, variant = 'default', className,
}: { children: ReactNode; variant?: 'default' | 'brand' | 'success' | 'warning' | 'error'; className?: string }) {
  const styles = {
    default: 'bg-surface-100 text-surface-800/80 border-surface-200',
    brand: 'bg-brand-50 text-brand-700 border-brand-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    error: 'bg-red-50 text-red-700 border-red-200',
  }[variant];
  return (
    <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-full border', styles, className)}>
      {children}
    </span>
  );
}
