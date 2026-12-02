/* ═══════════════════════════════════════════════════════════════════
   DecentralizationCustomizer — Freedom of Choice Workspace Controls
   Users customize internal AI engines, storage backends, EVM contracts,
   CrewAI style biases, and custom plugin/filter JSON manifests.
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useState } from 'react';
import { Sliders, Download, Upload, Plus, Trash2, Server, Cpu, Blocks } from 'lucide-react';
import { Button, Input, Select } from '@/components/ui';
import { useCustomizationStore, type AIEngineMode, type StorageStrategy } from '@/stores/customization-store';
import { blockchainService } from '@/services/blockchain-service';
import { backendClient } from '@/services/backend-client';
import { downloadBlob } from '@/lib/utils';
import { toast } from 'sonner';

export function DecentralizationCustomizer() {
  const cfg = useCustomizationStore();
  const [modName, setModName] = useState('');
  const [modKind, setModKind] = useState<'theme' | 'filter' | 'ai-crew' | 'workspace-layout'>('theme');
  const [modJson, setModJson] = useState('{"accent": "#00CEC9", "density": "compact"}');
  const [healthStatus, setHealthStatus] = useState<string | null>(null);

  const handleTestBackend = async () => {
    const res = await backendClient.checkHealth();
    setHealthStatus(res.express ? `Express Online · MongoDB: ${res.mongodb}` : 'Express Offline (Local-first active)');
  };

  const handleAddModule = () => {
    if (!modName.trim()) return;
    try {
      const payload = JSON.parse(modJson);
      cfg.addModule({ name: modName.trim(), kind: modKind, payload, enabled: true });
      setModName('');
      toast.success('Custom module registered locally');
    } catch {
      toast.error('Module payload must be valid JSON');
    }
  };

  const handleRegisterOnChain = async (name: string, payload: Record<string, unknown>) => {
    try {
      const dataUri = `data:application/json;base64,${btoa(JSON.stringify(payload))}`;
      const { txHash } = await blockchainService.registerCustomModule(name, dataUri);
      toast.success(`Registered "${name}" on DAO contract (${txHash.slice(0, 10)}...)`);
    } catch (err) {
      toast.error((err as Error).message || 'On-chain registration failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-400/30 text-xs text-white/85 flex items-start gap-2.5">
        <Blocks className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-white">Decentralized Freedom of Choice:</span> Swap storage backends, switch between direct browser AI or local Python CrewAI, point to your own EVM smart contracts, and register/export custom internal modules.
        </div>
      </div>

      {/* Storage & AI Engine Mode */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 rounded-2xl bg-surface-900 border border-white/10">
        <div className="space-y-3 bg-white p-4 rounded-xl text-surface-900">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-600">
            <Server className="w-3.5 h-3.5" /> Storage & Backend
          </div>
          <Select
            label="Project Persistence Mode"
            value={cfg.storageStrategy}
            options={[
              { label: 'Local-First (Browser Indexed/LocalStorage)', value: 'local-first' },
              { label: 'MERN Cloud Sync (Express + MongoDB)', value: 'mern-cloud' },
            ]}
            onChange={(v) => cfg.updateConfig({ storageStrategy: v as StorageStrategy })}
          />
          <Input
            label="Express MERN Backend URL"
            value={cfg.customBackendUrl}
            onChange={(e) => cfg.updateConfig({ customBackendUrl: e.target.value })}
          />
          <div className="flex items-center justify-between gap-2">
            <Button size="xs" variant="secondary" onClick={handleTestBackend}>Check MERN Server</Button>
            {healthStatus && <span className="text-[11px] font-medium text-brand-700">{healthStatus}</span>}
          </div>
        </div>

        <div className="space-y-3 bg-white p-4 rounded-xl text-surface-900">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-600">
            <Cpu className="w-3.5 h-3.5" /> AI Execution & CrewAI Tuning
          </div>
          <Select
            label="AI Orchestration Engine"
            value={cfg.aiEngineMode}
            options={[
              { label: 'Direct Browser BYOK (Zero Server)', value: 'direct-browser' },
              { label: 'Python FastAPI + CrewAI (4-Agent Pipeline)', value: 'crewai-backend' },
            ]}
            onChange={(v) => cfg.updateConfig({ aiEngineMode: v as AIEngineMode })}
          />
          <Input
            label="Python CrewAI Service URL"
            value={cfg.customAiServiceUrl}
            onChange={(e) => cfg.updateConfig({ customAiServiceUrl: e.target.value })}
          />
          <Input
            label="CrewAI Style Bias / Directive"
            value={cfg.crewStyleBias}
            onChange={(e) => cfg.updateConfig({ crewStyleBias: e.target.value })}
          />
        </div>
      </div>

      {/* Custom EVM Chain & Smart Contract Overrides */}
      <div className="p-5 rounded-2xl bg-surface-900 border border-white/10 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Sliders className="w-4 h-4 text-brand-400" /> Custom EVM Network & Smart Contract Addresses
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-4 rounded-xl text-surface-900">
          <Input
            label="Target EVM Chain ID (e.g., 11155111 Sepolia, 31337 Local)"
            type="number"
            value={cfg.customChainId}
            onChange={(e) => cfg.updateConfig({ customChainId: Number(e.target.value) || 11155111 })}
          />
          <Input
            label="Custom RPC URL"
            value={cfg.customRpcUrl}
            onChange={(e) => cfg.updateConfig({ customRpcUrl: e.target.value })}
          />
          <Input
            label="Subscription Contract (CribbleSubscription.sol)"
            value={cfg.subscriptionContract}
            onChange={(e) => cfg.updateConfig({ subscriptionContract: e.target.value })}
            placeholder="0x..."
          />
          <Input
            label="NFT Provenance Contract (CribbleNFT.sol)"
            value={cfg.nftContract}
            onChange={(e) => cfg.updateConfig({ nftContract: e.target.value })}
            placeholder="0x..."
          />
          <Input
            label="DAO & Module Registry Contract (CribbleDAO.sol)"
            value={cfg.daoContract}
            onChange={(e) => cfg.updateConfig({ daoContract: e.target.value })}
            placeholder="0x..."
          />
        </div>
      </div>

      {/* Custom Internal Modules + Portable Manifest Export/Import */}
      <div className="p-5 rounded-2xl bg-surface-900 border border-white/10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white">Custom Modules & Portable Config Manifest</h3>
            <p className="text-xs text-white/55">Add custom internal themes/presets or export your complete setup as JSON.</p>
          </div>
          <div className="flex gap-2">
            <Button
              size="xs"
              variant="secondary"
              onClick={() => {
                downloadBlob(new Blob([cfg.exportManifestJson()], { type: 'application/json' }), 'cribble-manifest.json');
                toast.success('Exported portable customization manifest');
              }}
            >
              <Download className="w-3.5 h-3.5" /> Export JSON
            </Button>
            <label className="h-6 px-2 text-xs rounded bg-white/10 hover:bg-white/20 text-white inline-flex items-center gap-1.5 cursor-pointer font-medium">
              <Upload className="w-3.5 h-3.5" /> Import JSON
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  file.text().then(raw => {
                    if (cfg.importManifestJson(raw)) toast.success('Imported custom manifest');
                    else toast.error('Invalid manifest JSON');
                  });
                }}
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 bg-white p-3.5 rounded-xl text-surface-900">
          <Input label="Module Name" value={modName} onChange={(e) => setModName(e.target.value)} placeholder="e.g., Cyberpunk Neon" />
          <Select
            label="Module Kind"
            value={modKind}
            options={[
              { label: 'Theme Token', value: 'theme' },
              { label: 'Photo Filter Preset', value: 'filter' },
              { label: 'AI Crew Bias', value: 'ai-crew' },
              { label: 'Workspace Layout', value: 'workspace-layout' },
            ]}
            onChange={(v) => setModKind(v as typeof modKind)}
          />
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Input label="JSON Payload" value={modJson} onChange={(e) => setModJson(e.target.value)} />
            </div>
            <Button size="sm" variant="primary" onClick={handleAddModule}><Plus className="w-4 h-4" /></Button>
          </div>
        </div>

        {cfg.modules.length > 0 && (
          <div className="space-y-2">
            {cfg.modules.map(m => (
              <div key={m.id} className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-semibold text-white">{m.name}</span>
                  <span className="ml-2 px-2 py-0.5 rounded bg-brand-500/20 text-brand-300 text-[10px]">{m.kind}</span>
                  <pre className="text-[10px] text-white/50 mt-1">{JSON.stringify(m.payload)}</pre>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button size="xs" variant="secondary" onClick={() => handleRegisterOnChain(m.name, m.payload)}>
                    Publish to DAO
                  </Button>
                  <button onClick={() => cfg.removeModule(m.id)} className="p-1.5 rounded hover:bg-red-500/20 text-red-400">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
