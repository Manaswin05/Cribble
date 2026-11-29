/* ═══════════════════════════════════════════════════════════════════
   ai-service.ts — Unified Multi-Provider AI & CrewAI Orchestrator
   Supports:
   1. Direct Browser BYOK (Gemini, OpenAI, Anthropic, Custom/Local)
   2. CrewAI 4-Agent Multi-Agent Backend (via FastAPI / Express)
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import { useAIStore } from '@/stores/ai-store';
import { useCustomizationStore } from '@/stores/customization-store';
import type { AIMessage, AIProvider, CanvasElement } from '@/types';
import { generateId } from '@/lib/utils';
import { generateGeminiContent, generateGeminiDesign } from './gemini-provider';
import { generateOpenAIContent } from './openai-provider';

export interface AIDesignPlan {
  summary: string;
  backgroundColor?: string;
  palette?: string[];
  elements: CanvasElement[];
  engine?: string;
}

class AIService {
  private getProviderDetails(providerOverride?: AIProvider) {
    const store = useAIStore.getState();
    const providerId = providerOverride || store.activeProvider;
    const cfg = store.providers.find(p => p.id === providerId);
    const apiKey = store.getApiKey(providerId);
    const model = cfg?.model || 'gemini-2.0-flash';
    const customEndpoint = cfg?.customEndpoint;
    return { providerId, apiKey, model, customEndpoint };
  }

  async generateText(prompt: string, providerOverride?: AIProvider, modelOverride?: string): Promise<string> {
    const { providerId, apiKey, model, customEndpoint } = this.getProviderDetails(providerOverride);
    const targetModel = modelOverride || model;

    if (!apiKey && providerId !== 'local') {
      throw new Error(`No API key set for ${providerId}. Add your key in Settings -> AI Providers.`);
    }

    const { aiEngineMode, customAiServiceUrl } = useCustomizationStore.getState();

    // If user selected CrewAI backend mode, route through FastAPI
    if (aiEngineMode === 'crewai-backend') {
      try {
        const res = await fetch(`${customAiServiceUrl}/api/ai/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-ai-api-key': apiKey },
          body: JSON.stringify({ prompt, provider: providerId, model: targetModel, custom_endpoint: customEndpoint }),
        });
        if (res.ok) {
          const data = await res.json();
          return data.text || '';
        }
      } catch {
        // Gracefully fall back to direct browser call if local Python server isn't running
      }
    }

    if (providerId === 'gemini') {
      return generateGeminiContent(prompt, targetModel, apiKey);
    }

    if (providerId === 'openai' || providerId === 'local') {
      return generateOpenAIContent(
        prompt,
        targetModel,
        apiKey,
        providerId === 'local' ? (customEndpoint || 'http://localhost:11434/v1') : customEndpoint
      );
    }

    if (providerId === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: targetModel,
          max_tokens: 1500,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      if (!res.ok) {
        const err = await res.text();
        throw new Error(`Anthropic error (${res.status}): ${err}`);
      }
      const data = await res.json();
      return data.content?.[0]?.text || '';
    }

    throw new Error(`Unsupported provider: ${providerId}`);
  }

  async generateDesignPlan(
    prompt: string,
    canvasWidth = 1200,
    canvasHeight = 800,
    providerOverride?: AIProvider
  ): Promise<AIDesignPlan> {
    const { providerId, apiKey, model, customEndpoint } = this.getProviderDetails(providerOverride);
    const { aiEngineMode, customAiServiceUrl, crewStyleBias } = useCustomizationStore.getState();

    if (!apiKey && providerId !== 'local') {
      throw new Error(`Add your ${providerId} API key in Settings -> AI Providers to generate designs.`);
    }

    // Try Python CrewAI 4-agent pipeline first when enabled
    if (aiEngineMode === 'crewai-backend') {
      try {
        const res = await fetch(`${customAiServiceUrl}/api/ai/design-crew`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-ai-api-key': apiKey },
          body: JSON.stringify({
            prompt,
            provider: providerId,
            model,
            canvas_width: canvasWidth,
            canvas_height: canvasHeight,
            custom_endpoint: customEndpoint,
            style_bias: crewStyleBias,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          return this.normalizePlan(data);
        }
      } catch {
        // Fallback to direct browser synthesis
      }
    }

    if (providerId === 'gemini') {
      const raw = await generateGeminiDesign(prompt, apiKey, canvasWidth, canvasHeight, model);
      return this.normalizePlan({ ...raw, engine: 'gemini-direct' });
    }

    const structuredPrompt = `You are a Canva-style Graphic Designer. Create a ${canvasWidth}x${canvasHeight} design for: "${prompt}".
Style bias: ${crewStyleBias}. Return ONLY raw JSON:
{"summary":"...","backgroundColor":"#hex","palette":["#hex1","#hex2","#hex3","#hex4"],"elements":[{"type":"rect"|"circle"|"triangle"|"text","name":"...","x":100,"y":100,"width":300,"height":120,"fill":"#6C5CE7","borderRadius":16,"opacity":1,"text":"optional","fontSize":42,"fontWeight":"700"}]}`;

    const rawText = await this.generateText(structuredPrompt, providerId, model);
    const match = rawText.match(/\{[\s\S]*\}/);
    if (!match) {
      return { summary: rawText, elements: [], engine: `${providerId}-direct` };
    }
    try {
      const parsed = JSON.parse(match[0]);
      return this.normalizePlan({ ...parsed, engine: `${providerId}-direct` });
    } catch {
      return { summary: rawText, elements: [], engine: `${providerId}-direct` };
    }
  }

  private normalizePlan(raw: Record<string, unknown>): AIDesignPlan {
    const rawEls = Array.isArray(raw.elements) ? raw.elements : [];
    const elements: CanvasElement[] = rawEls.map((item: Record<string, unknown>, idx: number) => {
      const type = (['rect', 'circle', 'triangle', 'text', 'line'].includes(String(item.type))
        ? String(item.type)
        : 'rect') as CanvasElement['type'];
      return {
        id: generateId(),
        type,
        name: String(item.name || `AI ${type} ${idx + 1}`),
        x: Number(item.x) || 80 + idx * 30,
        y: Number(item.y) || 80 + idx * 40,
        width: Math.max(40, Number(item.width) || (type === 'text' ? 420 : 220)),
        height: Math.max(24, Number(item.height) || (type === 'text' ? 80 : 160)),
        rotation: Number(item.rotation) || 0,
        opacity: typeof item.opacity === 'number' ? item.opacity : 1,
        fill: String(item.fill || '#6C5CE7'),
        stroke: 'transparent',
        strokeWidth: 0,
        borderRadius: Number(item.borderRadius) || 0,
        text: type === 'text' ? String(item.text || 'AI Headline') : undefined,
        fontSize: type === 'text' ? Number(item.fontSize) || 36 : undefined,
        fontFamily: 'Inter',
        fontWeight: String(item.fontWeight || '700'),
        textAlign: 'left',
        locked: false,
        visible: true,
      };
    });

    return {
      summary: String(raw.summary || 'AI generated layout ready to apply.'),
      backgroundColor: typeof raw.backgroundColor === 'string' ? raw.backgroundColor : undefined,
      palette: Array.isArray(raw.palette) ? raw.palette.map(String) : undefined,
      elements,
      engine: typeof raw.engine === 'string' ? raw.engine : undefined,
    };
  }

  async generateColorPalette(theme: string, providerOverride?: AIProvider): Promise<string[]> {
    const raw = await this.generateText(
      `Suggest 5 harmonious hex colors for theme "${theme}". Reply ONLY with a JSON array like ["#6C5CE7","#00CEC9","#0F1117","#F8FAFC","#FD79A8"].`,
      providerOverride
    );
    const match = raw.match(/\[[\s\S]*\]/);
    if (match) {
      try {
        const arr = JSON.parse(match[0]);
        if (Array.isArray(arr)) return arr.map(String).slice(0, 6);
      } catch { /* fallback */ }
    }
    return ['#6C5CE7', '#00CEC9', '#FD79A8', '#0F1117', '#FFFFFF'];
  }

  async chat(messages: AIMessage[], contextSummary?: string, providerOverride?: AIProvider): Promise<string> {
    const historyPrompt = messages
      .slice(-6)
      .map(m => `${m.role.toUpperCase()}: ${m.content}`)
      .join('\n');
    const prompt = `${contextSummary ? `Workspace Context: ${contextSummary}\n` : ''}${historyPrompt}\nASSISTANT:`;
    return this.generateText(prompt, providerOverride);
  }
}

export const aiService = new AIService();

export function useAI() {
  return aiService;
}
