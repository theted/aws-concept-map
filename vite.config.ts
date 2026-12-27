import { defineConfig } from 'vite'
import { jsonParts } from './scripts/json-parts.mjs'

export default defineConfig({
  plugins: [jsonParts()],
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
  server: {
    port: 3000,
    open: true,
  },
  test: {
    globals: true,
    environment: 'happy-dom',
  },
})
