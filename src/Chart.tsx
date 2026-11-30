// GHOST live chart and trade feed. Reads the pump.fun bonding curve through the Solana RPC (ApeFold's proxy, read-only):
// the price comes from the curve's reserves, the trades from the curve's token account. Nothing is signed or sent.
import { useEffect, useRef, useState } from 'react'
import { COIN } from './lib/coin'
import { RPC_URL } from './lib/solana'
import { PublicKey } from '@solana/web3.js'
import { getAssociatedTokenAddressSync, TOKEN_PROGRAM_ID } from '@solana/spl-token'

const PUMP = new PublicKey('6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P')

/** The bonding curve account for this mint, and the curve's token account (where buys and sells move tokens). */
function curveAccounts(mint: string) {
  const m = new PublicKey(mint)
  const [curve] = PublicKey.findProgramAddressSync([new TextEncoder().encode('bonding-curve'), m.toBuffer()], PUMP)
  const ata = getAssociatedTokenAddressSync(m, curve, true, TOKEN_PROGRAM_ID)
  return { curve: curve.toBase58(), ata: ata.toBase58() }
}

type Point = { t: number; p: number }
type Trade = { sig: string; time: number | null; side: 'Buy' | 'Sell' | '?'; sol: number | null; tokens: number | null }

const MAX_POINTS = 120
const MAX_TRADES = 12

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const res = await fetch(RPC_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: method, method, params }),
  })
  const j = await res.json()
  if (j.error) throw new Error(j.error.message ?? `${method} failed`)
  return j.result as T
}

type TokenBal = { owner?: string; mint: string; uiTokenAmount: { uiAmount: number | null } }
type TxMeta = {
  preBalances: number[]
  postBalances: number[]
  preTokenBalances?: TokenBal[]
  postTokenBalances?: TokenBal[]
  err: unknown
}
type ParsedTx = {
  blockTime: number | null
  transaction: { message: { accountKeys: ({ pubkey: string } | string)[] } }
  meta: TxMeta | null
}

/** Reads one transaction on the curve: the trader is the fee payer (first key); the curve's token balance says the side. */
function decode(sig: string, tx: ParsedTx | null, curve: string): Trade {
  if (!tx || !tx.meta || tx.meta.err) return { sig, time: tx?.blockTime ?? null, side: '?', sol: null, tokens: null }
  const keys = tx.transaction.message.accountKeys.map(k => (typeof k === 'string' ? k : k.pubkey))
  const sol = (tx.meta.postBalances[0] - tx.meta.preBalances[0]) / 1e9
  const curveAmt = (list?: TokenBal[]) =>
    (list ?? []).filter(b => b.mint === COIN.mint && b.owner === curve).reduce((s, b) => s + (b.uiTokenAmount.uiAmount ?? 0), 0)
  const tokens = curveAmt(tx.meta.postTokenBalances) - curveAmt(tx.meta.preTokenBalances)
  // Tokens leaving the curve = a buy by the trader; tokens entering = a sell.
  const side: Trade['side'] = tokens < 0 ? 'Buy' : tokens > 0 ? 'Sell' : '?'
  void keys
  return { sig, time: tx.blockTime, side, sol: Math.abs(sol), tokens: Math.abs(tokens) }
}

/** SOL per token from the curve's virtual reserves (pump.fun layout: 8-byte discriminator, then u64 token and SOL reserves). */
function priceFromCurve(base64: string): number | null {
  const bin = atob(base64)
  if (bin.length < 24) return null
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0))
  const view = new DataView(bytes.buffer)
  const vToken = Number(view.getBigUint64(8, true)) / 1e6
  const vSol = Number(view.getBigUint64(16, true)) / 1e9
  if (!vToken || !vSol) return null
  return vSol / vToken
}

function usePrice(mint: string) {
  const [points, setPoints] = useState<Point[]>([])
  const [price, setPrice] = useState<number | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!mint) return
    let live = true
    const { curve } = curveAccounts(mint)
    const read = async () => {
      try {
        const r = await rpc<{ value: { data: [string, string] } | null }>('getAccountInfo', [curve, { encoding: 'base64' }])
        const p = r.value ? priceFromCurve(r.value.data[0]) : null
        if (!live) return
        if (p !== null) {
          setPrice(p)
          setPoints(prev => [...prev, { t: Date.now(), p }].slice(-MAX_POINTS))
        }
        setError(p === null)
      } catch { if (live) setError(true) }
    }
    void read()
    const id = setInterval(read, 5000)
    return () => { live = false; clearInterval(id) }
  }, [mint])
  return { points, price, error }
}

function useTrades(mint: string) {
  const [trades, setTrades] = useState<Trade[]>([])
  const [error, setError] = useState(false)
  const cache = useRef(new Map<string, Trade>())
  useEffect(() => {
    if (!mint) return
    let live = true
    const { curve, ata } = curveAccounts(mint)
    const read = async () => {
      try {
        const sigs = await rpc<{ signature: string; err: unknown }[]>('getSignaturesForAddress', [ata, { limit: MAX_TRADES }])
        // Only decode signatures we haven't seen yet (keeps RPC use small).
        const fresh = sigs.filter(s => !s.err && !cache.current.has(s.signature)).slice(0, MAX_TRADES)
        for (const s of fresh) {
          try {
            const tx = await rpc<ParsedTx | null>('getTransaction', [s.signature, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0 }])
            cache.current.set(s.signature, decode(s.signature, tx, curve))
          } catch {
            cache.current.set(s.signature, decode(s.signature, null, curve))
          }
        }
        if (!live) return
        const list = sigs
          .map(s => cache.current.get(s.signature))
          .filter((t): t is Trade => !!t && t.side !== '?')
          .slice(0, MAX_TRADES)
        setTrades(list)
        setError(false)
      } catch { if (live) setError(true) }
    }
    void read()
    const id = setInterval(read, 6000)
    return () => { live = false; clearInterval(id) }
  }, [mint])
  return { trades, error }
}

function Sparkline({ points }: { points: Point[] }) {
  if (points.length < 2) {
    return <div className="flex h-56 items-center justify-center text-[14px] text-[var(--color-faint)]">Collecting price points…</div>
  }
  const W = 600, H = 220, pad = 8
  const ps = points.map(q => q.p)
  const min = Math.min(...ps), max = Math.max(...ps)
  const span = max - min || 1
  const xy = points.map((q, i) => {
    const x = (i / (points.length - 1)) * W
    const y = H - pad - ((q.p - min) / span) * (H - pad * 2)
    return [x, y] as const
  })
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `${line} L${W},${H} L0,${H} Z`
  const up = ps[ps.length - 1] >= ps[0]
  const stroke = up ? '#e5e7eb' : '#9ca3af'
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-56 w-full" preserveAspectRatio="none" role="img" aria-label="Price chart">
      <defs>
        <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.25" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#fill)" />
      <path d={line} fill="none" stroke={stroke} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function LiveChart() {
  const { points, price, error: priceErr } = usePrice(COIN.mint)
  const { trades, error: tradeErr } = useTrades(COIN.mint)
  const first = points[0]?.p
  const change = price !== null && first ? ((price - first) / first) * 100 : null

  return (
    <section id="chart" className="mt-16">
      <p className="eyebrow mb-4">[ Live chart ]</p>
      <div className="grid gap-3 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="label">${COIN.symbol} price</p>
              <p className="value num mt-1 text-2xl">
                {price !== null ? `${price.toFixed(10)} SOL` : priceErr ? 'Feed unavailable' : '…'}
              </p>
            </div>
            {change !== null && (
              <span className="num text-[13px] text-[var(--color-muted)]">
                {change >= 0 ? '+' : ''}{change.toFixed(2)}% this session
              </span>
            )}
          </div>
          <div className="mt-4">
            <Sparkline points={points} />
          </div>
          <p className="num mt-2 text-[12px] text-[var(--color-faint)]">Price from the pump.fun curve, updates every 5 s</p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between">
            <p className="eyebrow">Live trades</p>
            <span className="num text-[12px] text-[var(--color-faint)]">every 6 s</span>
          </div>
          {tradeErr && trades.length === 0 ? (
            <p className="mt-4 text-[14px] text-[var(--color-muted)]">Trade feed unavailable right now.</p>
          ) : trades.length === 0 ? (
            <p className="mt-4 text-[14px] text-[var(--color-muted)]">Waiting for trades…</p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--color-line)]">
              {trades.map(t => (
                <li key={t.sig} className="num flex items-center justify-between py-2 text-[13px]">
                  <span className={t.side === 'Buy' ? 'text-[var(--color-text)]' : 'text-[var(--color-muted)]'}>
                    {t.side} {t.tokens !== null ? num(t.tokens) : ''}
                  </span>
                  <span className="text-[var(--color-muted)]">{t.sol !== null ? `${t.sol.toFixed(3)} SOL` : ''}</span>
                  <a className="text-[var(--color-faint)] hover:text-[var(--color-text)]" href={`https://solscan.io/tx/${t.sig}`} target="_blank" rel="noreferrer">
                    {t.time ? new Date(t.time * 1000).toLocaleTimeString('en-GB', { hour12: false }) : 'tx'}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

function num(n: number) {
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 })
}
