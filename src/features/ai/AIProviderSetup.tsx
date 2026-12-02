/* ═══════════════════════════════════════════════════════════════════
   AIProviderSetup — Bring-Your-Own-Key Configuration UI
   Supports Google Gemini, OpenAI, Anthropic Claude, & Custom/Local
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, CheckCircle2, AlertCircle, Zap, KeyRound, Globe } from 'lucide-react';
import { Button, Input, Select, Badge } from '@/components/ui';
import { useAIStore } from '@/stores/ai-store';
import { aiService } from '@/services/ai-service';
import type { AIProvider } from '@/types';
import { toast } from 'sonner';

export function AIProviderSetup() {
  const {
    providers, activeProvider,
    setApiKey, getApiKey, setActiveProvider, setModel, setCustomEndpoint, toggleProvider,
  } = useAIStore();

  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [testingId, setTestingId] = useState<AIProvider | null>(null);

  const handleTest = async (id: AIProvider) => {
    setTestingId(id);
    try {
      const reply = await aiService.generateText('Reply with exactly: "Cribble AI online"', id);
      toast.success(`${id.toUpperCase()} connected: ${reply.slice(0, 60)}`);
    } catch (err) {
      toast.error((err as Error).message || `Failed to connect to ${id}`);
    } finally {
      setTestingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-brand-500/10 border border-brand-400/30 text-xs text-white/80 flex items-start gap-2.5">
        <KeyRound className="w-4 h-4 text-brand-300 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-white">100% Bring-Your-Own-Key (BYOK) Freedom:</span> Your API keys are encrypted locally in your browser and sent only to the provider you choose (or your own local Ollama / CrewAI endpoint).
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {providers.map(provider => {
          const rawKey = getApiKey(provider.id);
          const isConfigured = rawKey.length > 0 || provider.id === 'local';
          const isActive = activeProvider === provider.id;

          return (
            <div
              key={provider.id}
              className={`p-5 rounded-2xl border transition-all space-y-4 ${
                isActive ? 'bg-surface-900 border-brand-400 ring-1 ring-brand-400/30' : 'bg-surface-900/80 border-white/10'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-lg font-bold text-brand-300">
                    {provider.icon}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">{provider.name}</h3>
                    <p className="text-[11px] text-white/55">{provider.description}</p>
                  </div>
                </div>
                <Badge variant={isConfigured ? 'success' : 'warning'}>
                  {isConfigured ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                  {isConfigured ? 'Ready' : 'No Key'}
                </Badge>
              </div>

              <div className="space-y-3 text-surface-900 bg-white p-3.5 rounded-xl">
                <div className="relative">
                  <Input
                    label={provider.id === 'local' ? 'Bearer Key (optional for Ollama)' : 'API Key'}
                    type={revealed[provider.id] ? 'text' : 'password'}
                    value={rawKey}
                    onChange={(e) => setApiKey(provider.id, e.target.value)}
                    placeholder={provider.id === 'gemini' ? 'AIza...' : provider.id === 'openai' ? 'sk-...' : provider.id === 'anthropic' ? 'sk-ant-...' : 'Optional token'}
                  />
                  <button
                    type="button"
                    onClick={() => setRevealed(r => ({ ...r, [provider.id]: !r[provider.id] }))}
                    className="absolute right-2.5 bottom-2 text-surface-800/45 hover:text-surface-900"
                    title="Show / Hide API Key"
                  >
                    {revealed[provider.id] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <Select
                  label="Model"
                  value={provider.model}
                  options={provider.models.map(m => ({ label: m, value: m }))}
                  onChange={(m) => setModel(provider.id, m)}
                />

                {provider.id === 'local' && (
                  <Input
                    label="OpenAI-Compatible Base URL"
                    icon={<Globe className="w-3.5 h-3.5" />}
                    value={provider.customEndpoint || 'http://localhost:11434/v1'}
                    onChange={(e) => setCustomEndpoint(provider.id, e.target.value)}
                    placeholder="http://localhost:11434/v1"
                  />
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <Button
                    size="xs"
                    variant={isActive ? 'primary' : 'secondary'}
                    onClick={() => {
                      setActiveProvider(provider.id);
                      if (!provider.enabled) toggleProvider(provider.id);
                      toast.success(`Switched active AI provider to ${provider.name}`);
                    }}
                  >
                    {isActive ? 'Active Default' : 'Set Active'}
                  </Button>
                </div>

                <Button
                  size="xs"
                  variant="outline"
                  className="text-white border-white/20 hover:bg-white/10"
                  loading={testingId === provider.id}
                  onClick={() => handleTest(provider.id)}
                >
                  <Zap className="w-3 h-3 text-cyan-300" /> Test Connection
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
