/* ═══════════════════════════════════════════════════════════════════
   UserMenu — Top-Right User Profile Avatar, Dropdown & Login Modal
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  User, LogOut, LogIn, Settings, Sun, Moon, ChevronDown, Sparkles, Check
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button, Input, Modal } from '@/components/ui';
import { useAuthStore } from '@/stores/auth-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useResolvedTheme } from './ThemeProvider';
import { toast } from 'sonner';

const AVATAR_COLORS = ['#6C5CE7', '#00CEC9', '#FD79A8', '#E17055', '#3B82F6', '#10B981'];

export function UserMenu({ compact = false }: { compact?: boolean }) {
  const { user, signIn, updateProfile, signOut } = useAuthStore();
  const { updateSettings } = useSettingsStore();
  const resolvedTheme = useResolvedTheme();

  const [menuOpen, setMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [nameInput, setNameInput] = useState(user?.name || '');
  const [emailInput, setEmailInput] = useState(user?.email || '');
  const [roleInput, setRoleInput] = useState(user?.role || 'Creator');
  const [colorInput, setColorInput] = useState(user?.avatarColor || '#6C5CE7');

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const toggleTheme = () => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    updateSettings({ theme: next });
    toast.success(`Switched to ${next} mode`);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim() && !nameInput.trim()) {
      toast.error('Please enter your name or email');
      return;
    }
    signIn({ name: nameInput || 'Creator', email: emailInput || 'creator@cribble.studio' });
    setLoginOpen(false);
    toast.success(`Signed in as ${nameInput || 'Creator'}`);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: nameInput.trim() || 'Creator',
      email: emailInput.trim() || 'creator@cribble.studio',
      role: roleInput.trim() || 'Creator',
      avatarColor: colorInput,
    });
    setProfileOpen(false);
    toast.success('Profile updated');
  };

  if (!user) {
    return (
      <>
        <button
          onClick={() => {
            setNameInput('');
            setEmailInput('');
            setLoginOpen(true);
          }}
          className="h-9 px-3 rounded-xl border border-slate-300 dark:border-white/15 bg-white/80 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/15 text-xs font-semibold text-slate-800 dark:text-white inline-flex items-center gap-1.5 transition-colors"
        >
          <LogIn className="w-3.5 h-3.5 text-brand-500" />
          <span>Sign in</span>
        </button>

        <Modal open={loginOpen} onClose={() => setLoginOpen(false)} title="Sign in to Cribble">
          <form onSubmit={handleLogin} className="space-y-4">
            <Input
              label="Display Name"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="e.g., Manaswin"
            />
            <Input
              label="Email Address"
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="you@studio.dev"
            />
            <div className="flex items-center justify-between pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  signIn({ name: 'Manaswin', email: 'creator@cribble.studio' });
                  setLoginOpen(false);
                  toast.success('Signed in as Demo Creator');
                }}
              >
                <Sparkles className="w-3.5 h-3.5 text-brand-500" /> Quick Demo Sign-In
              </Button>
              <Button type="submit" variant="primary" size="sm">Sign In</Button>
            </div>
          </form>
        </Modal>
      </>
    );
  }

  const initials = user.name
    .split(/\s+/)
    .map(w => w[0]?.toUpperCase())
    .join('')
    .slice(0, 2) || 'U';

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setMenuOpen(o => !o)}
        aria-label="User Profile Menu"
        className="flex items-center gap-2 p-1 pr-2 rounded-full bg-slate-100 hover:bg-slate-200/80 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-white/15 transition-colors"
      >
        <div
          style={{ backgroundColor: user.avatarColor }}
          className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm relative"
        >
          {initials}
          <span className="w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-surface-900 absolute -bottom-0.5 -right-0.5" />
        </div>
        {!compact && (
          <span className="hidden sm:inline text-xs font-semibold text-slate-800 dark:text-white max-w-[96px] truncate">
            {user.name}
          </span>
        )}
        <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-white/60" />
      </button>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-surface-900 border border-slate-200 dark:border-white/15 shadow-2xl p-2 z-50 text-slate-900 dark:text-white"
          >
            {/* User Header */}
            <div className="px-3 py-2.5 border-b border-slate-100 dark:border-white/10 flex items-center gap-3">
              <div
                style={{ backgroundColor: user.avatarColor }}
                className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0"
              >
                {initials}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">{user.name}</div>
                <div className="text-[11px] text-slate-500 dark:text-white/55 truncate">{user.email}</div>
                <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-brand-50 dark:bg-brand-500/20 text-brand-600 dark:text-brand-300 text-[10px] font-semibold">
                  {user.role}
                </span>
              </div>
            </div>

            {/* Menu Actions */}
            <div className="py-1.5 space-y-0.5 text-xs">
              <button
                onClick={() => {
                  setNameInput(user.name);
                  setEmailInput(user.email);
                  setRoleInput(user.role);
                  setColorInput(user.avatarColor);
                  setMenuOpen(false);
                  setProfileOpen(true);
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2.5 font-medium text-left"
              >
                <User className="w-4 h-4 text-brand-500" /> Edit Profile
              </button>

              <button
                onClick={toggleTheme}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-between font-medium"
              >
                <span className="flex items-center gap-2.5">
                  {resolvedTheme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-brand-500" />}
                  {resolvedTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                </span>
              </button>

              <Link
                href="/settings"
                onClick={() => setMenuOpen(false)}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2.5 font-medium"
              >
                <Settings className="w-4 h-4 text-slate-500 dark:text-white/60" /> Settings & API Keys
              </Link>
            </div>

            <div className="pt-1.5 border-t border-slate-100 dark:border-white/10">
              <button
                onClick={() => {
                  signOut();
                  setMenuOpen(false);
                  toast.info('Signed out');
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-500/15 text-red-600 dark:text-red-400 flex items-center gap-2.5 text-xs font-medium"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Profile Modal */}
      <Modal open={profileOpen} onClose={() => setProfileOpen(false)} title="Creator Profile">
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <Input label="Display Name" value={nameInput} onChange={(e) => setNameInput(e.target.value)} />
          <Input label="Email" type="email" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} />
          <Input label="Role / Title" value={roleInput} onChange={(e) => setRoleInput(e.target.value)} />
          <div>
            <label className="text-xs font-medium text-surface-800/70 dark:text-white/70 block mb-2">Avatar Accent</label>
            <div className="flex gap-2">
              {AVATAR_COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColorInput(c)}
                  style={{ backgroundColor: c }}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white ring-offset-2 transition-transform hover:scale-110"
                >
                  {colorInput === c && <Check className="w-4 h-4" />}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setProfileOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm">Save Profile</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
