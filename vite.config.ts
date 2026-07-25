import path from "path"
import type { IncomingMessage, ServerResponse } from "node:http"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv } from "vite"
import { inspectAttr } from 'plugin-inspect-react-code'

interface ChatMsg { role: 'user' | 'assistant'; content: string }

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
          // @ts-ignore plain-JS module, no type declarations
          const { SYSTEM_PROMPT_ZH, SYSTEM_PROMPT_EN } = await import('./edge-functions/api/chat.js')
          const rawMessages: ChatMsg[] = Array.isArray(body?.messages) ? body.messages.slice(-12) : []
          const lang = body?.lang === 'en' ? 'en' : 'zh'
          const messages = rawMessages
            .filter((m: ChatMsg) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
            .map((m: ChatMsg) => ({ role: m.role, content: m.content.slice(0, 1500) }))
          const upstream = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
              model: 'deepseek-v4-flash',
              stream: true,
              temperature: 0.3,
              max_tokens: 1500,
              messages: [{ role: 'system', content: lang === 'en' ? SYSTEM_PROMPT_EN : SYSTEM_PROMPT_ZH }, ...messages],
            }),
          })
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
          const reader = upstream.body.getReader()
          for (;;) {
            const { done, value } = await reader.read()
            if (done) break
            res.write(Buffer.from(value))
          }
          res.end()
        } catch (e) {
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
    base: './',
    plugins: [inspectAttr(), react(), devChatProxy(env.DEEPSEEK_API_KEY)],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  }
});
