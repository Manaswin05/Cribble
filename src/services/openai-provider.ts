/* ═══════════════════════════════════════════════════════════════════
   openai-provider.ts — OpenAI & OpenAI-Compatible (Ollama/Groq) Client
   Uses user's own API key + optional customEndpoint for local LLMs.
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import OpenAI from 'openai';

export function initOpenAI(apiKey: string, baseURL?: string) {
  return new OpenAI({
    apiKey: apiKey || 'local-key',
    baseURL: baseURL || undefined,
    dangerouslyAllowBrowser: true,
  });
}

export async function generateOpenAIContent(
  prompt: string,
  model = 'gpt-4o-mini',
  apiKey: string,
  baseURL?: string
): Promise<string> {
  const client = initOpenAI(apiKey, baseURL);
  const completion = await client.chat.completions.create({
    model,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
  });
  return completion.choices[0]?.message?.content || '';
}
