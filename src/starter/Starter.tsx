// The starter page: what this repo has ready to go, with live examples of each piece. Replace it with your app (or
// keep the parts you like). Nothing else imports this folder, so deleting src/starter is safe.
import { useEffect, useState } from 'react'
import { COIN } from '../lib/coin'
import { connection, solBalance, tokenHoldings, type TokenHolding } from '../lib/solana'
import { getAssetsByOwner } from '../lib/helius'
import { ConnectButton } from '../wallet/ConnectButton'
import { useReadOnlyWallet } from '../wallet/WalletProvider'

const KIT = [
  { label: 'App', title: 'Vite, React 19, TypeScript', body: 'A static single-page app with hot reload: every save shows in the live preview.', file: 'src/App.tsx' },
  { label: 'Style', title: 'Tailwind CSS 4, ApeFold look', body: 'Cards, tiles, labels and buttons in ApeFold style, with the fonts bundled in.', file: 'src/index.css' },
  { label: 'Chain', title: 'Solana web3.js and SPL Token', body: 'A connection to our RPC, SOL balances, token holdings, any mint\'s balance.', file: 'src/lib/solana.ts' },
  { label: 'Data', title: 'Helius DAS', body: 'Tokens, NFTs, metadata and images for any wallet or mint. No API key needed.', file: 'src/lib/helius.ts' },
  { label: 'Wallet', title: 'Wallet connect, read-only', body: 'Phantom, Solflare, Backpack and other Solana wallets, found automatically.', file: 'src/wallet/' },
  { label: 'Coin', title: `${COIN.name}'s details`, body: 'Name, symbol, image and freeze time, ready to use anywhere in the app.', file: 'src/lib/coin.ts' },
]

const STEPS = [
  { title: 'Prompt the builder', body: 'Say what you want in plain words. The builder writes the code in your private container.' },
  { title: 'Watch it live', body: 'This preview is your app running right now. It reloads as the builder saves.' },
  { title: 'Saved in public', body: 'Every change goes to your public GitHub repo at least once a minute.' },
  { title: 'Frozen at the fold', body: 'When your fold starts, the app is built and served as is for the whole race.' },
]

const RULES = [
  'A static app: no server, no database, no secrets.',
  'Wallets connect read-only. Nothing asks anyone to sign.',
  'Data comes from the Solana RPC only, no other outside requests.',
  'npm run build has to pass at the freeze.',
]

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t) }, [ms])
  return now
}

function countdown(secs: number) {
  if (secs <= 0) return 'now'
  const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}:${String(s).padStart(2, '0')}`
}

function ChainCard() {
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
  return (
    <div className="card p-5">
      <p className="label">Live: the chain</p>
      <h3 className="mt-2 text-xl font-semibold">Solana mainnet</h3>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="tile p-3"><p className="label">Slot</p><p className="value num mt-1">{slot?.toLocaleString('en-US') ?? (error ? 'unreachable' : '…')}</p></div>
        <div className="tile p-3"><p className="label">RPC</p><p className="value num mt-1">{ms !== null ? `${ms} ms` : '…'}</p></div>
      </div>
      <p className="mt-3 text-[13px] text-[var(--color-muted)]">From <span className="num">connection.getSlot()</span>, every 4 s.</p>
    </div>
  )
}

function WalletCard() {
  const w = useReadOnlyWallet()
  const [sol, setSol] = useState<number | null>(null)
  const [tokens, setTokens] = useState<TokenHolding[] | null>(null)
  const [assets, setAssets] = useState<number | null>(null)
  useEffect(() => {
    if (!w.publicKey) { setSol(null); setTokens(null); setAssets(null); return }
    let live = true
    const owner = w.publicKey
    solBalance(owner).then(v => live && setSol(v)).catch(() => {})
    tokenHoldings(owner).then(v => live && setTokens(v)).catch(() => {})
    getAssetsByOwner(owner.toBase58(), 1, 1).then(v => live && setAssets(v.total)).catch(() => {})
    return () => { live = false }
  }, [w.publicKey])
  return (
    <div className="card p-5">
      <p className="label">Live: your wallet</p>
      <h3 className="mt-2 text-xl font-semibold">{w.connected ? w.walletName : 'Connect to try it'}</h3>
      {w.connected ? (
        <>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="tile p-3"><p className="label">SOL</p><p className="value num mt-1">{sol?.toFixed(3) ?? '…'}</p></div>
            <div className="tile p-3"><p className="label">Tokens</p><p className="value num mt-1">{tokens?.length ?? '…'}</p></div>
            <div className="tile p-3"><p className="label">Assets</p><p className="value num mt-1">{assets ?? '…'}</p></div>
          </div>
          <p className="mt-3 text-[13px] text-[var(--color-muted)]">From <span className="num">solBalance</span>, <span className="num">tokenHoldings</span> and Helius <span className="num">getAssetsByOwner</span>.</p>
        </>
      ) : (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-[14px] text-[var(--color-muted)]">See balances and holdings, read-only.</p>
          <ConnectButton />
        </div>
      )}
    </div>
  )
}

export function Starter() {
  const now = useNow()
  const left = COIN.freezeAt ? COIN.freezeAt - Math.floor(now / 1000) : null
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <header className="flex h-16 items-center justify-between">
        <a href="https://apefold.fun" className="flex items-center gap-2.5" target="_blank" rel="noreferrer">
          <img src="/apefold/ape.png" alt="" className="h-7 w-auto" />
          <img src="/apefold/wordmark.png" alt="ApeFold" className="h-4 w-auto" />
        </a>
        <ConnectButton />
      </header>

      <section className="pt-10 sm:pt-16">
        <p className="eyebrow">[ App starter ]</p>
        <div className="mt-4 flex items-center gap-4">
          {COIN.image && <img src={COIN.image} alt="" className="size-14 rounded-2xl border border-[var(--color-line)] object-cover" />}
          <h1 className="text-5xl font-bold sm:text-6xl"><span className="silver">${COIN.symbol}</span></h1>
        </div>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-[var(--color-muted)]">
          This is where {COIN.name === 'Your coin' ? 'your coin' : COIN.name}'s app starts. Everything below is installed and wired up already. Tell the builder what
          to make, and watch it change here, live.
        </p>
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          <div className="tile p-4"><p className="label">Live preview</p><p className="value num mt-1.5">{COIN.slug}.apps.apefold.fun</p></div>
          <div className="tile p-4"><p className="label">Freezes in</p><p className="value num mt-1.5">{left === null ? 'at your fold\'s start' : countdown(left)}</p></div>
          <div className="tile p-4"><p className="label">Saved to GitHub</p><p className="value mt-1.5">Every minute, in public</p></div>
        </div>
      </section>

      <section className="mt-14">
        <p className="label">In this repo, ready to go</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {KIT.map(k => (
            <div key={k.title} className="card flex flex-col p-5">
              <p className="label">{k.label}</p>
              <h3 className="mt-2 text-xl font-semibold">{k.title}</h3>
              <p className="mt-2 flex-1 text-[14px] leading-relaxed text-[var(--color-muted)]">{k.body}</p>
              <p className="num mt-4 text-[12px] text-[var(--color-faint)]">{k.file}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14 grid gap-4 lg:grid-cols-2">
        <ChainCard />
        <WalletCard />
      </section>

      <section className="mt-14 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-6">
          <p className="label">How building works</p>
          <ol className="mt-4 grid gap-4 sm:grid-cols-2">
            {STEPS.map((s, i) => (
              <li key={s.title} className="tile p-4">
                <p className="num text-[12px] text-[var(--color-faint)]">0{i + 1}</p>
                <h3 className="mt-1 text-lg font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--color-muted)]">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="card p-6">
          <p className="label">House rules</p>
          <ul className="mt-4 space-y-3">
            {RULES.map(r => <li key={r} className="tile px-4 py-3 text-[14px] leading-relaxed">{r}</li>)}
          </ul>
        </div>
      </section>

      <footer className="mt-16 flex items-center justify-between border-t border-[var(--color-line)] pt-6">
        <p className="label">Built on ApeFold</p>
        <a href="https://apefold.fun" target="_blank" rel="noreferrer" className="text-[13px] text-[var(--color-muted)] hover:text-[var(--color-text)]">apefold.fun</a>
      </footer>
    </div>
  )
}
