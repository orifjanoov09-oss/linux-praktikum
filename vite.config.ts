import { defineConfig, loadEnv, type Plugin } from 'vite'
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

/**
 * Content Security Policy for the built site (GitHub Pages cannot send headers, so it goes in a meta tag).
 * Only in builds: the dev server needs inline scripts and websockets for hot reload.
 * 'unsafe-eval' is required by the awk emulator, which compiles the learner's own awk expressions.
 */
function csp(mode: string): Plugin {
  const supabase = loadEnv(mode, process.cwd(), 'VITE_').VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const connect = ["'self'", supabase ? new URL(supabase).origin : ''].filter(Boolean).join(' ')
  const policy = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src ${connect}`,
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
  return {
    name: 'csp',
    apply: 'build',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' }],
  }
}

export default defineConfig(({ mode }) => ({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), spaFallback(), csp(mode)],
  server: { port: 5173 },
  // Each course (uz, ru) is one lazily loaded chunk of ~200 KB gzipped; the app shell is similar.
  build: { chunkSizeWarningLimit: 1000 },
  test: { environment: 'node', setupFiles: ['src/test-setup.ts'] },
}) as never)
