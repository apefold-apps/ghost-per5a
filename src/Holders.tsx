// Holders section: the largest GHOST accounts (from the chain) and a read-only "your wallet" check.
import { useEffect, useState } from 'react'
import { COIN } from './lib/coin'
import { num, short, useHolders, type Curve } from './lib/ghostData'
import { solBalance, balanceOf } from './lib/solana'
import { useReadOnlyWallet } from './wallet/WalletProvider'
import { ConnectButton } from './wallet/ConnectButton'

function TopHolders({ supply }: { supply: number | null }) {
  const { holders, error } = useHolders()
  const total = supply ?? 1_000_000_000
  return (
    <div className="card p-5 sm:p-6 lg:col-span-3">
      <div className="flex items-center justify-between">
        <p className="label">Top 10 holders</p>
        <span className="num text-xs text-faint">% of supply</span>
      </div>
      {!holders ? (
        <p className="mt-4 text-sm text-muted">{error ? 'Holder list unavailable right now.' : 'Loading holders…'}</p>
      ) : (
        <ol className="mt-3 divide-y divide-line">
          {holders.map((h, i) => {
            const pct = (h.amount / total) * 100
            return (
              <li key={h.address} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="num w-5 shrink-0 text-xs text-faint">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <a
                      href={`https://solscan.io/account/${h.address}`}
                      target="_blank"
                      rel="noreferrer"
                      className="num truncate hover:text-[var(--ghost)]"
                    >
                      {short(h.address)}
                    </a>
                    {h.isCurve && (
                      <span className="shrink-0 rounded-md bg-[rgba(134,242,60,0.12)] px-2 py-0.5 text-xs font-semibold text-[var(--ghost)]">
                        Bonding curve
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-[var(--ghost)]/80"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
                <span className="num w-16 shrink-0 text-right">{pct.toFixed(2)}%</span>
              </li>
            )
          })}
        </ol>
      )}
      <p className="mt-3 text-xs text-faint">The bonding curve holds the unsold supply, so it usually tops the list. Holder data can lag behind the latest trades.</p>
    </div>
  )
}

function YourWallet({ curve }: { curve: Curve | null }) {
  const wallet = useReadOnlyWallet()
  const [ghost, setGhost] = useState<number | null>(null)
  const [sol, setSol] = useState<number | null>(null)
  const [err, setErr] = useState(false)

  useEffect(() => {
    if (!wallet.publicKey) {
      setGhost(null)
      setSol(null)
      return
    }
    let live = true
    const read = async () => {
      try {
        const [g, s] = await Promise.all([balanceOf(wallet.publicKey!, COIN.mint), solBalance(wallet.publicKey!)])
        if (live) {
          setGhost(g)
          setSol(s)
          setErr(false)
        }
      } catch {
        if (live) setErr(true)
      }
    }
    void read()
    const id = setInterval(read, 20000)
    return () => {
      live = false
      clearInterval(id)
    }
  }, [wallet.publicKey])

  const share = ghost !== null && curve ? (ghost / curve.supply) * 100 : null
  const worth = ghost !== null && curve ? ghost * curve.price : null

  return (
    <div className="card flex flex-col p-5 sm:p-6 lg:col-span-2">
      <p className="label">Your bag</p>
      {!wallet.connected ? (
        <div className="mt-4 flex flex-1 flex-col items-start justify-between gap-6">
          <p className="text-muted">
            Connect a wallet to see how much ${COIN.symbol} you hold. It's read-only: nothing is ever signed or sent.
          </p>
          <ConnectButton />
        </div>
      ) : err ? (
        <p className="mt-4 text-muted">Could not read this wallet right now.</p>
      ) : (
        <div className="mt-4 flex flex-1 flex-col gap-3">
          <div className="tile p-4">
            <p className="label">${COIN.symbol} held</p>
            <p className="value num mt-2 break-all text-2xl text-[var(--ghost)]">{ghost === null ? '…' : num(ghost, 2)}</p>
            <p className="num mt-1 text-xs text-faint">
              {share !== null ? `${share.toFixed(4)}% of supply` : '\u00a0'}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="tile p-4">
              <p className="label">Worth</p>
              <p className="value num mt-2 truncate">{worth === null ? '…' : `${num(worth, 3)} SOL`}</p>
            </div>
            <div className="tile p-4">
              <p className="label">Wallet SOL</p>
              <p className="value num mt-2 truncate">{sol === null ? '…' : num(sol, 3)}</p>
            </div>
          </div>
          <div className="mt-auto flex items-center justify-between gap-3 pt-2">
            <span className="num truncate text-xs text-faint">{wallet.address ? short(wallet.address) : ''}</span>
            <ConnectButton />
          </div>
        </div>
      )}
    </div>
  )
}

export function Holders({ curve }: { curve: Curve | null }) {
  return (
    <section id="holders" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-14 sm:px-8">
      <div className="mb-6">
        <p className="eyebrow">Holders</p>
        <h2 className="mt-2 text-3xl font-bold md:text-4xl">Who's haunting the chart.</h2>
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <TopHolders supply={curve?.supply ?? null} />
        <YourWallet curve={curve} />
      </div>
    </section>
  )
}
