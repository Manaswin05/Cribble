/* ═══════════════════════════════════════════════════════════════════
   AI Store — manages AI providers, chat messages, generation state.
   Users add their own API keys which are stored encrypted in localStorage.
   ═══════════════════════════════════════════════════════════════════ */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AIProvider, AIProviderConfig, AIMessage } from '@/types';
import { generateId, encryptKey, decryptKey } from '@/lib/utils';
import { AI_PROVIDERS } from '@/lib/constants';

interface AIState {
  // Provider configs (with encrypted API keys)
  providers: AIProviderConfig[];
  activeProvider: AIProvider;

  // Chat
  messages: AIMessage[];
  isGenerating: boolean;
  error: string | null;

  // Actions
  setApiKey: (providerId: AIProvider, key: string) => void;
  getApiKey: (providerId: AIProvider) => string;
  setActiveProvider: (provider: AIProvider) => void;
  setModel: (providerId: AIProvider, model: string) => void;
  setCustomEndpoint: (providerId: AIProvider, endpoint: string) => void;
  toggleProvider: (providerId: AIProvider) => void;

  addMessage: (role: AIMessage['role'], content: string) => void;
  clearMessages: () => void;
  setGenerating: (generating: boolean) => void;
  setError: (error: string | null) => void;

  getActiveProviderConfig: () => AIProviderConfig | undefined;
  hasAnyApiKey: () => boolean;
}

function initProviders(): AIProviderConfig[] {
  return AI_PROVIDERS.map(p => ({
    id: p.id,
    name: p.name,
    description: p.description,
    apiKey: '',
    model: p.models[0],
    enabled: false,
    models: [...p.models],
    icon: p.icon,
  }));
}

export const useAIStore = create<AIState>()(
  persist(
    (set, get) => ({
      providers: initProviders(),
      activeProvider: 'gemini',
      messages: [],
      isGenerating: false,
      error: null,

      setApiKey: (providerId, key) => set(s => ({
        providers: s.providers.map(p =>
          p.id === providerId
            ? { ...p, apiKey: encryptKey(key), enabled: key.length > 0 }
            : p
        ),
      })),

      getApiKey: (providerId) => {
        const provider = get().providers.find(p => p.id === providerId);
        return provider ? decryptKey(provider.apiKey) : '';
      },

      setActiveProvider: (provider) => set({ activeProvider: provider }),

      setModel: (providerId, model) => set(s => ({
        providers: s.providers.map(p => p.id === providerId ? { ...p, model } : p),
      })),

      setCustomEndpoint: (providerId, endpoint) => set(s => ({
        providers: s.providers.map(p => p.id === providerId ? { ...p, customEndpoint: endpoint } : p),
      })),

      toggleProvider: (providerId) => set(s => ({
        providers: s.providers.map(p => p.id === providerId ? { ...p, enabled: !p.enabled } : p),
      })),

      addMessage: (role, content) => set(s => ({
        messages: [...s.messages, {
          id: generateId(),
          role,
          content,
          timestamp: new Date().toISOString(),
          provider: role === 'assistant' ? s.activeProvider : undefined,
        }],
      })),

      clearMessages: () => set({ messages: [] }),
      setGenerating: (generating) => set({ isGenerating: generating }),
      setError: (error) => set({ error }),

      getActiveProviderConfig: () => get().providers.find(p => p.id === get().activeProvider),
      hasAnyApiKey: () => get().providers.some(p => decryptKey(p.apiKey).length > 0),
    }),
    {
      name: 'cribble-ai',
      partialize: (state) => ({
        providers: state.providers,
        activeProvider: state.activeProvider,
      }),
    }
  )
);
