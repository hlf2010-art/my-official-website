import path from "path"
import type { IncomingMessage, ServerResponse } from "node:http"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv } from "vite"
import { inspectAttr } from 'plugin-inspect-react-code'
import routeManifest from './src/content/route-manifest.json'
import { applyRouteHead } from './src/lib/routeHead.js'
import type { HeadManifest } from './src/lib/routeHead.js'

/* Fills the head of index.html for the Chinese home page from the route
 * manifest, so every build (and dev) starts from complete, consistent tags.
 * scripts/prerender-routes.mjs then rewrites them per route. */
function routeHeadPlugin() {
  const manifest = routeManifest as unknown as HeadManifest
  const home = manifest.routes.find((route) => route.path === '/zh')
  return {
    name: 'route-head',
    transformIndexHtml(html: string) {
      return home ? applyRouteHead(html, manifest, home) : html
    },
  }
}

/* Local dev chat proxy: Vite dev has no serverless/edge runtime, so /api/chat
 * is handled right here in the dev server. The key lives in .env.local
 * (gitignored). System prompts are shared with the EdgeOne edge function. */
function devChatProxy(apiKey: string | undefined) {
  return {
    name: 'dev-chat-proxy',
    configureServer(server: { middlewares: { use: (route: string, handler: (req: IncomingMessage, res: ServerResponse) => void) => void } }) {
      server.middlewares.use('/api/chat', async (req: IncomingMessage, res: ServerResponse) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end(JSON.stringify({ error: 'method_not_allowed' }))
          return
        }
        if (!apiKey) {
          res.statusCode = 500
          res.end(JSON.stringify({ error: 'missing_api_key', hint: 'add DEEPSEEK_API_KEY to .env.local' }))
          return
        }
        try {
          const chunks: Buffer[] = []
          for await (const c of req) chunks.push(c as Buffer)
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
          // @ts-expect-error plain-JS module, no type declarations
          const mod = await import('./edge-functions/api/chat.js')
          const { lang, messages } = mod.parseChatBody(body)
          if (messages.length === 0) {
            res.statusCode = 400
            res.end(JSON.stringify({ error: 'bad_request' }))
            return
          }
          let upstream
          try {
            upstream = await mod.callUpstreamWithFallback(apiKey, lang, messages)
          } catch {
            res.statusCode = 502
            res.end(JSON.stringify({ error: 'upstream_unreachable' }))
            return
          }
          if (!upstream.ok || !upstream.body) {
            res.statusCode = 502
            res.end(JSON.stringify({ error: 'upstream_error', status: upstream.status }))
            return
          }
          res.writeHead(200, {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            'X-Accel-Buffering': 'no',
          })
          await mod.streamRelay(upstream, { write: (s: string) => res.write(s), end: () => res.end() }, lang)
        } catch {
          if (!res.headersSent) res.statusCode = 500
          res.end(JSON.stringify({ error: 'dev_proxy_error' }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: '/',
    /* scripts/prerender-routes.mjs reads the manifest to preload each
       route's view chunk, then removes it from dist. */
    build: { manifest: true },
    plugins: [mode === 'development' ? inspectAttr() : null, react(), routeHeadPlugin(), devChatProxy(env.DEEPSEEK_API_KEY)].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  }
});
