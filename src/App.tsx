import { COIN } from './lib/coin';

const PUMP_URL = `https://pump.fun/coin/${COIN.mint}`;
const SOLSCAN_URL = `https://solscan.io/token/${COIN.mint}`;
const FOLD_CLOSE = 'Dec 1, 2026 · 12:37 UTC';
const TICKER = Array.from({ length: 8 }, () => `$${COIN.symbol} · ${COIN.name} · Solana · pump.fun`);

const STEPS = [
  { n: '01', t: 'Get a Solana wallet', d: 'Use any Solana wallet app and fund it with a little SOL.' },
  { n: '02', t: 'Open the coin on pump.fun', d: 'Use the button below. Check the contract address first.' },
  { n: '03', t: 'Swap SOL for $' + COIN.symbol, d: 'Trade on the pump.fun page. Prices move fast, so trade only what you can afford to lose.' },
];

export function App() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-bg text-text">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[70vh] bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.12),transparent_60%)]"
      />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <a href="#top" className="flex items-center gap-3">
          <img src={COIN.image} alt="" className="h-9 w-9 rounded-full" />
          <span className="text-lg font-bold tracking-tight">{COIN.name}</span>
        </a>
        <nav className="flex items-center gap-6 text-sm text-muted">
          <a href="#how" className="hidden hover:text-text sm:inline">How to buy</a>
          <a href="#contract" className="hidden hover:text-text sm:inline">Contract</a>
          <a href={PUMP_URL} target="_blank" rel="noreferrer" className="btn btn-primary">
            Buy on pump.fun
          </a>
        </nav>
      </header>

      <main id="top" className="relative z-10">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-24 pt-10 md:grid-cols-2 md:pt-16">
          <div>
            <p className="eyebrow mb-4">${COIN.symbol} · live on pump.fun</p>
            <h1 className="text-6xl font-extrabold leading-[0.95] tracking-tight md:text-8xl">
              {COIN.name}
              <span className="block text-muted">is here.</span>
            </h1>
            <p className="mt-6 max-w-md text-lg text-muted">
              {COIN.description && COIN.description !== COIN.name
                ? COIN.description
                : `${COIN.name} is a Solana memecoin, launched on pump.fun and trading live now.`}
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a href={PUMP_URL} target="_blank" rel="noreferrer" className="btn btn-primary">
                Buy ${COIN.symbol} on pump.fun
              </a>
              <a href={SOLSCAN_URL} target="_blank" rel="noreferrer" className="btn">
                View on Solscan
              </a>
            </div>
          </div>

          <div className="relative mx-auto flex h-80 w-80 items-center justify-center md:h-[28rem] md:w-[28rem]">
            <div aria-hidden className="absolute inset-0 rounded-full bg-white/10 blur-3xl" />
            <div aria-hidden className="absolute inset-6 rounded-full border border-line" />
            <img
              src={COIN.image}
              alt={`${COIN.name} logo`}
              className="relative h-full w-full rounded-full object-cover shadow-[0_0_90px_rgba(255,255,255,0.18)]"
            />
          </div>
        </section>

        <div className="overflow-hidden border-y border-line bg-surface py-4">
          <div className="flex w-max animate-[ticker_30s_linear_infinite] gap-10 whitespace-nowrap font-bold uppercase tracking-widest text-muted">
            {[...TICKER, ...TICKER].map((t, i) => (
              <span key={i}>{t}</span>
            ))}
          </div>
        </div>

        <section id="how" className="mx-auto max-w-6xl px-6 py-24">
          <p className="eyebrow mb-3">How to buy</p>
          <h2 className="mb-12 text-4xl font-bold tracking-tight md:text-5xl">Three steps to get in.</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="card">
                <p className="num text-sm text-muted">{s.n}</p>
                <p className="mt-6 text-xl font-bold">{s.t}</p>
                <p className="mt-2 text-sm text-muted">{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-4 px-6 pb-24 md:grid-cols-2">
          <div className="card">
            <p className="label">Chain</p>
            <p className="value">Solana</p>
          </div>
          <div className="card">
            <p className="label">Fold closes</p>
            <p className="value num text-base">{FOLD_CLOSE}</p>
          </div>
        </section>

        <section id="contract" className="mx-auto max-w-6xl px-6 pb-24">
          <div className="card">
            <p className="label">Contract address</p>
            <p className="num mt-3 break-all text-base">{COIN.mint}</p>
            <p className="mt-4 text-xs text-muted">
              Check that this address matches the one on pump.fun before you buy.
            </p>
          </div>
        </section>
      </main>

      <footer className="relative z-10 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-line px-6 py-8 text-sm text-muted">
        <span>© {COIN.name}. Not financial advice.</span>
        <a href="https://apefold.fun" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-text">
          <img src="/apefold/ape.png" alt="" className="h-5 w-5" />
          Built on apefold
        </a>
      </footer>
    </div>
  );
}

export default App;
