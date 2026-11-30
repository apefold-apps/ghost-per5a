// Helius's DAS API (digital assets: tokens, NFTs, metadata, images), through ApeFold's RPC. These are the calls the
// Helius SDK makes, without the SDK's API key: ApeFold's proxy adds it, so no key is ever in this repo.
// Docs: https://www.helius.dev/docs/api-reference/das
import { RPC_URL } from './solana'

async function das<T>(method: string, params: object): Promise<T> {
  const res = await fetch(RPC_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: method, method, params }),
  })
  const j = await res.json()
  if (j.error) throw new Error(j.error.message ?? `${method} failed`)
  return j.result as T
}

export type Asset = {
  id: string
  interface: string
  content?: { metadata?: { name?: string; symbol?: string; description?: string }; links?: { image?: string }; files?: { uri?: string }[] }
  token_info?: { symbol?: string; balance?: number; decimals?: number; price_info?: { price_per_token?: number; total_price?: number } }
}

/** One asset (a token or NFT) by its mint: name, symbol, image, supply, price when Helius has one. */
export const getAsset = (id: string) => das<Asset>('getAsset', { id, options: { showFungible: true } })

/** What a wallet holds: NFTs and (with showFungible) tokens, with metadata and images. */
export const getAssetsByOwner = (ownerAddress: string, page = 1, limit = 50) =>
  das<{ total: number; items: Asset[] }>('getAssetsByOwner', { ownerAddress, page, limit, options: { showFungible: true, showNativeBalance: false } })

/** Search assets, e.g. { ownerAddress, tokenType: 'fungible' } or { grouping: ['collection', '<mint>'] }. */
export const searchAssets = (params: object) => das<{ total: number; items: Asset[] }>('searchAssets', { page: 1, limit: 50, ...params })
