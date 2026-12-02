/* ═══════════════════════════════════════════════════════════════════
   DAOGovernancePanel — Community Governance Proposals & Voting
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useState } from 'react';
import { Vote, Plus } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { blockchainService } from '@/services/blockchain-service';
import { toast } from 'sonner';

export function DAOGovernancePanel() {
  const [proposalText, setProposalText] = useState('');
  const [proposalId, setProposalId] = useState('1');
  const [submitting, setSubmitting] = useState(false);

  const handlePropose = async () => {
    if (!proposalText.trim()) return;
    setSubmitting(true);
    try {
      const { txHash } = await blockchainService.createProposal(proposalText.trim(), 72);
      setProposalText('');
      toast.success(`DAO Proposal submitted (${txHash.slice(0, 10)}...)`);
    } catch (err) {
      toast.error((err as Error).message || 'Could not submit DAO proposal');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (support: boolean) => {
    try {
      const { txHash } = await blockchainService.vote(Number(proposalId) || 1, support);
      toast.success(`Vote cast on proposal #${proposalId} (${txHash.slice(0, 10)}...)`);
    } catch (err) {
      toast.error((err as Error).message || 'Voting failed');
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-surface-900 border border-white/10 space-y-4">
      <div>
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Vote className="w-4 h-4 text-brand-400" /> CribbleDAO Governance
        </h3>
        <p className="text-xs text-white/55">Propose new editor plugins, filter packs, or protocol changes via CribbleDAO.sol.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-4 rounded-xl text-surface-900">
        <div className="space-y-2.5">
          <Input
            label="New Governance Proposal"
            value={proposalText}
            onChange={(e) => setProposalText(e.target.value)}
            placeholder="e.g., Approve LUT Pack v3 on Registry"
          />
          <Button size="sm" variant="primary" loading={submitting} onClick={handlePropose}>
            <Plus className="w-3.5 h-3.5" /> Create Proposal (72h)
          </Button>
        </div>

        <div className="space-y-2.5">
          <Input
            label="Vote on Proposal ID"
            type="number"
            min={1}
            value={proposalId}
            onChange={(e) => setProposalId(e.target.value)}
          />
          <div className="flex gap-2">
            <Button size="sm" variant="primary" className="flex-1" onClick={() => handleVote(true)}>Vote For</Button>
            <Button size="sm" variant="danger" className="flex-1" onClick={() => handleVote(false)}>Vote Against</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
