// Live section: price stats, bonding curve progress, session price chart and a live trade feed.
import { COIN } from './lib/coin'
import { compact, num, useTrades, type Curve, type Point, type Trade } from './lib/ghostData'

function fmtPrice(p: number) {
  return p.toFixed(10).replace(/0+$/, '')
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card p-5">
      <p className="label">{label}</p>
      <p className="value num mt-3 truncate text-lg min-[460px]:text-2xl">{value}</p>
      <p className="num mt-1 truncate text-xs text-faint">{sub ?? '\u00a0'}</p>
    </div>
  )
}

function PriceChart({ points }: { points: Point[] }) {
  if (points.length < 2) {
    return (
      <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-line text-sm text-faint">
        Collecting price points…
      </div>
    )
  }
  const W = 600
  const H = 240
  const pad = 14
  const ps = points.map(q => q.p)
  const min = Math.min(...ps)
  const max = Math.max(...ps)
  const span = max - min
  const yOf = (p: number) => (span === 0 ? H / 2 : H - pad - ((p - min) / span) * (H - pad * 2))
  const xy = points.map((q, i) => [(i / (points.length - 1)) * W, yOf(q.p)] as const)
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `${line} L${W},${H} L0,${H} Z`
  const lastY = (xy[xy.length - 1][1] / H) * 100
  return (
    <div className="relative">
      <div className="relative h-60 overflow-hidden rounded-xl border border-line bg-black/30">
        <div
          aria-hidden
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'linear-gradient(rgb(255 255 255 / 0.05) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.05) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" preserveAspectRatio="none" role="img" aria-label="GHOST price chart">
          <defs>
            <linearGradient id="gfill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#86f23c" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#86f23c" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill="url(#gfill)" />
          <path d={line} fill="none" stroke="#86f23c" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
        <span
          className="absolute right-0 h-2.5 w-2.5 -translate-y-1/2 translate-x-1/2 rounded-full bg-[var(--ghost)] shadow-[0_0_12px_var(--ghost)]"
          style={{ top: `${lastY}%` }}
        />
        <span className="num absolute left-3 top-2 text-xs text-faint">{fmtPrice(max)}</span>
        <span className="num absolute bottom-2 left-3 text-xs text-faint">{fmtPrice(min)}</span>
      </div>
    </div>
  )
}

function CurveProgress({ curve }: { curve: Curve | null }) {
  const pct = curve ? curve.progress * 100 : 0
  return (
    <div className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label">Bonding curve</p>
          <p className="mt-2 text-lg font-bold">
            {curve ? (curve.complete ? 'Graduated from pump.fun curve' : `${pct.toFixed(1)}% filled`) : 'Reading the curve…'}
          </p>
        </div>
        {curve && (
          <p className="num text-sm text-muted">{num(curve.realSol, 2)} SOL in the curve</p>
        )}
      </div>
      <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#4fbf1a] to-[var(--ghost)] shadow-[0_0_16px_rgba(134,242,60,0.5)] transition-[width] duration-700"
          style={{ width: `${Math.max(pct, curve ? 1 : 0)}%` }}
        />
      </div>
      <p className="mt-3 text-xs text-faint">Once the curve fills, the coin graduates and trading moves to a DEX. Read live from the chain.</p>
    </div>
  )
}

function TradeRow({ t }: { t: Trade }) {
  const buy = t.side === 'Buy'
  return (
    <li className="flex items-center gap-3 py-2.5 text-sm">
      <span
        className={`num w-12 shrink-0 rounded-md px-2 py-0.5 text-center text-xs font-bold ${
          buy ? 'bg-[rgba(74,222,128,0.12)] text-buy' : 'bg-[rgba(248,113,113,0.12)] text-sell'
        }`}
      >
        {t.side.toUpperCase()}
      </span>
      <span className="num min-w-0 flex-1 truncate">{t.sol !== null ? `${t.sol.toFixed(3)} SOL` : ''}</span>
      <span className="num hidden truncate text-xs text-muted min-[420px]:inline">{t.tokens !== null ? compact(t.tokens) : ''}</span>
      <a
        className="num shrink-0 text-xs text-faint hover:text-text"
        href={`https://solscan.io/tx/${t.sig}`}
        target="_blank"
        rel="noreferrer"
      >
        {t.time ? new Date(t.time * 1000).toLocaleTimeString('en-GB', { hour12: false }) : 'tx'}
      </a>
    </li>
  )
}

export function Live({ curve, points, error }: { curve: Curve | null; points: Point[]; error: boolean }) {
  const { trades, error: tradeErr, loaded } = useTrades()
  const first = points[0]?.p
  const change = curve && first ? ((curve.price - first) / first) * 100 : null

  return (
    <section id="live" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-14 sm:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow inline-flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--ghost)]" />
            Live on-chain
          </p>
          <h2 className="mt-2 text-3xl font-bold md:text-4xl">The GHOST tape.</h2>
        </div>
        <p className="text-sm text-muted">Straight from the pump.fun curve. Refreshes every few seconds.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat
          label="Price"
          value={curve ? `${num(curve.price * 1e6, 4)} SOL` : error ? 'Unavailable' : '…'}
          sub={curve ? `per 1M $${COIN.symbol}` : undefined}
        />
        <Stat label="Market cap" value={curve ? `${num(curve.mcapSol, 1)} SOL` : '…'} sub={curve ? `Supply ${compact(curve.supply)}` : undefined} />
        <Stat label="In the curve" value={curve ? `${num(curve.realSol, 2)} SOL` : '…'} sub="Real SOL reserves" />
        <Stat
          label="Session"
          value={change === null ? '…' : `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`}
          sub="This session"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <div className="card p-5 sm:p-6 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="label">${COIN.symbol} / SOL</p>
            <span className="num truncate text-xs text-faint">{curve ? `${fmtPrice(curve.price)} SOL` : ''}</span>
          </div>
          <PriceChart points={points} />
          <p className="mt-3 text-xs text-faint">Chart builds as you watch: one point every 5 seconds from the curve's reserves.</p>
        </div>

        <div className="card flex flex-col p-5 sm:p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <p className="label">Live trades</p>
            <span className="num text-xs text-faint">every 6 s</span>
          </div>
          {tradeErr && trades.length === 0 ? (
            <p className="mt-4 text-sm text-muted">Trade feed unavailable right now.</p>
          ) : trades.length === 0 ? (
            <p className="mt-4 text-sm text-muted">{loaded ? 'No recent trades.' : 'Loading trades…'}</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {trades.slice(0, 9).map(t => (
                <TradeRow key={t.sig} t={t} />
              ))}
            </ul>
          )}
          <p className="mt-auto pt-3 text-xs text-faint">Side and size are read from each transaction, so they're approximate.</p>
        </div>
      </div>

      <div className="mt-4">
        <CurveProgress curve={curve} />
      </div>
    </section>
  )
}

