/* ═══════════════════════════════════════════════════════════════════
   SubscriptionPanel — On-Chain Subscription Tiers & Mint Provenance
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useState } from 'react';
import { Check, Shield, Sparkles } from 'lucide-react';
import { Button, Badge } from '@/components/ui';
import { SUBSCRIPTION_TIERS } from '@/lib/constants';
import { blockchainService } from '@/services/blockchain-service';
import type { SubscriptionTier } from '@/types';
import { toast } from 'sonner';

export function SubscriptionPanel() {
  const [currentTier, setCurrentTier] = useState<SubscriptionTier>('free');
  const [pendingTier, setPendingTier] = useState<SubscriptionTier | null>(null);
  const [lastTx, setLastTx] = useState<string | null>(null);

  const handleSubscribe = async (tier: SubscriptionTier) => {
    if (tier === 'free') {
      setCurrentTier('free');
      toast.info('Using Free decentralized tier');
      return;
    }
    setPendingTier(tier);
    try {
      const { txHash } = await blockchainService.subscribe(tier);
      setCurrentTier(tier);
      setLastTx(txHash);
      toast.success(`Subscribed to ${tier.toUpperCase()} on-chain!`);
    } catch (err) {
      toast.error((err as Error).message || 'Transaction failed');
    } finally {
      setPendingTier(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-cyan-400" /> Decentralized Subscriptions
          </h3>
          <p className="text-xs text-white/55">Verified directly by CribbleSubscription.sol — no centralized billing lock-in.</p>
        </div>
        <Badge variant="brand">Active: {currentTier.toUpperCase()}</Badge>
      </div>

      {lastTx && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-300 truncate">
          Last Tx Hash: {lastTx}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SUBSCRIPTION_TIERS.map(tier => {
          const isCurrent = currentTier === tier.id;
          return (
            <div
              key={tier.id}
              className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 transition-all ${
                isCurrent ? 'bg-surface-900 border-brand-400 ring-1 ring-brand-400/40' : 'bg-surface-900/75 border-white/10'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-base font-bold text-white">{tier.name}</h4>
                  {tier.id === 'pro' && <Sparkles className="w-4 h-4 text-brand-400" />}
                </div>
                <div className="text-2xl font-extrabold text-white">
                  {tier.price === '0' ? 'Free' : `${tier.price} ETH`}
                  {tier.price !== '0' && <span className="text-xs font-normal text-white/50"> / 30 days</span>}
                </div>
                <ul className="space-y-2 pt-2 border-t border-white/10">
                  {tier.features.map(feat => (
                    <li key={feat} className="text-xs text-white/75 flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      {feat}
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                size="sm"
                variant={isCurrent ? 'secondary' : 'primary'}
                loading={pendingTier === tier.id}
                onClick={() => handleSubscribe(tier.id)}
                className="w-full"
              >
                {isCurrent ? 'Current Plan' : `Select ${tier.name}`}
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
