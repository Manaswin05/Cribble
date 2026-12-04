import { NextRequest, NextResponse } from 'next/server';

export interface AiVideoEditPlan {
  summary: string;
  transition: 'Cross Dissolve' | 'Whip Pan';
  theme: 'cyber' | 'celebration' | 'cinematic';
  splitAtSec?: number;
  captions: Array<{ text: string; start: number; duration: number }>;
  speedMultiplier?: number;
  source?: string;
}

function buildSmartVideoPlan(prompt: string): AiVideoEditPlan {
  const lower = prompt.toLowerCase();

  if (
    lower.includes('birthday') ||
    lower.includes('party') ||
    lower.includes('celebrat') ||
    lower.includes('anniversary')
  ) {
    return {
      summary:
        'AI Director created a Happy Birthday edit: festive confetti visuals, Cross Dissolve, 4.5s split, and birthday captions.',
      transition: 'Cross Dissolve',
      theme: 'celebration',
      splitAtSec: 4.5,
      speedMultiplier: 1.0,
      captions: [
        { text: 'Happy Birthday! Wishing you an amazing year ahead!', start: 0.4, duration: 4.2 },
        { text: 'Cheers to unforgettable memories & celebrations!', start: 4.8, duration: 5.5 },
      ],
      source: 'local-director',
    };
  }

  const isFast =
    lower.includes('fast') ||
    lower.includes('hype') ||
    lower.includes('whip') ||
    lower.includes('reel') ||
    lower.includes('tiktok');
  const isCinema =
    lower.includes('cinema') ||
    lower.includes('slow') ||
    lower.includes('smooth') ||
    lower.includes('travel') ||
    lower.includes('vlog');

  if (isFast) {
    return {
      summary:
        'AI Director applied fast-paced Reel cut: Whip Pan transitions, 4.5s split, and 2 high-impact captions.',
      transition: 'Whip Pan',
      theme: 'cyber',
      splitAtSec: 4.5,
      speedMultiplier: 1.35,
      captions: [
        { text: 'CREATE WITHOUT LIMITS.', start: 0.5, duration: 4.0 },
        { text: 'BUILT FOR SPEED · CRIBBLE 2.0', start: 5.0, duration: 5.0 },
      ],
      source: 'local-director',
    };
  }

  if (isCinema) {
    return {
      summary:
        'AI Director applied Cinematic cut: Cross Dissolve transitions, smooth pacing, and minimal subtitle.',
      transition: 'Cross Dissolve',
      theme: 'cinematic',
      splitAtSec: 7.0,
      speedMultiplier: 0.85,
      captions: [
        { text: 'Crafted in real-time. Owned by you.', start: 1.5, duration: 7.0 },
      ],
      source: 'local-director',
    };
  }

  const cleanTopic = prompt.replace(/^(make|create|edit)\s+(a|an|the)?\s*/i, '').trim();
  const titleText = cleanTopic ? cleanTopic.charAt(0).toUpperCase() + cleanTopic.slice(1) : 'Cribble Studio Cut';

  return {
    summary: `AI Director edited timeline for "${prompt.slice(0, 60)}": split clip at 5.0s, applied Whip Pan, and synced captions.`,
    transition: 'Whip Pan',
    theme: 'cyber',
    splitAtSec: 5.0,
    speedMultiplier: 1.0,
    captions: [
      { text: titleText, start: 0.5, duration: 4.5 },
      { text: 'Edited with Cribble 2.0 AI Director', start: 5.2, duration: 5.0 },
    ],
    source: 'local-director',
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const prompt = String(body?.prompt || 'Edit a punchy reel with captions');
    const provider = String(body?.provider || 'gemini');
    const apiKey = String(body?.apiKey || '').trim();

    if (apiKey && provider === 'gemini') {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `You are an AI Video Editor Director. Given the edit request: "${prompt}", return ONLY valid JSON with keys: summary (short 1-sentence edit summary), transition ("Cross Dissolve"|"Whip Pan"), theme ("cyber"|"celebration"|"cinematic"), splitAtSec (number between 2 and 10), captions (array of 2 objects with { text: string, start: number, duration: number } tailored directly to the user's request).`,
                    },
                  ],
                },
              ],
            }),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const jsonMatch = text.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            return NextResponse.json({ ...buildSmartVideoPlan(prompt), ...parsed, source: 'gemini-api' });
          }
        }
      } catch {
        // Fallback to smart local director
      }
    }

    if (apiKey && provider === 'openai') {
      try {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              {
                role: 'user',
                content: `You are an AI Video Editor Director. Given the edit request: "${prompt}", return ONLY valid JSON with keys: summary (short 1-sentence edit summary), transition ("Cross Dissolve"|"Whip Pan"), theme ("cyber"|"celebration"|"cinematic"), splitAtSec (number between 2 and 10), captions (array of 2 objects with { text: string, start: number, duration: number } tailored directly to the user's request).`,
              },
            ],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const text = data?.choices?.[0]?.message?.content || '';
          const jsonMatch = text.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            return NextResponse.json({ ...buildSmartVideoPlan(prompt), ...parsed, source: 'openai-api' });
          }
        }
      } catch {
        // Fallback to smart local director
      }
    }

    return NextResponse.json(buildSmartVideoPlan(prompt));
  } catch {
    return NextResponse.json({ error: 'Invalid AI video request' }, { status: 400 });
  }
}
