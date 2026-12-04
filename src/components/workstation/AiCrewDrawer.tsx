'use client';

import React, { useState } from 'react';
import { AiCrewResponse, StudioId } from './types';

interface AiCrewDrawerProps {
  open: boolean;
  onClose: () => void;
  activeStudio: StudioId;
  contextSummary: Record<string, unknown>;
  onApplyResult: (result: AiCrewResponse) => void;
}

const STUDIO_PROMPTS: Record<StudioId, string> = {
  home: 'Propose a cohesive cross-studio creative direction and starter dimensions for a new campaign.',
  design: 'Suggest composition hierarchy and stroke weight balance for this vector/3D layout.',
  photo: 'Recommend a cinematic Teal & Amber tone curve and highlight recovery settings.',
  video: 'Create a tight pacing cue and punchy timed caption for this Tokyo reel cut.',
  audio: 'Dial in warm 3-band EQ and subtle 1/8 dotted delay for this 118 BPM synth pulse.',
  settings: 'Review the current studio pipeline and propose a cohesive cross-studio creative direction.',
};

export const AiCrewDrawer: React.FC<AiCrewDrawerProps> = ({
  open,
  onClose,
  activeStudio,
  contextSummary,
  onApplyResult,
}) => {
  const [prompt, setPrompt] = useState(STUDIO_PROMPTS[activeStudio]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiCrewResponse | null>(null);

  if (!open) return null;

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ai-crew', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studio: activeStudio,
          prompt,
          context: contextSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to reach AI Crew server.');
      }
      setResult(data as AiCrewResponse);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to execute AI Crew pipeline.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex justify-end"
      onClick={onClose}
    >
      <aside
        aria-label="AI Crew Pipeline Drawer"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-surface-container-low border-l border-outline-variant h-full flex flex-col"
      >
        <header className="h-[52px] px-gutter-lg border-b border-outline-variant flex items-center justify-between shrink-0">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
              auto_awesome
            </span>
            <h2 className="font-headline text-headline-md text-on-surface">AI Crew Pipeline</h2>
          </div>
          <button
            type="button"
            aria-label="Close AI Crew drawer"
            onClick={onClose}
            className="w-8 h-8 rounded-sm hover:bg-surface-container-high text-on-surface-variant flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </header>

        <div className="p-gutter-lg flex-1 overflow-y-auto flex flex-col gap-gutter-md">
          <form onSubmit={handleRun} className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-variant">
                Target Context: {activeStudio.toUpperCase()}
              </span>
              <button
                type="button"
                onClick={() => setPrompt(STUDIO_PROMPTS[activeStudio])}
                className="font-mono text-mono-sm text-primary hover:underline cursor-pointer"
              >
                Load Studio Prompt
              </button>
            </div>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the look, timing, or mix direction..."
              className="w-full rounded bg-surface-container-lowest border border-outline-variant p-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="h-9 rounded bg-primary text-on-primary font-label text-label-lg flex items-center justify-center gap-gutter-xs hover:bg-primary-container disabled:opacity-50 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {loading ? 'progress_activity' : 'play_circle'}
              </span>
              <span>{loading ? 'Running 4-Agent Crew...' : 'Run 4-Agent Crew'}</span>
            </button>
          </form>

          {error && (
            <div className="rounded bg-error-container/30 border border-error p-gutter-md text-error font-body text-body-sm">
              {error}
            </div>
          )}

          {result && (
            <div className="flex flex-col gap-gutter-md">
              <div className="rounded bg-surface-container border border-outline-variant p-gutter-md">
                <span className="font-mono text-mono-sm text-primary">Direction Summary</span>
                <p className="font-body text-body-md text-on-surface mt-1">{result.summary}</p>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                {result.agents?.map((agent, i) => (
                  <div
                    key={i}
                    className="rounded bg-surface-container border border-outline-variant p-gutter-sm flex flex-col gap-gutter-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-title text-title-sm text-on-surface">{agent.role}</span>
                      <span className="font-mono text-mono-sm text-secondary">{agent.agentName}</span>
                    </div>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {agent.recommendation}
                    </p>
                  </div>
                ))}
              </div>

              {(result.photoPreset || result.audioPreset || result.videoCaption) && (
                <button
                  type="button"
                  onClick={() => onApplyResult(result)}
                  className="h-9 rounded bg-secondary text-on-secondary font-label text-label-lg flex items-center justify-center gap-gutter-xs cursor-pointer hover:opacity-90"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    auto_fix_high
                  </span>
                  <span>Apply Crew Preset to Studio</span>
                </button>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
