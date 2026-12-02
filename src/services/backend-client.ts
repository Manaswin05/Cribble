/* ═══════════════════════════════════════════════════════════════════
   backend-client.ts — Express MERN & Python CrewAI Client
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import { useCustomizationStore } from '@/stores/customization-store';
import type { Project } from '@/types';

function getApiBase(): string {
  return useCustomizationStore.getState().customBackendUrl || 'http://localhost:4000';
}

export const backendClient = {
  async checkHealth(): Promise<{ express: boolean; mongodb: string }> {
    try {
      const res = await fetch(`${getApiBase()}/api/health`);
      if (!res.ok) return { express: false, mongodb: 'offline' };
      const data = await res.json();
      return { express: true, mongodb: data.mongodb || 'unknown' };
    } catch {
      return { express: false, mongodb: 'offline' };
    }
  },

  async syncProject(project: Project, walletAddress?: string | null): Promise<boolean> {
    try {
      const res = await fetch(`${getApiBase()}/api/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: project.name,
          type: project.type,
          data: project.data,
          walletAddress: walletAddress || undefined,
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  },
};
