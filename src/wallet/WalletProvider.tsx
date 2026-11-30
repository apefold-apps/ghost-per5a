// Wallet connect, read-only. Visitors can connect a Solana wallet (Phantom, Solflare, Backpack and any other that
// supports Wallet Standard are found automatically) so the app can show their address and holdings.
//
// ApeFold rule: coin apps never ask a wallet to sign anything. useReadOnlyWallet() gives the app what it needs and
// nothing that signs. Code that signs or sends transactions or messages is refused when it's written and blocks the
// freeze.
import { useMemo, type ReactNode } from 'react'
import { ConnectionProvider, WalletProvider as AdapterProvider, useWallet } from '@solana/wallet-adapter-react'
import { RPC_URL } from '../lib/solana'

export function WalletProvider({ children }: { children: ReactNode }) {
  // An empty list: Wallet Standard wallets register themselves.
  const wallets = useMemo(() => [], [])
  return (
    <ConnectionProvider endpoint={RPC_URL}>
      <AdapterProvider wallets={wallets} autoConnect>
        {children}
      </AdapterProvider>
    </ConnectionProvider>
  )
}

/** The connected wallet, read-only: its address, the wallets on this device, connect and disconnect. */
export function useReadOnlyWallet() {
  const w = useWallet()
  return {
    publicKey: w.publicKey,
    address: w.publicKey?.toBase58() ?? null,
    connected: w.connected,
    connecting: w.connecting,
    walletName: w.wallet?.adapter.name ?? null,
    /** Wallets found on this device, by name. */
    available: w.wallets.filter(x => x.readyState === 'Installed' || x.readyState === 'Loadable').map(x => x.adapter.name),
    connect: (name: string) => w.select(name as Parameters<typeof w.select>[0]),
    disconnect: () => w.disconnect(),
  }
}
