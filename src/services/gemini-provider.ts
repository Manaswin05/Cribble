/* ═══════════════════════════════════════════════════════════════════
   gemini-provider.ts — Direct Browser Google Gemini SDK Provider
   Uses user's own API key from Settings -> AI Providers.
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import { GoogleGenerativeAI } from '@google/generative-ai';

export function initGemini(apiKey: string) {
  if (!apiKey) throw new Error('Gemini API key is missing.');
  return new GoogleGenerativeAI(apiKey);
}

export async function generateGeminiContent(
  prompt: string,
  model = 'gemini-2.0-flash',
  apiKey: string
): Promise<string> {
  const genAI = initGemini(apiKey);
  const target = genAI.getGenerativeModel({ model });
  const result = await target.generateContent(prompt);
  return result.response.text();
}

export async function generateGeminiDesign(
  prompt: string,
  apiKey: string,
  width = 1200,
  height = 800,
  model = 'gemini-2.0-flash'
): Promise<Record<string, unknown>> {
  const schemaPrompt = `Generate a ${width}x${height} Canva-style design for: "${prompt}".
Return ONLY raw JSON (no markdown fences) with keys:
{
  "summary": "brief design description",
  "backgroundColor": "#hex",
  "palette": ["#hex1", "#hex2", "#hex3", "#hex4"],
  "elements": [
    {
      "type": "rect" | "circle" | "triangle" | "text",
      "name": "string",
      "x": number,
      "y": number,
      "width": number,
      "height": number,
      "fill": "#hex",
      "borderRadius": number,
      "opacity": number,
      "text": "string (for text only)",
      "fontSize": number,
      "fontWeight": "400" | "700" | "800"
    }
  ]
}`;
  const raw = await generateGeminiContent(schemaPrompt, model, apiKey);
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return { summary: raw, elements: [] };
  try {
    return JSON.parse(match[0]);
  } catch {
    return { summary: raw, elements: [] };
  }
}
