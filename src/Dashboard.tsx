// GHOST dashboard: live token data from Helius DAS, the Solana network, and the connected wallet's holdings (read-only).
import { useEffect, useState } from 'react'
import { COIN } from './lib/coin'
import { getAsset, type Asset } from './lib/helius'
import { solBalance, tokenHoldings, connection, type TokenHolding } from './lib/solana'
import { useReadOnlyWallet } from './wallet/WalletProvider'

function short(s: string) {
  return s.length > 12 ? `${s.slice(0, 4)}…${s.slice(-4)}` : s
}

function usd(n: number | undefined | null, digits = 2) {
  if (n === undefined || n === null || !Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: digits, minimumFractionDigits: digits })
}

function num(n: number | undefined | null, digits = 0) {
  if (n === undefined || n === null || !Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', { maximumFractionDigits: digits })
}

function useToken(mint: string) {
  const [asset, setAsset] = useState<Asset | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!mint) return
    let live = true
    const read = async () => {
      try {
        const a = await getAsset(mint)
        if (live) { setAsset(a); setError(false) }
      } catch { if (live) setError(true) }
    }
    void read()
    const id = setInterval(read, 30000)
    return () => { live = false; clearInterval(id) }
  }, [mint])
  return { asset, error }
}

function useNetwork() {
  const [tps, setTps] = useState<number | null>(null)
  const [epoch, setEpoch] = useState<number | null>(null)
  useEffect(() => {
    let live = true
    const read = async () => {
      try {
        const [samples, info] = await Promise.all([
          connection.getRecentPerformanceSamples(4),
          connection.getEpochInfo(),
        ])
        const s = samples.filter(x => x.numSlots > 0)
        const avg = s.length ? s.reduce((a, x) => a + x.numTransactions / x.samplePeriodSecs, 0) / s.length : null
        if (live) { setTps(avg === null ? null : Math.round(avg)); setEpoch(info.epoch) }
      } catch { /* keep last values */ }
    }
    void read()
    const id = setInterval(read, 15000)
    return () => { live = false; clearInterval(id) }
  }, [])
  return { tps, epoch }
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card p-5">
      <p className="label">{label}</p>
      <p className="value num mt-2 text-2xl">{value}</p>
      {sub && <p className="num mt-1 text-[12px] text-[var(--color-faint)]">{sub}</p>}
    </div>
  )
}

export function Dashboard() {
  const { asset, error } = useToken(COIN.mint)
  const { tps, epoch } = useNetwork()
  const wallet = useReadOnlyWallet()
  const [holdings, setHoldings] = useState<TokenHolding[] | null>(null)
  const [sol, setSol] = useState<number | null>(null)
  const [walletError, setWalletError] = useState(false)

  useEffect(() => {
    if (!wallet.publicKey) { setHoldings(null); setSol(null); return }
    let live = true
    const read = async () => {
      try {
        const [h, b] = await Promise.all([tokenHoldings(wallet.publicKey!), solBalance(wallet.publicKey!)])
        if (live) { setHoldings(h); setSol(b); setWalletError(false) }
      } catch { if (live) setWalletError(true) }
    }
    void read()
    const id = setInterval(read, 30000)
    return () => { live = false; clearInterval(id) }
  }, [wallet.publicKey])

  const info = asset?.token_info
  const price = info?.price_info?.price_per_token
  const supply = (info as { supply?: number } | undefined)?.supply
  const decimals = info?.decimals ?? 0
  const mcap = price !== undefined && supply !== undefined ? price * (supply / 10 ** decimals) : undefined
  const ghost = holdings?.find(h => h.mint === COIN.mint)

  return (
    <section id="dashboard" className="mt-16">
      <p className="eyebrow mb-4">[ Dashboard ]</p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Price" value={usd(price, price && price < 0.01 ? 6 : 2)} sub={COIN.mint ? (error ? 'Feed unavailable' : `$${COIN.symbol}`) : 'Not launched'} />
        <Stat label="Market cap" value={usd(mcap, 0)} sub={supply !== undefined ? `Supply ${num(supply / 10 ** decimals)}` : undefined} />
        <Stat label="Solana TPS" value={tps === null ? '…' : num(tps)} sub="Last 4 samples" />
        <Stat label="Epoch" value={epoch === null ? '…' : num(epoch)} sub="Current Solana epoch" />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <p className="eyebrow">Your wallet</p>
            {wallet.connected && wallet.address && (
              <span className="num text-[12px] text-[var(--color-faint)]">{short(wallet.address)}</span>
            )}
          </div>
          {!wallet.connected ? (
            <p className="mt-4 text-[15px] text-[var(--color-muted)]">
              Connect a wallet (top right) to see your SOL and token holdings. Read-only: nothing is signed or sent.
            </p>
          ) : walletError ? (
            <p className="mt-4 text-[15px] text-[var(--color-muted)]">Could not read this wallet right now.</p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="tile p-4">
                <p className="label">SOL</p>
                <p className="value num mt-1 text-xl">{sol === null ? '…' : num(sol, 4)}</p>
              </div>
              <div className="tile p-4">
                <p className="label">${COIN.symbol} held</p>
                <p className="value num mt-1 text-xl">{ghost ? num(ghost.amount, 2) : holdings === null ? '…' : '0'}</p>
              </div>
              {holdings && holdings.filter(h => h.mint !== COIN.mint).slice(0, 5).length > 0 && (
                <div className="tile p-4 sm:col-span-2">
                  <p className="label">Other tokens</p>
                  <ul className="mt-2 space-y-1.5">
                    {holdings.filter(h => h.mint !== COIN.mint).slice(0, 5).map(h => (
                      <li key={h.mint} className="num flex justify-between text-[13px]">
                        <span className="text-[var(--color-muted)]">{short(h.mint)}</span>
                        <span>{num(h.amount, 2)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="card p-6">
          <p className="eyebrow">Links</p>
          <div className="mt-4 flex flex-col gap-2">
            {COIN.mint && (
              <a className="btn btn-primary" href={`https://pump.fun/coin/${COIN.mint}`} target="_blank" rel="noreferrer">Trade on pump.fun</a>
            )}
            {COIN.mint && (
              <a className="btn" href={`https://solscan.io/token/${COIN.mint}`} target="_blank" rel="noreferrer">View on Solscan</a>
            )}
            {!COIN.mint && <p className="text-[14px] text-[var(--color-muted)]">Links appear at launch.</p>}
          </div>
        </div>
      </div>
    </section>
  )
}
