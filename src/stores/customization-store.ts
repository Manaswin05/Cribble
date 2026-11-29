/* ═══════════════════════════════════════════════════════════════════
   Customization Store — Freedom of Choice & Decentralization Config
   Allows users to customize internal storage, AI execution mode,
   custom EVM endpoints/contracts, and export/import portable manifests.
   ═══════════════════════════════════════════════════════════════════ */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CHAIN_CONFIG } from '@/lib/constants';
import { generateId } from '@/lib/utils';

export type StorageStrategy = 'local-first' | 'mern-cloud';
export type AIEngineMode = 'direct-browser' | 'crewai-backend';

export interface CustomManifestModule {
  id: string;
  name: string;
  kind: 'theme' | 'filter' | 'ai-crew' | 'workspace-layout';
  payload: Record<string, unknown>;
  enabled: boolean;
}

interface CustomizationState {
  storageStrategy: StorageStrategy;
  aiEngineMode: AIEngineMode;
  crewStyleBias: string;
  customBackendUrl: string;
  customAiServiceUrl: string;

  // Web3 Freedom-of-Choice Overrides
  customChainId: number;
  customRpcUrl: string;
  subscriptionContract: string;
  nftContract: string;
  daoContract: string;

  // Custom User Modules
  modules: CustomManifestModule[];

  updateConfig: (updates: Partial<CustomizationState>) => void;
  addModule: (mod: Omit<CustomManifestModule, 'id'>) => void;
  toggleModule: (id: string) => void;
  removeModule: (id: string) => void;
  exportManifestJson: () => string;
  importManifestJson: (raw: string) => boolean;
  resetCustomization: () => void;
}

const DEFAULTS = {
  storageStrategy: 'local-first' as StorageStrategy,
  aiEngineMode: 'direct-browser' as AIEngineMode,
  crewStyleBias: 'modern minimalist with bold typographic contrast',
  customBackendUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
  customAiServiceUrl: process.env.NEXT_PUBLIC_AI_SERVICE_URL || 'http://localhost:8000',
  customChainId: CHAIN_CONFIG.chainId,
  customRpcUrl: CHAIN_CONFIG.rpcUrl,
  subscriptionContract: CHAIN_CONFIG.contractAddress || '',
  nftContract: '',
  daoContract: '',
  modules: [] as CustomManifestModule[],
};

export const useCustomizationStore = create<CustomizationState>()(
  persist(
    (set, get) => ({
      ...DEFAULTS,
      updateConfig: (updates) => set(s => ({ ...s, ...updates })),
      addModule: (mod) => set(s => ({ modules: [...s.modules, { ...mod, id: generateId() }] })),
      toggleModule: (id) => set(s => ({
        modules: s.modules.map(m => m.id === id ? { ...m, enabled: !m.enabled } : m),
      })),
      removeModule: (id) => set(s => ({ modules: s.modules.filter(m => m.id !== id) })),
      exportManifestJson: () => {
        const s = get();
        return JSON.stringify({
          storageStrategy: s.storageStrategy,
          aiEngineMode: s.aiEngineMode,
          crewStyleBias: s.crewStyleBias,
          customChainId: s.customChainId,
          customRpcUrl: s.customRpcUrl,
          subscriptionContract: s.subscriptionContract,
          nftContract: s.nftContract,
          daoContract: s.daoContract,
          modules: s.modules,
        }, null, 2);
      },
      importManifestJson: (raw) => {
        try {
          const parsed = JSON.parse(raw);
          set(s => ({ ...s, ...parsed }));
          return true;
        } catch {
          return false;
        }
      },
      resetCustomization: () => set(DEFAULTS),
    }),
    { name: 'cribble-customization' }
  )
);
