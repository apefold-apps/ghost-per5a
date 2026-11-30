/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_RPC_URL?: string
  readonly VITE_COIN_NAME?: string
  readonly VITE_COIN_SYMBOL?: string
  readonly VITE_COIN_IMAGE?: string
  readonly VITE_COIN_DESCRIPTION?: string
  readonly VITE_COIN_MINT?: string
  readonly VITE_BUILD_SLUG?: string
  readonly VITE_FREEZE_AT?: string
}
