/* ═══════════════════════════════════════════════════════════════════
   blockchain.ts — Web3 / Ethers v6 Utilities & Contract ABIs
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import { BrowserProvider, Contract, formatEther, keccak256, toUtf8Bytes } from 'ethers';

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on?: (event: string, cb: (...args: unknown[]) => void) => void;
      removeListener?: (event: string, cb: (...args: unknown[]) => void) => void;
    };
  }
}

export const SUBSCRIPTION_ABI = [
  'function subscribe(uint8 tier) external payable',
  'function renewSubscription() external payable',
  'function cancelSubscription() external',
  'function getSubscription(address user) external view returns (uint8 tier, uint256 startDate, uint256 endDate, bool active)',
  'function tierPrices(uint8 tier) external view returns (uint256)',
];

export const NFT_ABI = [
  'function mintDesign(string tokenURI, bytes32 designHash, uint96 royaltyBps) external returns (uint256)',
  'function listForSale(uint256 tokenId, uint256 price) external',
  'function delistDesign(uint256 tokenId) external',
  'function buyDesign(uint256 tokenId) external payable',
  'function nextTokenId() external view returns (uint256)',
];

export const DAO_ABI = [
  'function createProposal(string description, uint256 durationSeconds) external returns (uint256)',
  'function vote(uint256 proposalId, bool support) external',
  'function executeProposal(uint256 proposalId) external',
  'function registerCustomModule(string name, string manifestURI) external returns (uint256)',
  'function nextProposalId() external view returns (uint256)',
  'function proposals(uint256 id) external view returns (string description, address creator, uint256 forVotes, uint256 againstVotes, uint256 startTime, uint256 endTime, bool executed)',
];

export function hasInjectedWallet(): boolean {
  return typeof window !== 'undefined' && Boolean(window.ethereum);
}

export async function connectWallet(): Promise<{ address: string; chainId: number; balance: string }> {
  if (!hasInjectedWallet()) {
    throw new Error('MetaMask or an injected Web3 wallet was not found in this browser.');
  }
  const provider = new BrowserProvider(window.ethereum!);
  await provider.send('eth_requestAccounts', []);
  const signer = await provider.getSigner();
  const address = await signer.getAddress();
  const network = await provider.getNetwork();
  const bal = await provider.getBalance(address);
  return {
    address,
    chainId: Number(network.chainId),
    balance: Number(formatEther(bal)).toFixed(4),
  };
}

export async function getBalance(address: string): Promise<string> {
  if (!hasInjectedWallet()) return '0.0000';
  const provider = new BrowserProvider(window.ethereum!);
  const bal = await provider.getBalance(address);
  return Number(formatEther(bal)).toFixed(4);
}

export async function switchNetwork(chainId: number): Promise<void> {
  if (!hasInjectedWallet()) throw new Error('No Web3 wallet detected');
  const hexChainId = `0x${chainId.toString(16)}`;
  await window.ethereum!.request({
    method: 'wallet_switchEthereumChain',
    params: [{ chainId: hexChainId }],
  });
}

export async function getContract(address: string, abi: string[], withSigner = true): Promise<Contract> {
  if (!hasInjectedWallet()) throw new Error('No Web3 wallet detected');
  if (!address || !address.startsWith('0x')) {
    throw new Error('Contract address is not configured. Set your contract address in Settings -> Decentralization.');
  }
  const provider = new BrowserProvider(window.ethereum!);
  if (withSigner) {
    const signer = await provider.getSigner();
    return new Contract(address, abi, signer);
  }
  return new Contract(address, abi, provider);
}

export function computeDesignHash(jsonPayload: string): string {
  return keccak256(toUtf8Bytes(jsonPayload));
}
