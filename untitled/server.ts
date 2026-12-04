import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  app.post('/api/ai-crew', async (req, res) => {
    try {
      const { studio, prompt, context } = req.body ?? {};
      if (!prompt || typeof prompt !== 'string') {
        res.status(400).json({ error: 'A creative prompt is required.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets to run the AI Crew pipeline.',
        });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Active Studio: ${String(studio ?? 'design')}\nProject Context: ${JSON.stringify(context ?? {})}\nUser Request: ${prompt}`,
        config: {
          systemInstruction:
            'You are the 4-Agent Cribble Creative Crew (Art Director, Color Specialist, Motion Editor, Sound Designer). Respond concisely with practical studio-specific direction and concrete numeric parameters.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING, description: 'One-sentence creative direction summary.' },
              agents: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    role: { type: Type.STRING },
                    agentName: { type: Type.STRING },
                    recommendation: { type: Type.STRING },
                  },
                },
              },
              photoPreset: {
                type: Type.OBJECT,
                properties: {
                  exposure: { type: Type.NUMBER, description: 'Slider 0 to 100 (50 is neutral)' },
                  contrast: { type: Type.NUMBER, description: 'Slider 0 to 100 (50 is neutral)' },
                  saturation: { type: Type.NUMBER, description: 'Slider 0 to 100 (50 is neutral)' },
                  highlights: { type: Type.NUMBER, description: 'Slider 0 to 100 (50 is neutral)' },
                },
              },
              audioPreset: {
                type: Type.OBJECT,
                properties: {
                  lowDb: { type: Type.NUMBER, description: '-12 to 12' },
                  midDb: { type: Type.NUMBER, description: '-12 to 12' },
                  highDb: { type: Type.NUMBER, description: '-12 to 12' },
                  delayMix: { type: Type.NUMBER, description: '0 to 100' },
                },
              },
              videoCaption: { type: Type.STRING, description: 'Short punchy caption for video timeline if applicable.' },
            },
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to execute AI Crew pipeline.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cribble 2.0 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
