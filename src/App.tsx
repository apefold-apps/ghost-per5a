import { useState } from 'react'
import { COIN } from './lib/coin'
import { useCurve } from './lib/ghostData'
import { Live } from './Live'
import { Holders } from './Holders'
import { ConnectButton } from './wallet/ConnectButton'

const PUMP_URL = `https://pump.fun/coin/${COIN.mint}`
const SOLSCAN_URL = `https://solscan.io/token/${COIN.mint}`
const LOGO = '/coin.webp'
const TICKER = Array.from({ length: 6 }, () => `$${COIN.symbol}  ·  Solana  ·  pump.fun  ·  `)

const STEPS = [
  { n: '01', t: 'Get a Solana wallet', d: 'Use any Solana wallet app and fund it with a little SOL.' },
  { n: '02', t: 'Open GHOST on pump.fun', d: 'Use any buy button here and check the contract address matches the one below.' },
  { n: '03', t: `Swap SOL for $${COIN.symbol}`, d: 'Trade on the pump.fun page. Prices move fast, so only use what you can afford to lose.' },
]

const ABOUT = [
  { t: 'Fair launch', d: 'Launched on pump.fun, where everyone buys from the same bonding curve.' },
  { t: 'On-chain, in the open', d: 'The price, trades and top holders on this page are read live from Solana.' },
  { t: 'Just a ghost', d: 'No promises and no roadmap. A ghost, a chart and a community.' },
]

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className="btn btn-ghost shrink-0"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => {
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        })
      }}
    >
      {done ? 'Copied' : 'Copy address'}
    </button>
  )
}

export function App() {
  const { curve, points, error } = useCurve()
  const desc =
    COIN.description && COIN.description.trim().toLowerCase() !== COIN.name.toLowerCase()
      ? COIN.description
      : `${COIN.name} is a Solana memecoin, launched on pump.fun and trading live now.`

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-bg text-text">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[90vh] bg-[radial-gradient(ellipse_at_70%_20%,rgba(134,242,60,0.16),transparent_60%)]"
      />

      <header className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <a href="#top" className="flex items-center gap-3">
            <img src={LOGO} alt="" className="h-8 w-8 rounded-full" />
            <span className="display text-lg font-bold">{COIN.name}</span>
          </a>
          <nav className="flex items-center gap-5 text-sm text-muted">
            <a href="#live" className="hidden hover:text-text md:inline">Live</a>
            <a href="#holders" className="hidden hover:text-text md:inline">Holders</a>
            <a href="#about" className="hidden hover:text-text md:inline">About</a>
            <a href="#how" className="hidden hover:text-text md:inline">How to buy</a>
            <div className="hidden sm:block"><ConnectButton /></div>
            <a href={PUMP_URL} target="_blank" rel="noreferrer" className="btn btn-ghost">
              Buy ${COIN.symbol}
            </a>
          </nav>
        </div>
      </header>

      <main id="top" className="relative z-10">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-12 pt-10 sm:px-8 md:grid-cols-[1.1fr_0.9fr] md:pb-16 md:pt-14">
          <div className="order-2 md:order-1">
            <p className="eyebrow mb-4 inline-flex items-center gap-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--ghost)] shadow-[0_0_10px_var(--ghost)]" />
              ${COIN.symbol} · live on pump.fun
            </p>
            <h1 className="text-6xl font-extrabold leading-[0.9] tracking-tight sm:text-7xl md:text-8xl">
              Spot the
              <span className="ghost-text block">{COIN.name}.</span>
            </h1>
            <p className="mt-5 max-w-md text-lg text-muted">{desc}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={PUMP_URL} target="_blank" rel="noreferrer" className="btn btn-ghost">
                Buy ${COIN.symbol} on pump.fun
              </a>
              <a href="#live" className="btn">Watch the live chart</a>
            </div>
            <dl className="mt-8 grid max-w-md grid-cols-2 gap-3">
              <div className="tile p-4">
                <dt className="label">Price</dt>
                <dd className="num mt-2 truncate font-semibold">
                  {curve ? `${(curve.price * 1e6).toFixed(4)} SOL` : error ? 'Unavailable' : '…'}
                </dd>
                <p className="num mt-0.5 text-xs text-faint">per 1M ${COIN.symbol}</p>
              </div>
              <div className="tile p-4">
                <dt className="label">Market cap</dt>
                <dd className="num mt-2 truncate font-semibold">
                  {curve ? `${curve.mcapSol.toLocaleString('en-US', { maximumFractionDigits: 1 })} SOL` : '…'}
                </dd>
                <p className="num mt-0.5 text-xs text-faint">live from the curve</p>
              </div>
            </dl>
          </div>

          <div className="order-1 mx-auto md:order-2">
            <div className="floaty relative h-60 w-60 sm:h-72 sm:w-72 md:h-[26rem] md:w-[26rem]">
              <div aria-hidden className="absolute inset-0 rounded-full bg-[var(--ghost)]/20 blur-3xl" />
              <div className="relative h-full w-full overflow-hidden rounded-full border border-line shadow-[0_0_80px_rgba(134,242,60,0.25)]">
                <img src={LOGO} alt={`${COIN.name} logo`} className="h-full w-full object-cover" />
              </div>
            </div>
          </div>
        </section>

        <div className="overflow-hidden border-y border-line bg-surface py-3" aria-hidden>
          <div className="marquee-track flex w-max whitespace-pre text-sm font-bold uppercase tracking-[0.25em] text-muted">
            {[...TICKER, ...TICKER].map((t, i) => (
              <span key={i}>{t}</span>
            ))}
          </div>
        </div>

        <Live curve={curve} points={points} error={error} />
        <Holders curve={curve} />

        <section id="about" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-14 sm:px-8">
          <div className="card overflow-hidden p-6 sm:p-8">
            <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[var(--ghost)]/10 blur-3xl" />
            <p className="eyebrow">About</p>
            <h2 className="mt-3 text-3xl font-bold md:text-5xl">
              Here one moment. <span className="ghost-text">Gone the next.</span>
            </h2>
            <p className="mt-4 max-w-2xl text-muted">
              {COIN.name} (${COIN.symbol}) is a memecoin on Solana, launched on pump.fun. This page is its home: live
              numbers from the chain, a way to check your own bag, and the links you need.
            </p>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {ABOUT.map(a => (
                <div key={a.t} className="tile p-5">
                  <p className="font-bold">{a.t}</p>
                  <p className="mt-2 text-sm text-muted">{a.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-14 sm:px-8">
          <p className="eyebrow">How to buy</p>
          <h2 className="mb-6 mt-2 text-3xl font-bold md:text-4xl">Three steps to get in.</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {STEPS.map(s => (
              <div key={s.n} className="card p-6 transition-colors hover:border-[rgba(134,242,60,0.35)]">
                <p className="num ghost-text text-sm">{s.n}</p>
                <p className="mt-3 text-lg font-bold">{s.t}</p>
                <p className="mt-2 text-sm text-muted">{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="contract" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-16 sm:px-8">
          <div className="card flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <p className="label">Contract address</p>
              <p className="num mt-2 break-all text-sm sm:text-base">{COIN.mint}</p>
              <p className="mt-2 text-xs text-muted">Check this matches the address on pump.fun before you buy.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <CopyButton text={COIN.mint} />
              <a href={SOLSCAN_URL} target="_blank" rel="noreferrer" className="btn">Solscan</a>
              <a href={PUMP_URL} target="_blank" rel="noreferrer" className="btn">pump.fun</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-sm text-muted sm:px-8">
          <span>© {COIN.name}. Memecoins are risky. Not financial advice.</span>
          <a href="https://apefold.fun" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-text">
            <img src="/apefold/ape.png" alt="" className="h-5 w-5" />
            Built on apefold
          </a>
        </div>
      </footer>
    </div>
  )
}

export default App
