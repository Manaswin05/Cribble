/* ═══════════════════════════════════════════════════════════════════
   Auth Store — Local User Profile & Session State
   Supports Sign In, Edit Profile, and Sign Out cleanly.
   ═══════════════════════════════════════════════════════════════════ */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { generateId } from '@/lib/utils';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  handle: string;
  avatarColor: string;
  role: string;
}

interface AuthState {
  user: UserProfile | null;
  signIn: (data: { name: string; email: string }) => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
  signOut: () => void;
}

const DEFAULT_USER: UserProfile = {
  id: 'usr-creator-1',
  name: 'Manaswin',
  email: 'creator@cribble.studio',
  handle: '@manaswin',
  avatarColor: '#6C5CE7',
  role: 'Creative Lead',
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: DEFAULT_USER,

      signIn: ({ name, email }) => {
        const cleanName = name.trim() || email.split('@')[0] || 'Creator';
        const handle = `@${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'creator'}`;
        set({
          user: {
            id: generateId(),
            name: cleanName,
            email: email.trim() || 'creator@cribble.studio',
            handle,
            avatarColor: '#6C5CE7',
            role: 'Creator',
          },
        });
      },

      updateProfile: (updates) =>
        set((s) => ({
          user: s.user ? { ...s.user, ...updates } : null,
        })),

      signOut: () => set({ user: null }),
    }),
    { name: 'cribble-auth' }
  )
);
