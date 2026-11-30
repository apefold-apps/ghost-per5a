// @solana/web3.js and @solana/spl-token expect Node's Buffer in the browser. Imported first in main.tsx, so it's
// there before they load.
import { Buffer } from 'buffer'

;(globalThis as { Buffer?: typeof Buffer }).Buffer ??= Buffer
