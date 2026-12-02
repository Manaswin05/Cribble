/* ═══════════════════════════════════════════════════════════════════
   WalletConnect — Web3 Wallet & Network Switcher
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useEffect, useState } from 'react';
import { Wallet, LogOut, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui';
import { connectWallet, hasInjectedWallet, switchNetwork } from '@/lib/blockchain';
import { useCustomizationStore } from '@/stores/customization-store';
import type { WalletState } from '@/types';
import { toast } from 'sonner';

export function WalletConnect() {
  const { customChainId } = useCustomizationStore();
  const [wallet, setWallet] = useState<WalletState>({
    address: null,
    chainId: null,
    connected: false,
    balance: '0.0000',
  });
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    if (!hasInjectedWallet() || !window.ethereum?.on) return;
    const onAccounts = (accs: unknown) => {
      const list = Array.isArray(accs) ? accs : [];
      if (list.length === 0) {
        setWallet({ address: null, chainId: null, connected: false, balance: '0.0000' });
      }
    };
    const onChain = () => {
      if (wallet.connected) handleConnect();
    };
    window.ethereum.on('accountsChanged', onAccounts);
    window.ethereum.on('chainChanged', onChain);
    return () => {
      window.ethereum?.removeListener?.('accountsChanged', onAccounts);
      window.ethereum?.removeListener?.('chainChanged', onChain);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallet.connected]);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      const info = await connectWallet();
      setWallet({ address: info.address, chainId: info.chainId, connected: true, balance: info.balance });
      toast.success('Wallet connected');
    } catch (err) {
      toast.error((err as Error).message || 'Wallet connection failed');
    } finally {
      setConnecting(false);
    }
  };

  const handleSwitch = async () => {
    try {
      await switchNetwork(customChainId);
      await handleConnect();
    } catch (err) {
      toast.error((err as Error).message || 'Could not switch network');
    }
  };

  const wrongChain = wallet.connected && wallet.chainId !== null && wallet.chainId !== customChainId;

  if (!wallet.connected || !wallet.address) {
    return (
      <div className="p-5 rounded-2xl bg-surface-900 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-500/20 text-brand-300 flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Web3 Wallet (Decentralized Identity)</h3>
            <p className="text-xs text-white/55">Connect MetaMask or any EVM wallet for subscriptions, NFT minting & DAO votes.</p>
          </div>
        </div>
        <Button variant="primary" size="sm" loading={connecting} onClick={handleConnect}>
          <Wallet className="w-4 h-4" /> Connect Wallet
        </Button>
      </div>
    );
  }

  const truncated = `${wallet.address.slice(0, 6)}...${wallet.address.slice(-4)}`;

  return (
    <div className="p-5 rounded-2xl bg-surface-900 border border-brand-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <span className={`w-2.5 h-2.5 rounded-full ${wrongChain ? 'bg-red-500' : 'bg-emerald-400'}`} />
        <div>
          <div className="text-sm font-bold font-mono text-white">{truncated}</div>
          <div className="text-xs text-white/60">
            Balance: <span className="font-mono text-cyan-300">{wallet.balance} ETH</span> · Chain #{wallet.chainId}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {wrongChain && (
          <Button size="xs" variant="danger" onClick={handleSwitch}>
            <AlertTriangle className="w-3.5 h-3.5" /> Switch to Chain {customChainId}
          </Button>
        )}
        <Button size="xs" variant="secondary" onClick={handleConnect}>
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </Button>
        <Button
          size="xs"
          variant="outline"
          className="text-white border-white/20 hover:bg-white/10"
          onClick={() => setWallet({ address: null, chainId: null, connected: false, balance: '0.0000' })}
        >
          <LogOut className="w-3.5 h-3.5" /> Disconnect
        </Button>
      </div>
    </div>
  );
}
