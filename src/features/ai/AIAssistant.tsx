/* ═══════════════════════════════════════════════════════════════════
   AIAssistant — Slide-In Multi-Agent / BYOK Creative Assistant Drawer
   Generates real CanvasElement[] designs, color palettes, and copy
   that apply directly to the active Canvas Studio with full Undo.
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Sparkles, X, Send, Palette, LayoutTemplate, Type, ShieldCheck,
  Wand2, Settings, Bot, Users
} from 'lucide-react';
import { Button } from '@/components/ui';
import { useAIStore } from '@/stores/ai-store';
import { useCanvasStore } from '@/stores/canvas-store';
import { useCustomizationStore } from '@/stores/customization-store';
import { aiService, type AIDesignPlan } from '@/services/ai-service';
import type { AIProvider } from '@/types';
import { toast } from 'sonner';

interface AIAssistantProps {
  open: boolean;
  onClose: () => void;
}

export function AIAssistant({ open, onClose }: AIAssistantProps) {
  const {
    providers, activeProvider, messages, isGenerating, error,
    setActiveProvider, addMessage, clearMessages, setGenerating, setError, hasAnyApiKey,
  } = useAIStore();

  const { width, height, elements, loadElements, setBackgroundColor, updateElement, selectedIds, pushHistory } = useCanvasStore();
  const { aiEngineMode, updateConfig } = useCustomizationStore();

  const [input, setInput] = useState('');
  const [pendingPlan, setPendingPlan] = useState<AIDesignPlan | null>(null);

  const hasKey = hasAnyApiKey() || activeProvider === 'local';

  const handleApplyPlan = (plan: AIDesignPlan) => {
    if (plan.backgroundColor) setBackgroundColor(plan.backgroundColor);
    if (plan.elements.length > 0) {
      loadElements([...elements, ...plan.elements]);
    }
    toast.success(`Applied ${plan.elements.length} AI-designed elements to canvas (Ctrl+Z to undo)`);
    setPendingPlan(null);
  };

  const handleGenerateLayout = async (promptText: string) => {
    if (!promptText.trim()) return;
    setError(null);
    addMessage('user', promptText);
    setGenerating(true);
    try {
      const plan = await aiService.generateDesignPlan(promptText, width, height);
      setPendingPlan(plan);
      addMessage(
        'assistant',
        `${plan.summary}\n\nGenerated ${plan.elements.length} editable layers${plan.engine ? ` via ${plan.engine}` : ''}. Click "Apply Design to Canvas" below to place them on your artboard.`
      );
    } catch (err) {
      const msg = (err as Error).message || 'AI generation failed';
      setError(msg);
      addMessage('assistant', `Error: ${msg}`);
    } finally {
      setGenerating(false);
    }
  };

  const handleQuickAction = async (kind: 'layout' | 'colors' | 'copy' | 'hci') => {
    if (kind === 'layout') {
      await handleGenerateLayout(input.trim() || 'Modern SaaS product hero poster with bold headline and CTA button');
      return;
    }

    setError(null);
    const label = {
      colors: 'Suggest a harmonious 5-color studio palette',
      copy: 'Write 3 punchy hero headlines and CTAs for this design',
      hci: 'Audit this canvas against Shneiderman\'s 8 Golden Rules (contrast, hierarchy, memory load)',
    }[kind];

    addMessage('user', label);
    setGenerating(true);

    try {
      if (kind === 'colors') {
        const palette = await aiService.generateColorPalette(input.trim() || 'futuristic creative studio');
        if (selectedIds.length === 1) {
          updateElement(selectedIds[0], { fill: palette[0] });
          pushHistory();
        }
        addMessage('assistant', `Recommended Palette: ${palette.join(' · ')}\n(Tip: select any element or click a swatch in the right Properties Sidebar!)`);
      } else {
        const context = `Canvas ${width}x${height} with ${elements.length} layers: ${elements.map(e => `${e.name}(${e.type})`).join(', ')}`;
        const reply = await aiService.generateText(`${label}\nContext: ${context}`);
        addMessage('assistant', reply);
      }
    } catch (err) {
      const msg = (err as Error).message || 'Request failed';
      setError(msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleSendChat = async () => {
    const trimmed = input.trim();
    if (!trimmed || isGenerating) return;
    setInput('');
    if (/create|generate|design|poster|layout|banner|card/i.test(trimmed)) {
      await handleGenerateLayout(trimmed);
      return;
    }
    setError(null);
    addMessage('user', trimmed);
    setGenerating(true);
    try {
      const context = `Active Canvas ${width}x${height} (${elements.length} layers).`;
      const reply = await aiService.chat([...useAIStore.getState().messages], context);
      addMessage('assistant', reply);
    } catch (err) {
      setError((err as Error).message || 'Failed to generate response');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ x: 380, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 380, opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          className="w-[360px] h-full bg-surface-900 text-white border-l border-white/10 flex flex-col shrink-0 z-30 shadow-2xl"
        >
          {/* Header */}
          <div className="p-3.5 border-b border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-brand-500/25 flex items-center justify-center text-brand-300">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold leading-none">Studio AI</h3>
                <span className="text-[10px] text-white/45">BYOK · Multi-Agent Ready</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <select
                value={activeProvider}
                onChange={(e) => setActiveProvider(e.target.value as AIProvider)}
                aria-label="AI Provider"
                className="h-7 px-2 text-xs bg-surface-950 border border-white/15 rounded-lg text-white"
              >
                {providers.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-white/60 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Engine Toggle: Direct Browser vs CrewAI 4-Agent Backend */}
          <div className="px-3.5 py-2 bg-surface-950/60 border-b border-white/10 flex items-center justify-between text-[11px]">
            <span className="text-white/55">Pipeline Mode</span>
            <div className="flex gap-1 bg-white/5 p-0.5 rounded-lg">
              <button
                onClick={() => updateConfig({ aiEngineMode: 'direct-browser' })}
                className={`px-2 py-0.5 rounded flex items-center gap-1 ${aiEngineMode === 'direct-browser' ? 'bg-brand-500 text-white' : 'text-white/60'}`}
              >
                <Bot className="w-3 h-3" /> Direct
              </button>
              <button
                onClick={() => updateConfig({ aiEngineMode: 'crewai-backend' })}
                className={`px-2 py-0.5 rounded flex items-center gap-1 ${aiEngineMode === 'crewai-backend' ? 'bg-cyan-600 text-white' : 'text-white/60'}`}
              >
                <Users className="w-3 h-3" /> CrewAI
              </button>
            </div>
          </div>

          {/* Missing API Key Banner */}
          {!hasKey && (
            <div className="m-3 p-3 rounded-xl bg-amber-500/15 border border-amber-400/30 text-xs space-y-2">
              <p className="text-amber-200 font-medium">No API key configured for {activeProvider}.</p>
              <Link
                href="/settings"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-400 text-surface-950 font-semibold text-[11px]"
              >
                <Settings className="w-3 h-3" /> Add Your API Key in Settings
              </Link>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {messages.length === 0 && (
              <div className="text-center py-8 space-y-2 text-white/45 text-xs">
                <Wand2 className="w-8 h-8 mx-auto text-brand-400/70" />
                <p className="font-medium text-white/75">Describe a design or pick an action below.</p>
                <p>Works directly with your own Gemini, OpenAI, Claude, or local CrewAI key.</p>
              </div>
            )}

            {messages.map(m => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-brand-500 text-white rounded-br-sm'
                      : 'bg-white/10 text-white/90 rounded-bl-sm border border-white/10'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}

            {isGenerating && (
              <div className="flex items-center gap-2 text-xs text-brand-300 px-2">
                <span className="w-2 h-2 rounded-full bg-brand-400 animate-ping" />
                <span>{aiEngineMode === 'crewai-backend' ? 'CrewAI 4 agents collaborating...' : 'Thinking...'}</span>
              </div>
            )}

            {error && (
              <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-400/30 text-xs text-red-200">
                {error}
              </div>
            )}

            {pendingPlan && pendingPlan.elements.length > 0 && (
              <div className="p-3 rounded-xl bg-brand-500/15 border border-brand-400/40 space-y-2">
                <div className="text-xs font-semibold text-brand-200">
                  Ready to Apply ({pendingPlan.elements.length} layers)
                </div>
                {pendingPlan.palette && (
                  <div className="flex gap-1.5">
                    {pendingPlan.palette.map(hex => (
                      <span key={hex} className="w-5 h-5 rounded-full border border-white/25" style={{ backgroundColor: hex }} title={hex} />
                    ))}
                  </div>
                )}
                <Button size="xs" variant="primary" className="w-full" onClick={() => handleApplyPlan(pendingPlan)}>
                  <Sparkles className="w-3.5 h-3.5" /> Apply Design to Canvas
                </Button>
              </div>
            )}
          </div>

          {/* Quick Actions + Input */}
          <div className="p-3 border-t border-white/10 space-y-2.5 bg-surface-950/60">
            <div className="grid grid-cols-2 gap-1.5">
              <button onClick={() => handleQuickAction('layout')} className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[11px] flex items-center gap-1.5 text-white/80">
                <LayoutTemplate className="w-3 h-3 text-brand-400" /> Generate Layout
              </button>
              <button onClick={() => handleQuickAction('colors')} className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[11px] flex items-center gap-1.5 text-white/80">
                <Palette className="w-3 h-3 text-cyan-400" /> Suggest Colors
              </button>
              <button onClick={() => handleQuickAction('copy')} className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[11px] flex items-center gap-1.5 text-white/80">
                <Type className="w-3 h-3 text-pink-400" /> Write Copy
              </button>
              <button onClick={() => handleQuickAction('hci')} className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[11px] flex items-center gap-1.5 text-white/80">
                <ShieldCheck className="w-3 h-3 text-emerald-400" /> HCI Review
              </button>
            </div>

            <div className="flex gap-2">
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendChat();
                  }
                }}
                placeholder="Ask AI or describe a poster..."
                className="flex-1 p-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder:text-white/35 resize-none focus:outline-none focus:border-brand-400"
              />
              <div className="flex flex-col gap-1">
                <Button size="icon" variant="primary" onClick={handleSendChat} disabled={isGenerating || !input.trim()}>
                  <Send className="w-4 h-4" />
                </Button>
                {messages.length > 0 && (
                  <button onClick={clearMessages} className="text-[10px] text-white/40 hover:text-white">
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
