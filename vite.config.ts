import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The preview is served from https://<slug>.apps.apefold.fun through ApeFold's preview proxy.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // web3.js and the wallet adapter make one big chunk; that's fine for a one-page app.
  build: { chunkSizeWarningLimit: 1500 },
  server: { host: "0.0.0.0", port: Number(process.env.PORT) || 5173, strictPort: true, allowedHosts: true, hmr: process.env.PORT ? undefined : { clientPort: 443 } },
})
