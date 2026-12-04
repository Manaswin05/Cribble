import { NextRequest, NextResponse } from 'next/server';

export interface AiAudioBlueprint {
  title: string;
  bpm: number;
  waveform: 'sine' | 'triangle' | 'sawtooth' | 'square';
  scaleNotes: number[];
  lowDb: number;
  midDb: number;
  highDb: number;
  delayMs: number;
  wetDryPct: number;
  summary: string;
}

function buildSmartBlueprint(prompt: string): AiAudioBlueprint {
  const lower = prompt.toLowerCase();
  const bpmMatch = lower.match(/(\d{2,3})\s*bpm/);
  let bpm = bpmMatch ? Math.min(180, Math.max(60, Number(bpmMatch[1]))) : 118;

  if (lower.includes('lofi') || lower.includes('chill') || lower.includes('ambient')) {
    bpm = bpmMatch ? bpm : 86;
    return {
      title: 'AI_LoFi_Warm_Rhodes.wav',
      bpm,
      waveform: 'triangle',
      scaleNotes: [220, 261.63, 329.63, 392.0, 293.66, 261.63, 220, 196.0],
      lowDb: 3.2,
      midDb: -1.5,
      highDb: -2.0,
      delayMs: Math.round((60000 / bpm) * 0.75),
      wetDryPct: 32,
      summary: `Lo-fi chill progression at ${bpm} BPM with warm low-shelf & tape delay.`,
    };
  }

  if (lower.includes('cyber') || lower.includes('synth') || lower.includes('dark') || lower.includes('techno')) {
    bpm = bpmMatch ? bpm : 126;
    return {
      title: 'AI_Cyber_Bass_Pulse.wav',
      bpm,
      waveform: 'sawtooth',
      scaleNotes: [110, 110, 130.81, 146.83, 110, 164.81, 146.83, 98.0],
      lowDb: 4.5,
      midDb: -0.8,
      highDb: 4.2,
      delayMs: Math.round((60000 / bpm) * 0.5),
      wetDryPct: 26,
      summary: `Driving cyber-synth sequence at ${bpm} BPM with punchy sub & crisp highs.`,
    };
  }

  if (lower.includes('epic') || lower.includes('cinema') || lower.includes('orchestra')) {
    bpm = bpmMatch ? bpm : 96;
    return {
      title: 'AI_Cinematic_Pad.wav',
      bpm,
      waveform: 'sine',
      scaleNotes: [146.83, 220, 261.63, 293.66, 349.23, 329.63, 293.66, 220],
      lowDb: 2.0,
      midDb: 1.5,
      highDb: 2.8,
      delayMs: Math.round((60000 / bpm) * 0.75),
      wetDryPct: 40,
      summary: `Wide cinematic harmonic bed at ${bpm} BPM with lush spatial delay.`,
    };
  }

  return {
    title: 'AI_Studio_Composition.wav',
    bpm,
    waveform: 'triangle',
    scaleNotes: [164.81, 196.0, 246.94, 293.66, 246.94, 196.0, 164.81, 146.83],
    lowDb: 2.4,
    midDb: 0.0,
    highDb: 3.0,
    delayMs: Math.round((60000 / bpm) * 0.75),
    wetDryPct: 22,
    summary: `Custom AI-arranged groove at ${bpm} BPM tailored to "${prompt.slice(0, 60)}".`,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const prompt = String(body?.prompt || 'Ambient synth pulse');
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
                      text: `You are an AI Audio Producer. Given the prompt: "${prompt}", return ONLY valid JSON with keys: title (string ending in .wav), bpm (number 60-180), waveform ("sine"|"triangle"|"sawtooth"|"square"), scaleNotes (array of 8 frequencies in Hz between 80 and 520), lowDb (number -12 to 12), midDb (number -12 to 12), highDb (number -12 to 12), delayMs (number 80 to 800), wetDryPct (number 0 to 80), summary (short 1-sentence description).`,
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
            return NextResponse.json({ ...buildSmartBlueprint(prompt), ...parsed, source: 'gemini-api' });
          }
        }
      } catch {
        // Fallback to smart local synth blueprint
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
                content: `You are an AI Audio Producer. Given the prompt: "${prompt}", return ONLY valid JSON with keys: title (string ending in .wav), bpm (number 60-180), waveform ("sine"|"triangle"|"sawtooth"|"square"), scaleNotes (array of 8 frequencies in Hz between 80 and 520), lowDb (number -12 to 12), midDb (number -12 to 12), highDb (number -12 to 12), delayMs (number 80 to 800), wetDryPct (number 0 to 80), summary (short 1-sentence description).`,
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
            return NextResponse.json({ ...buildSmartBlueprint(prompt), ...parsed, source: 'openai-api' });
          }
        }
      } catch {
        // Fallback to smart local synth blueprint
      }
    }

    return NextResponse.json({ ...buildSmartBlueprint(prompt), source: 'local-agent' });
  } catch {
    return NextResponse.json({ error: 'Invalid AI audio request' }, { status: 400 });
  }
}
