import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'

/** GitHub Pages has no SPA rewrites: serving index.html as 404.html lets deep links like /topic/x load the app. */
function spaFallback(): Plugin {
  let outDir = 'dist'
  return {
    name: 'spa-fallback',
    apply: 'build',
    configResolved(c) { outDir = c.build.outDir },
    closeBundle() { copyFileSync(resolve(outDir, 'index.html'), resolve(outDir, '404.html')) },
  }
}

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), spaFallback()],
  server: { port: 5173 },
  // Each course (uz, ru) is one lazily loaded chunk of ~200 KB gzipped; the app shell is similar.
  build: { chunkSizeWarningLimit: 1000 },
  test: { environment: 'node', setupFiles: ['src/test-setup.ts'] },
} as never)
