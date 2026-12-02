/* ═══════════════════════════════════════════════════════════════════
   blockchain-service.ts — High-Level Web3 Operations for Cribble
   Reads user-overridable contract addresses from useCustomizationStore
   so users have full decentralized freedom of choice.
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import { parseEther } from 'ethers';
import {
  computeDesignHash, connectWallet, DAO_ABI, getContract, NFT_ABI, SUBSCRIPTION_ABI,
} from '@/lib/blockchain';
import { useCustomizationStore } from '@/stores/customization-store';
import type { SubscriptionTier } from '@/types';

const TIER_INDEX: Record<SubscriptionTier, number> = { free: 0, pro: 1, enterprise: 2 };
const TIER_ETH_PRICE: Record<SubscriptionTier, string> = { free: '0', pro: '0.01', enterprise: '0.05' };

class BlockchainService {
  private getContracts() {
    const cfg = useCustomizationStore.getState();
    return {
      subscription: cfg.subscriptionContract,
      nft: cfg.nftContract,
      dao: cfg.daoContract,
    };
  }

  async subscribe(tier: SubscriptionTier): Promise<{ txHash: string }> {
    const { subscription } = this.getContracts();
    await connectWallet();
    const contract = await getContract(subscription, SUBSCRIPTION_ABI, true);
    const value = parseEther(TIER_ETH_PRICE[tier]);
    const tx = await contract.subscribe(TIER_INDEX[tier], { value });
    const receipt = await tx.wait();
    return { txHash: receipt?.hash || tx.hash };
  }

  async getSubscription(userAddress: string): Promise<{ tier: SubscriptionTier; expiresAt: string; active: boolean }> {
    const { subscription } = this.getContracts();
    if (!subscription) {
      return { tier: 'free', expiresAt: '', active: false };
    }
    const contract = await getContract(subscription, SUBSCRIPTION_ABI, false);
    const [tierNum, , endDate, active] = await contract.getSubscription(userAddress);
    const tiers: SubscriptionTier[] = ['free', 'pro', 'enterprise'];
    return {
      tier: tiers[Number(tierNum)] || 'free',
      expiresAt: Number(endDate) > 0 ? new Date(Number(endDate) * 1000).toISOString() : '',
      active: Boolean(active),
    };
  }

  async mintDesign(designJson: string, tokenURI: string, royaltyPercent = 5): Promise<{ txHash: string }> {
    const { nft } = this.getContracts();
    await connectWallet();
    const contract = await getContract(nft, NFT_ABI, true);
    const hash = computeDesignHash(designJson);
    const royaltyBps = Math.min(2000, Math.max(0, Math.round(royaltyPercent * 100)));
    const tx = await contract.mintDesign(tokenURI, hash, royaltyBps);
    const receipt = await tx.wait();
    return { txHash: receipt?.hash || tx.hash };
  }

  async createProposal(description: string, durationHours = 72): Promise<{ txHash: string }> {
    const { dao } = this.getContracts();
    await connectWallet();
    const contract = await getContract(dao, DAO_ABI, true);
    const tx = await contract.createProposal(description, durationHours * 3600);
    const receipt = await tx.wait();
    return { txHash: receipt?.hash || tx.hash };
  }

  async vote(proposalId: number, support: boolean): Promise<{ txHash: string }> {
    const { dao } = this.getContracts();
    await connectWallet();
    const contract = await getContract(dao, DAO_ABI, true);
    const tx = await contract.vote(proposalId, support);
    const receipt = await tx.wait();
    return { txHash: receipt?.hash || tx.hash };
  }

  async registerCustomModule(name: string, manifestURI: string): Promise<{ txHash: string }> {
    const { dao } = this.getContracts();
    await connectWallet();
    const contract = await getContract(dao, DAO_ABI, true);
    const tx = await contract.registerCustomModule(name, manifestURI);
    const receipt = await tx.wait();
    return { txHash: receipt?.hash || tx.hash };
  }
}

export const blockchainService = new BlockchainService();

export function useBlockchain() {
  return blockchainService;
}
