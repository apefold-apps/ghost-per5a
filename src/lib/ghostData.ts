// Live GHOST data, read-only through the Solana RPC: the pump.fun bonding curve (price, market cap, progress),
// recent trades on the curve, and the largest holders. Nothing is signed or sent.
import { useEffect, useRef, useState } from 'react'
import { PublicKey } from '@solana/web3.js'
import { getAssociatedTokenAddressSync, TOKEN_2022_PROGRAM_ID } from '@solana/spl-token'
import { COIN } from './coin'
import { RPC_URL } from './solana'

const PUMP = new PublicKey('6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P')
/** Real token reserves a pump.fun curve starts with (6 decimals). Progress = how much of this has been bought. */
const INITIAL_REAL_TOKENS = 793_100_000_000_000

export function curveAccounts(mint: string) {
  const m = new PublicKey(mint)
  const [curve] = PublicKey.findProgramAddressSync([new TextEncoder().encode('bonding-curve'), m.toBuffer()], PUMP)
  const ata = getAssociatedTokenAddressSync(m, curve, true, TOKEN_2022_PROGRAM_ID)
  return { curve: curve.toBase58(), ata: ata.toBase58() }
}

export async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const res = await fetch(RPC_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: method, method, params }),
  })
  const j = await res.json()
  if (j.error) throw new Error(j.error.message ?? `${method} failed`)
  return j.result as T
}

export const short = (s: string) => (s.length > 12 ? `${s.slice(0, 4)}…${s.slice(-4)}` : s)
export const num = (n: number | null | undefined, d = 2) =>
  n === null || n === undefined || !Number.isFinite(n) ? '—' : n.toLocaleString('en-US', { maximumFractionDigits: d })
export function compact(n: number | null | undefined) {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 2 })
}

// ---------- Bonding curve ----------
export type Curve = {
  price: number // SOL per token
  mcapSol: number
  progress: number // 0..1
  realSol: number
  supply: number // whole tokens
  complete: boolean
}

function parseCurve(base64: string): Curve | null {
  const bin = atob(base64)
  if (bin.length < 49) return null
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0))
  const v = new DataView(bytes.buffer)
  const vToken = Number(v.getBigUint64(8, true))
  const vSol = Number(v.getBigUint64(16, true))
  const realToken = Number(v.getBigUint64(24, true))
  const realSol = Number(v.getBigUint64(32, true))
  const supplyRaw = Number(v.getBigUint64(40, true))
  const complete = v.getUint8(48) === 1
  if (!vToken || !vSol) return null
  const price = vSol / 1e9 / (vToken / 1e6)
  const supply = supplyRaw / 1e6
  const progress = complete ? 1 : Math.min(1, Math.max(0, 1 - realToken / INITIAL_REAL_TOKENS))
  return { price, mcapSol: price * supply, progress, realSol: realSol / 1e9, supply, complete }
}

export type Point = { t: number; p: number }

export function useCurve() {
  const [curve, setCurve] = useState<Curve | null>(null)
  const [points, setPoints] = useState<Point[]>([])
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!COIN.mint) return
    let live = true
    const { curve: addr } = curveAccounts(COIN.mint)
    const read = async () => {
      try {
        const r = await rpc<{ value: { data: [string, string] } | null }>('getAccountInfo', [addr, { encoding: 'base64' }])
        const c = r.value ? parseCurve(r.value.data[0]) : null
        if (!live) return
        if (c) {
          setCurve(c)
          setPoints(prev => [...prev, { t: Date.now(), p: c.price }].slice(-180))
        }
        setError(!c)
      } catch {
        if (live) setError(true)
      }
    }
    void read()
    const id = setInterval(read, 5000)
    return () => {
      live = false
      clearInterval(id)
    }
  }, [])
  return { curve, points, error }
}

// ---------- Trades ----------
export type Trade = { sig: string; time: number | null; side: 'Buy' | 'Sell' | '?'; sol: number | null; tokens: number | null }

type TokenBal = { owner?: string; mint: string; uiTokenAmount: { uiAmount: number | null } }
type ParsedTx = {
  blockTime: number | null
  meta: {
    preBalances: number[]
    postBalances: number[]
    preTokenBalances?: TokenBal[]
    postTokenBalances?: TokenBal[]
    err: unknown
  } | null
}

function decode(sig: string, tx: ParsedTx | null, curve: string): Trade {
  if (!tx || !tx.meta || tx.meta.err) return { sig, time: tx?.blockTime ?? null, side: '?', sol: null, tokens: null }
  const sol = (tx.meta.postBalances[0] - tx.meta.preBalances[0]) / 1e9
  const amt = (list?: TokenBal[]) =>
    (list ?? []).filter(b => b.mint === COIN.mint && b.owner === curve).reduce((s, b) => s + (b.uiTokenAmount.uiAmount ?? 0), 0)
  const tokens = amt(tx.meta.postTokenBalances) - amt(tx.meta.preTokenBalances)
  // Tokens leaving the curve = a buy; tokens entering = a sell.
  const side: Trade['side'] = tokens < 0 ? 'Buy' : tokens > 0 ? 'Sell' : '?'
  return { sig, time: tx.blockTime, side, sol: Math.abs(sol), tokens: Math.abs(tokens) }
}

const MAX_TRADES = 25

export function useTrades() {
  const [trades, setTrades] = useState<Trade[]>([])
  const [error, setError] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const cache = useRef(new Map<string, Trade>())
  useEffect(() => {
    if (!COIN.mint) return
    let live = true
    const { curve, ata } = curveAccounts(COIN.mint)
    const read = async () => {
      try {
        const sigs = await rpc<{ signature: string; err: unknown }[]>('getSignaturesForAddress', [ata, { limit: MAX_TRADES }])
        const fresh = sigs.filter(s => !s.err && !cache.current.has(s.signature))
        await Promise.all(
          fresh.map(async s => {
            try {
              const tx = await rpc<ParsedTx | null>('getTransaction', [s.signature, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0 }])
              cache.current.set(s.signature, decode(s.signature, tx, curve))
            } catch {
              /* retry next poll */
            }
          }),
        )
        if (!live) return
        setTrades(
          sigs
            .map(s => cache.current.get(s.signature))
            .filter((t): t is Trade => !!t && t.side !== '?')
            .slice(0, MAX_TRADES),
        )
        setError(false)
        setLoaded(true)
      } catch {
        if (live) setError(true)
      }
    }
    void read()
    const id = setInterval(read, 6000)
    return () => {
      live = false
      clearInterval(id)
    }
  }, [])
  return { trades, error, loaded }
}

// ---------- Largest holders ----------
export type Holder = { address: string; amount: number; isCurve: boolean }

export function useHolders() {
  const [holders, setHolders] = useState<Holder[] | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!COIN.mint) return
    let live = true
    const { ata } = curveAccounts(COIN.mint)
    const read = async () => {
      try {
        const r = await rpc<{ value: { address: string; uiAmount: number | null }[] }>('getTokenLargestAccounts', [COIN.mint])
        if (!live) return
        setHolders(r.value.filter(a => (a.uiAmount ?? 0) > 0).slice(0, 10).map(a => ({ address: a.address, amount: a.uiAmount ?? 0, isCurve: a.address === ata })))
        setError(false)
      } catch {
        if (live) setError(true)
      }
    }
    void read()
    const id = setInterval(read, 60000)
    return () => {
      live = false
      clearInterval(id)
    }
  }, [])
  return { holders, error }
}
