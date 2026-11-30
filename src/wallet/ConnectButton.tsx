import { useState } from 'react'
import { useReadOnlyWallet } from './WalletProvider'

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`

/** A text-only connect button: picks from the wallets found on this device. */
export function ConnectButton() {
  const w = useReadOnlyWallet()
  const [open, setOpen] = useState(false)

  if (w.connected && w.address) {
    return (
      <button className="btn" onClick={() => void w.disconnect()} title="Disconnect">
        <span className="num">{short(w.address)}</span>
      </button>
    )
  }
  return (
    <div className="relative">
      <button className="btn btn-primary" onClick={() => setOpen(o => !o)} disabled={w.connecting}>
        {w.connecting ? 'Connecting…' : 'Connect wallet'}
      </button>
      {open && (
        <div className="card absolute right-0 top-full z-10 mt-2 w-60 p-2">
          {w.available.length === 0 ? (
            <p className="p-3 text-[13px] text-[var(--color-muted)]">No Solana wallet found in this browser.</p>
          ) : (
            w.available.map(name => (
              <button key={name} className="menu-item" onClick={() => { w.connect(name); setOpen(false) }}>
                {name}
              </button>
            ))
          )}
          <p className="label px-3 pb-1 pt-2">Read-only: nothing to sign</p>
        </div>
      )}
    </div>
  )
}
