// GHOST's app: a styled landing page with a live dashboard, chain data and a read-only wallet view.
import { useEffect, useState } from 'react'
import { COIN } from './lib/coin'
import { connection } from './lib/solana'
import { ConnectButton } from './wallet/ConnectButton'
import { Dashboard } from './Dashboard'
import { LiveChart } from './Chart'

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t) }, [ms])
  return now
}

function countdown(secs: number) {
  if (secs <= 0) return 'Fold is live'
  const d = Math.floor(secs / 86400), h = Math.floor((secs % 86400) / 3600)
  const m = Math.floor((secs % 3600) / 60), s = secs % 60
  if (d) return `${d}d ${h}h ${String(m).padStart(2, '0')}m`
  if (h) return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`
  return `${m}:${String(s).padStart(2, '0')}`
}

function useSlot() {
  const [slot, setSlot] = useState<number | null>(null)
  const [ms, setMs] = useState<number | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    let live = true
    const read = async () => {
      const t = performance.now()
      try {
        const s = await connection.getSlot()
        if (live) { setSlot(s); setMs(Math.round(performance.now() - t)); setError(false) }
      } catch { if (live) setError(true) }
    }
    void read()
    const id = setInterval(read, 4000)
    return () => { live = false; clearInterval(id) }
  }, [])
  return { slot, ms, error }
}

export function App() {
  const now = useNow()
  const { slot, ms, error } = useSlot()
  const left = COIN.freezeAt ? COIN.freezeAt - Math.floor(now / 1000) : null
  const pump = COIN.mint ? `https://pump.fun/coin/${COIN.mint}` : null

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Ambient glow behind the hero */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px]"
        style={{ background: 'radial-gradient(60% 55% at 50% 0%, rgb(211 215 222 / 0.16), transparent 70%)' }}
      />

      <div className="relative mx-auto max-w-5xl px-4 pb-20 sm:px-6">
        <header className="flex h-16 items-center justify-between">
          <span className="label">${COIN.symbol} · Fold 4</span>
          <ConnectButton />
        </header>

        <section className="flex flex-col items-center pt-10 text-center sm:pt-16">
          {COIN.image && (
            <div className="relative">
              <div
                aria-hidden
                className="absolute -inset-6 rounded-full blur-2xl"
                style={{ background: 'radial-gradient(closest-side, rgb(255 255 255 / 0.22), transparent)' }}
              />
              <img
                src={COIN.image}
                alt={COIN.name}
                className="relative size-36 rounded-3xl border border-[var(--color-line)] object-cover shadow-[0_30px_60px_-30px_rgb(0_0_0_/_0.9)] sm:size-44"
              />
            </div>
          )}
          <p className="eyebrow mt-8">[ The ghost is in the fold ]</p>
          <h1 className="mt-3 text-6xl font-bold sm:text-8xl">
            <span className="silver">${COIN.symbol}</span>
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-[var(--color-muted)]">
            {COIN.description || `${COIN.name} lives here. Watch the chain, watch the fold, and hold the line.`}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {pump && (
              <a className="btn btn-primary" href={pump} target="_blank" rel="noreferrer">Trade on pump.fun</a>
            )}
            <a className="btn" href="#dashboard">Open dashboard</a>
          </div>
        </section>

        <section id="stats" className="mt-16 grid gap-3 sm:grid-cols-3">
          <div className="card p-5">
            <p className="label">Fold closes in</p>
            <p className="value num mt-2 text-2xl">{left === null ? 'At fold start' : countdown(left)}</p>
          </div>
          <div className="card p-5">
            <p className="label">Solana slot</p>
            <p className="value num mt-2 text-2xl">
              {slot?.toLocaleString('en-US') ?? (error ? 'Unreachable' : '…')}
            </p>
          </div>
          <div className="card p-5">
            <p className="label">RPC latency</p>
            <p className="value num mt-2 text-2xl">{ms !== null ? `${ms} ms` : '…'}</p>
          </div>
        </section>

        <LiveChart />

        <Dashboard />

        <section className="mt-6 card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <p className="eyebrow">Contract</p>
            <p className="num mt-2 break-all text-[14px] text-[var(--color-muted)]">{COIN.mint || 'Address appears at launch'}</p>
          </div>
          {pump && <a className="btn" href={pump} target="_blank" rel="noreferrer">Open chart</a>}
        </section>

        <footer className="mt-16 flex items-center justify-between border-t border-[var(--color-line)] pt-6">
          <a href="https://apefold.fun" target="_blank" rel="noreferrer" className="flex items-center gap-2.5">
            <img src="/apefold/ape.png" alt="" className="h-5 w-auto" />
            <span className="label">Built on ApeFold</span>
          </a>
          <span className="num text-[12px] text-[var(--color-faint)]">{COIN.name}</span>
        </footer>
      </div>
    </div>
  )
}
