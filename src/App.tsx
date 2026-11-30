import { COIN } from './lib/coin';

const PUMP_URL = `https://pump.fun/coin/${COIN.mint}`;
const SOLSCAN_URL = `https://solscan.io/token/${COIN.mint}`;
const FOLD_CLOSE = 'Nov 30, 2026 · 16:37 UTC';

export function App() {
  return (
    <div className="min-h-screen bg-bg text-text">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-3">
          <img src={COIN.image} alt={COIN.name} className="h-8 w-8 rounded-full" />
          <span className="font-bold tracking-tight">{COIN.name}</span>
        </div>
        <nav className="flex items-center gap-4 text-sm text-muted">
          <a href="#about" className="hover:text-text">About</a>
          <a href="#contract" className="hover:text-text">Contract</a>
          <a href={PUMP_URL} target="_blank" rel="noreferrer" className="btn btn-primary">
            Buy on pump.fun
          </a>
        </nav>
      </header>

      <main>
        <section className="mx-auto flex max-w-5xl flex-col items-center px-6 py-20 text-center">
          <img
            src={COIN.image}
            alt={`${COIN.name} logo`}
            className="mb-8 h-40 w-40 rounded-full shadow-[0_0_60px_rgba(255,255,255,0.15)]"
          />
          <p className="eyebrow mb-3">${COIN.symbol} · Solana memecoin</p>
          <h1 className="text-5xl font-bold tracking-tight md:text-7xl">{COIN.name}</h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            {COIN.description && COIN.description !== COIN.name
              ? COIN.description
              : `${COIN.name} is a memecoin on Solana, trading live on pump.fun.`}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href={PUMP_URL} target="_blank" rel="noreferrer" className="btn btn-primary">
              Buy ${COIN.symbol} on pump.fun
            </a>
            <a href={SOLSCAN_URL} target="_blank" rel="noreferrer" className="btn">
              View on Solscan
            </a>
          </div>
        </section>

        <section id="about" className="mx-auto grid max-w-5xl gap-4 px-6 pb-16 md:grid-cols-3">
          <div className="card">
            <p className="label">Chain</p>
            <p className="value">Solana</p>
          </div>
          <div className="card">
            <p className="label">Launch</p>
            <p className="value">pump.fun</p>
          </div>
          <div className="card">
            <p className="label">Fold closes</p>
            <p className="value num text-base">{FOLD_CLOSE}</p>
          </div>
        </section>

        <section id="contract" className="mx-auto max-w-5xl px-6 pb-20">
          <div className="card">
            <p className="label">Contract address</p>
            <p className="num mt-2 break-all text-sm text-muted">{COIN.mint}</p>
            <p className="mt-4 text-xs text-muted">
              Always check the address above matches the one on pump.fun before you buy.
            </p>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-5xl items-center justify-between border-t border-line px-6 py-6 text-sm text-muted">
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
