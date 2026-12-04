'use client';

import React, { useRef, useState } from 'react';
import { FreedomManifest, SmartContractConfig } from './types';

interface SettingsViewProps {
  manifest: FreedomManifest;
  setManifest: React.Dispatch<React.SetStateAction<FreedomManifest>>;
  onRunAiCrew: () => void;
  onExportManifest: () => void;
  onNotify: (msg: string) => void;
}

type SettingsCategory = 'providers' | 'crew' | 'freedom' | 'contracts';

interface Proposal {
  id: string;
  title: string;
  forVotes: number;
  againstVotes: number;
  voted?: 'for' | 'against';
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  manifest,
  setManifest,
  onRunAiCrew,
  onExportManifest,
  onNotify,
}) => {
  const [category, setCategory] = useState<SettingsCategory>('providers');
  const [editingContract, setEditingContract] = useState<SmartContractConfig | null>(null);
  const [inspectingContract, setInspectingContract] = useState<SmartContractConfig | null>(null);
  const [votingOpen, setVotingOpen] = useState(false);
  const [proposals, setProposals] = useState<Proposal[]>([
    { id: 'CIP-14', title: 'Add Base L2 RPC & Arweave Bundler Preset', forVotes: 412, againstVotes: 18 },
    { id: 'CIP-15', title: 'Zero-Fee Creator Royalty Standard v2', forVotes: 389, againstVotes: 24 },
  ]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && Array.isArray(parsed.contracts)) {
          setManifest((prev) => ({ ...prev, ...parsed }));
          onNotify(`Imported manifest from ${file.name}`);
        } else {
          onNotify('Invalid manifest structure. Expected contracts array.');
        }
      } catch {
        onNotify('Could not parse JSON manifest file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveContractOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingContract) return;
    setManifest((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) =>
        c.id === editingContract.id
          ? {
              ...editingContract,
              detailLine: `RPC: ${editingContract.rpcUrl}`,
              footerLeft: editingContract.storageBackend,
            }
          : c
      ),
    }));
    onNotify(`Updated ${editingContract.name} overrides`);
    setEditingContract(null);
  };

  const handleVote = (id: string, choice: 'for' | 'against') => {
    setProposals((prev) =>
      prev.map((p) => {
        if (p.id !== id || p.voted) return p;
        return {
          ...p,
          forVotes: choice === 'for' ? p.forVotes + 1 : p.forVotes,
          againstVotes: choice === 'against' ? p.againstVotes + 1 : p.againstVotes,
          voted: choice,
        };
      })
    );
    onNotify(`Vote recorded on ${id}`);
  };

  const sidebarItems: Array<{ id: SettingsCategory; label: string; icon: string }> = [
    { id: 'providers', label: 'AI Providers (BYOK)', icon: 'key' },
    { id: 'crew', label: 'CrewAI 4-Agent Flow', icon: 'hub' },
    { id: 'freedom', label: 'Freedom Customizer', icon: 'shield_lock' },
    { id: 'contracts', label: 'Smart Contracts', icon: 'token' },
  ];

  const showSection1 = category === 'providers' || category === 'crew';
  const showSection2 = category === 'providers' || category === 'freedom' || category === 'contracts';

  return (
    <div className="flex-1 grid grid-cols-[240px_1fr] min-h-0">
      {/* Settings Sidebar */}
      <aside
        aria-label="Settings Categories"
        className="bg-surface-container-low border-r border-outline-variant p-gutter-md flex flex-col gap-gutter-xs"
      >
        {sidebarItems.map((item) => {
          const active = category === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategory(item.id)}
              className={`flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded font-label text-label-lg text-left cursor-pointer transition-colors ${
                active
                  ? 'bg-primary/15 text-primary border border-primary/40'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface border border-transparent'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Main Settings Content */}
      <main className="bg-surface-container-lowest p-gutter-xl flex flex-col gap-gutter-xl overflow-y-auto">
        {/* Section 1: BYOK AI Providers & CrewAI */}
        {showSection1 && (
          <section className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-sm flex-wrap">
              <div>
                <h1 className="font-headline text-headline-lg text-on-surface">
                  BYOK AI Providers &amp; CrewAI
                </h1>
                <p className="font-body text-body-md text-on-surface-variant">
                  Configure your active model runtime or local Ollama endpoint, then trigger the 4-agent creative pipeline.
                </p>
              </div>
              <button
                type="button"
                onClick={onRunAiCrew}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  play_circle
                </span>
                <span>Run CrewAI Pipeline</span>
              </button>
            </div>

            {/* 4 Provider Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch">
              <button
                type="button"
                onClick={() => setManifest((p) => ({ ...p, activeProvider: 'gemini' }))}
                className={`text-left rounded bg-surface-container-low border p-gutter-md flex flex-col justify-between gap-gutter-sm cursor-pointer transition-colors ${
                  manifest.activeProvider === 'gemini'
                    ? 'border-primary'
                    : 'border-outline-variant hover:border-primary/60'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <h2 className="font-title text-title-sm text-on-surface">Google Gemini</h2>
                  <span
                    className={`px-gutter-xs py-0.5 rounded-sm font-mono text-mono-sm ${
                      manifest.activeProvider === 'gemini'
                        ? 'bg-primary/15 text-primary'
                        : 'text-outline'
                    }`}
                  >
                    {manifest.activeProvider === 'gemini' ? 'ACTIVE' : 'READY'}
                  </span>
                </div>
                <div className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface-variant">
                  Server Secret · Managed
                </div>
                <span className="font-mono text-mono-sm text-outline">gemini-4-hydrogen</span>
              </button>

              <button
                type="button"
                onClick={() => setManifest((p) => ({ ...p, activeProvider: 'openai' }))}
                className={`text-left rounded bg-surface-container-low border p-gutter-md flex flex-col justify-between gap-gutter-sm cursor-pointer transition-colors ${
                  manifest.activeProvider === 'openai'
                    ? 'border-primary'
                    : 'border-outline-variant hover:border-primary/60'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <h2 className="font-title text-title-sm text-on-surface">OpenAI</h2>
                  <span
                    className={`px-gutter-xs py-0.5 rounded-sm font-mono text-mono-sm ${
                      manifest.activeProvider === 'openai'
                        ? 'bg-primary/15 text-primary'
                        : 'text-outline'
                    }`}
                  >
                    {manifest.activeProvider === 'openai' ? 'ACTIVE' : 'READY'}
                  </span>
                </div>
                <div className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-outline">
                  Server Proxy · Standby
                </div>
                <span className="font-mono text-mono-sm text-outline">gpt-4o</span>
              </button>

              <button
                type="button"
                onClick={() => setManifest((p) => ({ ...p, activeProvider: 'anthropic' }))}
                className={`text-left rounded bg-surface-container-low border p-gutter-md flex flex-col justify-between gap-gutter-sm cursor-pointer transition-colors ${
                  manifest.activeProvider === 'anthropic'
                    ? 'border-primary'
                    : 'border-outline-variant hover:border-primary/60'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <h2 className="font-title text-title-sm text-on-surface">Anthropic Claude</h2>
                  <span
                    className={`px-gutter-xs py-0.5 rounded-sm font-mono text-mono-sm ${
                      manifest.activeProvider === 'anthropic'
                        ? 'bg-primary/15 text-primary'
                        : 'text-outline'
                    }`}
                  >
                    {manifest.activeProvider === 'anthropic' ? 'ACTIVE' : 'READY'}
                  </span>
                </div>
                <div className="w-full px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-outline">
                  Server Proxy · Standby
                </div>
                <span className="font-mono text-mono-sm text-outline">claude-3-7-sonnet</span>
              </button>

              <div
                onClick={() => setManifest((p) => ({ ...p, activeProvider: 'ollama' }))}
                className={`rounded bg-surface-container-low border p-gutter-md flex flex-col justify-between gap-gutter-sm cursor-pointer transition-colors ${
                  manifest.activeProvider === 'ollama'
                    ? 'border-primary'
                    : 'border-outline-variant hover:border-primary/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-title text-title-sm text-on-surface">Local Ollama</h2>
                  <span className="px-gutter-xs py-0.5 rounded-sm bg-surface-container-high font-mono text-mono-sm text-on-surface-variant">
                    {manifest.activeProvider === 'ollama' ? 'ACTIVE' : 'LOCAL'}
                  </span>
                </div>
                <input
                  type="text"
                  aria-label="Ollama local endpoint URL"
                  value={manifest.ollamaEndpoint}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setManifest((p) => ({ ...p, ollamaEndpoint: e.target.value }))}
                  className="px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface-variant focus:border-primary focus:outline-none"
                />
                <span className="font-mono text-mono-sm text-outline">{manifest.ollamaModel}</span>
              </div>
            </div>

            {category === 'crew' && (
              <div className="rounded bg-surface-container-low border border-outline-variant p-gutter-md grid grid-cols-1 md:grid-cols-4 gap-gutter-md">
                {[
                  { role: '01. Art Director', desc: 'Balances artboard composition, hierarchy, and contrast.' },
                  { role: '02. Color Specialist', desc: 'Tunes LUT profiles, EV exposure, and highlight roll-off.' },
                  { role: '03. Motion Editor', desc: 'Paces timeline cuts, transitions, and timed captions.' },
                  { role: '04. Sound Designer', desc: 'Shapes 3-band EQ, dotted stereo delay, and limiting.' },
                ].map((agent) => (
                  <div key={agent.role} className="flex flex-col gap-gutter-xs">
                    <span className="font-title text-title-sm text-primary">{agent.role}</span>
                    <p className="font-body text-body-sm text-on-surface-variant">{agent.desc}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Section 2: Blockchain & Decentralization Freedom Customizer */}
        {showSection2 && (
          <section className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-sm flex-wrap">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Freedom Customizer &amp; Smart Contracts
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Override RPC endpoints, contract addresses, and decentralized storage backends, or import/export a JSON manifest.
                </p>
              </div>
              <div className="flex items-center gap-gutter-sm shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportJson}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-gutter-md py-gutter-xs rounded bg-surface-container-high border border-outline-variant font-label text-label-lg text-on-surface hover:border-primary whitespace-nowrap cursor-pointer"
                >
                  Import JSON
                </button>
                <button
                  type="button"
                  onClick={onExportManifest}
                  className="px-gutter-md py-gutter-xs rounded bg-surface-container-high border border-outline-variant font-label text-label-lg text-primary hover:border-primary whitespace-nowrap cursor-pointer"
                >
                  Export Manifest
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md items-stretch">
              {manifest.contracts.map((contract) => (
                <article
                  key={contract.id}
                  className="rounded bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-md"
                >
                  <header className="flex items-center justify-between gap-gutter-sm">
                    <div className="min-w-0">
                      <h3 className="font-title text-title-sm text-on-surface truncate">
                        {contract.name}
                      </h3>
                      <p className="font-body text-body-sm text-on-surface-variant truncate">
                        {contract.subtitle}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-mono-sm shrink-0 ${
                        contract.actionLabel === 'Vote' ? 'text-secondary' : 'text-primary'
                      }`}
                    >
                      {contract.address}
                    </span>
                  </header>

                  <div className="px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface-variant truncate">
                    {contract.detailLine}
                  </div>

                  <footer className="flex items-center justify-between pt-gutter-sm border-t border-outline-variant">
                    <span className="font-mono text-mono-sm text-outline">{contract.footerLeft}</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (contract.actionLabel === 'Override') setEditingContract({ ...contract });
                        else if (contract.actionLabel === 'Inspect') setInspectingContract(contract);
                        else setVotingOpen(true);
                      }}
                      className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-lg cursor-pointer transition-colors ${
                        contract.actionLabel === 'Override'
                          ? 'bg-primary text-on-primary hover:bg-primary-container'
                          : 'bg-surface-container-high border border-outline-variant text-on-surface hover:border-primary'
                      }`}
                    >
                      {contract.actionLabel}
                    </button>
                  </footer>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Contract Override Modal */}
      {editingContract && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-gutter-lg"
          onClick={() => setEditingContract(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveContractOverride}
            className="w-full max-w-md rounded bg-surface-container-low border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
              <h3 className="font-headline text-headline-md text-on-surface">
                Override {editingContract.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingContract(null)}
                className="text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">Contract Address</span>
              <input
                type="text"
                value={editingContract.address}
                onChange={(e) => setEditingContract({ ...editingContract, address: e.target.value })}
                className="px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">RPC Endpoint</span>
              <input
                type="text"
                value={editingContract.rpcUrl}
                onChange={(e) => setEditingContract({ ...editingContract, rpcUrl: e.target.value })}
                className="px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">Storage Backend</span>
              <input
                type="text"
                value={editingContract.storageBackend}
                onChange={(e) =>
                  setEditingContract({ ...editingContract, storageBackend: e.target.value })
                }
                className="px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </label>

            <div className="flex justify-end gap-gutter-sm pt-gutter-sm">
              <button
                type="button"
                onClick={() => setEditingContract(null)}
                className="px-gutter-md py-gutter-xs rounded-sm bg-surface-container border border-outline-variant font-label text-label-lg text-on-surface cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-gutter-md py-gutter-xs rounded-sm bg-primary text-on-primary font-label text-label-lg cursor-pointer"
              >
                Save Override
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inspect Subscription Modal */}
      {inspectingContract && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-gutter-lg"
          onClick={() => setInspectingContract(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded bg-surface-container-low border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
              <h3 className="font-headline text-headline-md text-on-surface">
                {inspectingContract.name}
              </h3>
              <button
                type="button"
                onClick={() => setInspectingContract(null)}
                className="text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="flex flex-col gap-gutter-sm font-mono text-mono-sm">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Contract</span>
                <span className="text-primary">{inspectingContract.address}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Network</span>
                <span className="text-on-surface">Polygon PoS (Chain 137)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Pass State</span>
                <span className="text-primary">Active Creator Pro</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Storage</span>
                <span className="text-on-surface">{inspectingContract.storageBackend}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInspectingContract(null)}
              className="self-end px-gutter-md py-gutter-xs rounded-sm bg-primary text-on-primary font-label text-label-lg cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* DAO Voting Modal */}
      {votingOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-gutter-lg"
          onClick={() => setVotingOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded bg-surface-container-low border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
              <h3 className="font-headline text-headline-md text-on-surface">
                CribbleDAO.sol · Open Proposals
              </h3>
              <button
                type="button"
                onClick={() => setVotingOpen(false)}
                className="text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="flex flex-col gap-gutter-sm">
              {proposals.map((prop) => (
                <div
                  key={prop.id}
                  className="rounded bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-mono text-mono-sm text-secondary">{prop.id}</span>
                    <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {prop.forVotes} For · {prop.againstVotes} Against
                    </span>
                  </div>
                  <p className="font-title text-title-sm text-on-surface">{prop.title}</p>
                  <div className="flex items-center gap-gutter-sm">
                    <button
                      type="button"
                      disabled={Boolean(prop.voted)}
                      onClick={() => handleVote(prop.id, 'for')}
                      className="px-gutter-sm py-gutter-xs rounded-sm bg-primary/15 border border-primary text-primary font-label text-label-md disabled:opacity-50 cursor-pointer"
                    >
                      {prop.voted === 'for' ? 'Voted For' : 'Vote For'}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(prop.voted)}
                      onClick={() => handleVote(prop.id, 'against')}
                      className="px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant text-on-surface-variant font-label text-label-md disabled:opacity-50 cursor-pointer"
                    >
                      {prop.voted === 'against' ? 'Voted Against' : 'Vote Against'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
