// Solana, read-only, through ApeFold's RPC (rpc.apefold.fun). It's a Helius RPC behind our proxy, so the standard
// Solana methods and Helius's DAS methods both work, with no API key in your code. Anything that writes to the
// chain is refused by the proxy.
import { Connection, LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js'
import { TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID } from '@solana/spl-token'

export const RPC_URL: string = import.meta.env.VITE_RPC_URL || 'https://rpc.apefold.fun'

export const connection = new Connection(RPC_URL, 'confirmed')

export async function solBalance(owner: PublicKey): Promise<number> {
  return (await connection.getBalance(owner)) / LAMPORTS_PER_SOL
}

export type TokenHolding = { mint: string; amount: number; decimals: number }

/** Every token the wallet holds (SPL Token and Token-2022), largest first. */
export async function tokenHoldings(owner: PublicKey): Promise<TokenHolding[]> {
  const [a, b] = await Promise.all([
    connection.getParsedTokenAccountsByOwner(owner, { programId: TOKEN_PROGRAM_ID }),
    connection.getParsedTokenAccountsByOwner(owner, { programId: TOKEN_2022_PROGRAM_ID }),
  ])
  return [...a.value, ...b.value]
    .map(acc => {
      const info = (acc.account.data as { parsed: { info: { mint: string; tokenAmount: { uiAmount: number | null; decimals: number } } } }).parsed.info
      return { mint: info.mint, amount: info.tokenAmount.uiAmount ?? 0, decimals: info.tokenAmount.decimals }
    })
    .filter(t => t.amount > 0)
    .sort((x, y) => y.amount - x.amount)
}

/** How much of one mint the wallet holds (for "holders of $COIN" features). */
export async function balanceOf(owner: PublicKey, mint: string): Promise<number> {
  const res = await connection.getParsedTokenAccountsByOwner(owner, { mint: new PublicKey(mint) })
  return res.value.reduce((sum, acc) => sum + ((acc.account.data as any).parsed.info.tokenAmount.uiAmount ?? 0), 0)
}
