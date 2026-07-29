/* Vercel Serverless Function — DeepSeek chat proxy
 * Shares prompts, tools and the SSE relay with the EdgeOne edge function
 * (single source of truth: edge-functions/api/chat.js).
 * Env: DEEPSEEK_API_KEY (Vercel project settings)
 */

import {
  callUpstreamWithFallback,
  parseChatBody,
  streamRelay,
} from '../edge-functions/api/chat.js';

/* Naive per-IP rate limit (per lambda instance): 15 requests / minute */
const buckets = new Map();
function rateOk(ip) {
  const now = Date.now();
  const b = buckets.get(ip);
  if (!b || now > b.reset) {
    buckets.set(ip, { count: 1, reset: now + 60000 });
    return true;
  }
  if (b.count >= 15) return false;
  b.count += 1;
  return true;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'method_not_allowed' });
    return;
  }

  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0] || 'anon';
  if (!rateOk(ip)) {
    res.status(429).json({ error: 'rate_limited' });
    return;
  }

  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'missing_api_key' });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = null;
    }
  }
  const { lang, messages } = parseChatBody(body);
  if (messages.length === 0) {
    res.status(400).json({ error: 'bad_request' });
    return;
  }

  let upstream;
  try {
    upstream = await callUpstreamWithFallback(apiKey, lang, messages);
  } catch {
    res.status(502).json({ error: 'upstream_unreachable' });
    return;
  }

  if (!upstream.ok || !upstream.body) {
    res.status(502).json({ error: 'upstream_error', status: upstream.status });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');

  const sink = {
    write: (s) => res.write(s),
    end: () => res.end(),
  };
  try {
    await streamRelay(upstream, sink, lang);
  } catch {
    try {
      res.end();
    } catch {
      /* client disconnected */
    }
  }
}
