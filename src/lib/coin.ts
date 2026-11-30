// This coin, as ApeFold set it up for this build. The values come from the container's environment (VITE_COIN_*),
// so they're right in the preview and in the frozen build. Use them anywhere in the app.
const env = import.meta.env

export const COIN = {
  name: env.VITE_COIN_NAME || 'Your coin',
  symbol: env.VITE_COIN_SYMBOL || 'COIN',
  /** The coin's image (IPFS gateway URL), if it has one. */
  image: env.VITE_COIN_IMAGE || '',
  description: env.VITE_COIN_DESCRIPTION || '',
  /** The coin's mint once it launches on pump.fun (only the fold's winner gets one). Empty before that. */
  mint: env.VITE_COIN_MINT || '',
  /** This build's address: https://<slug>.apps.apefold.fun */
  slug: env.VITE_BUILD_SLUG || 'xxxxx',
  /** When the app freezes (unix seconds): it's built and served as static files from then on. */
  freezeAt: Number(env.VITE_FREEZE_AT || 0),
}
