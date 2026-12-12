#!/usr/bin/env node
// Evidence collector for the personal-website-audit skill.
// Renders every route in a real Chromium at several viewports and records what a
// visitor would actually get: screenshots, visible text, head metadata, console
// errors, failed requests, layout overflow, small tap targets, images and links.
// It never edits the site. Only dependency: Playwright.
//
// Usage:
//   node collect-evidence.mjs --base https://example.com --out ./audit-runs/2026-12-11
//   node collect-evidence.mjs --base http://127.0.0.1:4173 --routes /zh,/en,/zh/about --viewports desktop,mobile
//   Options: --routes <comma list | file with one path per line> (default: read <base>/sitemap.xml)
//            --viewports desktop,tablet,mobile   --settle <ms, default 2500>   --max-height <px, default 16000>
//            --reduced-motion   --no-full   --no-external   --dpr <1|2, default 1>
//            --frames <comma list of routes | all>: also save viewport frames while wheel-scrolling,
//              for scroll-driven or pinned sections that full-page screenshots cannot show truthfully

import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = require('playwright')); }

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, cur, i, arr) => {
  if (!cur.startsWith('--')) return acc;
  const next = arr[i + 1];
  acc.push([cur.slice(2), next && !next.startsWith('--') ? next : true]);
  return acc;
}, []));

if (!args.base || !args.out) {
  console.error('Required: --base <url> --out <dir>');
  process.exit(2);
}

const base = String(args.base).replace(/\/$/, '');
const out = path.resolve(String(args.out));
const settle = Number(args.settle ?? 2500);
const maxHeight = Number(args['max-height'] ?? 16000);
const dpr = Number(args.dpr ?? 1);
const VIEWPORTS = {
  desktop: { width: 1440, height: 900, isMobile: false, hasTouch: false },
  tablet: { width: 820, height: 1180, isMobile: true, hasTouch: true },
  mobile: { width: 390, height: 844, isMobile: true, hasTouch: true },
};
const viewportNames = String(args.viewports ?? 'desktop,tablet,mobile').split(',').map((s) => s.trim()).filter((v) => VIEWPORTS[v]);

const slug = (route) => (route.replace(/^\/|\/$/g, '').replace(/[^a-z0-9]+/gi, '-') || 'root');

async function fetchStatus(url, method = 'GET') {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 12000);
    const res = await fetch(url, { method, redirect: 'follow', signal: ctrl.signal });
    clearTimeout(t);
    const body = method === 'GET' ? await res.text() : '';
    return { url, status: res.status, finalUrl: res.url, contentType: res.headers.get('content-type'), headers: Object.fromEntries(res.headers), body };
  } catch (error) {
    return { url, status: null, error: String(error.cause?.code || error.name || error) };
  }
}

async function resolveRoutes() {
  if (args.routes && args.routes !== true) {
    const value = String(args.routes);
    if (existsSync(value)) return (await readFile(value, 'utf8')).split('\n').map((s) => s.trim()).filter(Boolean);
    return value.split(',').map((s) => s.trim()).filter(Boolean);
  }
  const sitemap = await fetchStatus(`${base}/sitemap.xml`);
  const locs = [...(sitemap.body ?? '').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  return locs.length ? [...new Set(locs)] : ['/'];
}

// Runs inside the page. Keep it self-contained.
function inspectPage({ viewportHeight, mobile }) {
  const q = (s) => document.querySelector(s);
  const meta = (sel) => q(sel)?.getAttribute('content') ?? null;
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05;
  };
  const jsonLd = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => {
    try { const d = JSON.parse(s.textContent); const items = Array.isArray(d) ? d : d['@graph'] ?? [d]; return items.map((i) => i['@type']); } catch { return ['INVALID_JSON']; }
  }).flat();
  const og = Object.fromEntries([...document.querySelectorAll('meta[property^="og:"], meta[name^="twitter:"]')].map((m) => [m.getAttribute('property') || m.getAttribute('name'), m.getAttribute('content')]));
  const headings = [...document.querySelectorAll('h1,h2,h3')].map((h) => `${h.tagName}${visible(h) ? '' : '(hidden)'}: ${h.innerText.replace(/\s+/g, ' ').trim().slice(0, 90)}`);
  const imgs = [...document.images];
  const links = [...document.querySelectorAll('a[href]')].map((a) => ({ href: a.getAttribute('href'), abs: a.href, text: (a.innerText || a.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 60), target: a.target || null, rel: a.rel || null }));
  const missingAnchors = links.filter((l) => l.href.startsWith('#') && l.href.length > 1 && !document.getElementById(decodeURIComponent(l.href.slice(1)))).map((l) => l.href);
  const unnamedControls = [...document.querySelectorAll('button, a[href], [role="button"], input, select, textarea')].filter((el) => visible(el) && !(el.innerText?.trim() || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title') || el.getAttribute('alt') || el.querySelector('img[alt]:not([alt=""])') || (el.labels && el.labels.length))).map((el) => el.outerHTML.slice(0, 120));
  let smallTargets = [];
  if (mobile) {
    smallTargets = [...document.querySelectorAll('a[href], button, [role="button"], input, select')].filter(visible).map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width < 24 || r.height < 24)
      .map(({ el, r }) => `${Math.round(r.width)}x${Math.round(r.height)} ${(el.innerText || el.getAttribute('aria-label') || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 40)}`);
  }
  // Text a visitor sees on the first screen, before scrolling: one line per visible text block.
  const blocks = 'h1,h2,h3,h4,h5,h6,p,li,a,button,figcaption,blockquote,dt,dd,label,td,th';
  const firstScreen = [];
  for (const el of document.querySelectorAll(blocks)) {
    if (!visible(el) || el.parentElement?.closest(blocks)) continue;
    const r = el.getBoundingClientRect();
    if (r.top >= viewportHeight || r.bottom <= 0) continue;
    const text = el.innerText.replace(/\s+/g, ' ').trim();
    if (text) firstScreen.push(text);
  }
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
  const duplicateIds = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
  let tinyText = 0;
  if (mobile) {
    for (const el of document.querySelectorAll('p, span, a, li, small, figcaption, label, button')) {
      if (el.childElementCount === 0 && el.innerText?.trim() && visible(el) && parseFloat(getComputedStyle(el).fontSize) < 12) tinyText += 1;
    }
  }
  return {
    lang: document.documentElement.lang || null,
    title: document.title,
    description: meta('meta[name="description"]'),
    robots: meta('meta[name="robots"]'),
    canonical: q('link[rel="canonical"]')?.href ?? null,
    hreflang: [...document.querySelectorAll('link[rel="alternate"][hreflang]')].map((l) => `${l.hreflang}=${l.href}`),
    og,
    jsonLd,
    h1Count: document.querySelectorAll('h1').length,
    headings,
    imagesTotal: imgs.length,
    imagesMissingAlt: imgs.filter((i) => !i.hasAttribute('alt')).map((i) => i.currentSrc || i.src).slice(0, 15),
    imagesBroken: imgs.filter((i) => i.complete && i.naturalWidth === 0 && (i.currentSrc || i.src)).map((i) => i.currentSrc || i.src).slice(0, 15),
    links,
    missingAnchors,
    unnamedControls: unnamedControls.slice(0, 15),
    horizontalOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
    smallTargets: smallTargets.slice(0, 25),
    smallTargetCount: smallTargets.length,
    tinyTextCount: tinyText,
    documentHeight: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
    firstScreenText: firstScreen.join(' / ').slice(0, 1500),
    duplicateIds,
  };
}

async function scrollThrough(page) {
  const h = await page.evaluate(() => window.innerHeight);
  let last = -1;
  for (let i = 0; i < 80; i += 1) {
    const y = await page.evaluate((step) => { window.scrollBy(0, step); return window.scrollY; }, Math.round(h * 0.8));
    await page.waitForTimeout(220);
    if (y === last) break;
    last = y;
  }
  await page.waitForTimeout(600);
}

async function captureFrames(page, dir, name) {
  // Real wheel scrolling, so smooth-scroll libraries and scroll-driven animations behave as for a visitor.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  const h = await page.evaluate(() => window.innerHeight);
  const files = [];
  let last = -1;
  for (let i = 0; i < 40; i += 1) {
    const file = path.join(dir, `${name}-frame-${String(i).padStart(2, '0')}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 70 });
    files.push(path.relative(out, file));
    await page.mouse.wheel(0, Math.round(h * 0.85));
    // Smooth-scroll libraries keep moving after the wheel event: wait until scrollY settles (max ~2.5s).
    let y = await page.evaluate(() => Math.round(window.scrollY));
    for (let t = 0; t < 10; t += 1) {
      await page.waitForTimeout(250);
      const next = await page.evaluate(() => Math.round(window.scrollY));
      if (next === y) break;
      y = next;
    }
    await page.waitForTimeout(300);
    if (Math.abs(y - last) < 2) break;
    last = y;
  }
  return files;
}
const frameRoutes = args.frames && args.frames !== true ? String(args.frames).split(',').map((s) => s.trim()) : [];

const routes = await resolveRoutes();
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const results = [];

for (const vpName of viewportNames) {
  const vp = VIEWPORTS[vpName];
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: dpr, isMobile: vp.isMobile, hasTouch: vp.hasTouch, reducedMotion: args['reduced-motion'] ? 'reduce' : 'no-preference' });
  await mkdir(path.join(out, 'screens', vpName), { recursive: true });
  await mkdir(path.join(out, 'text'), { recursive: true });
  for (const route of routes) {
    const page = await context.newPage();
    const consoleMsgs = [];
    const failed = [];
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) consoleMsgs.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
    page.on('pageerror', (e) => consoleMsgs.push(`pageerror: ${String(e).slice(0, 300)}`));
    page.on('requestfailed', (r) => failed.push(`${r.failure()?.errorText} ${r.url()}`));
    page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
    const url = `${base}${route}`;
    const started = Date.now();
    let status = null;
    try {
      const res = await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => page.goto(url, { waitUntil: 'load', timeout: 45000 }));
      status = res?.status() ?? null;
    } catch (error) {
      results.push({ route, viewport: vpName, url, error: String(error) });
      await page.close();
      continue;
    }
    await page.waitForTimeout(settle);
    const loadMs = Date.now() - started;
    const name = slug(route);
    await page.screenshot({ path: path.join(out, 'screens', vpName, `${name}-fold.png`) });
    const foldInfo = await page.evaluate(inspectPage, { viewportHeight: vp.height, mobile: vp.isMobile });
    let info = foldInfo;
    const lcp = await page.evaluate(() => new Promise((resolve) => {
      let v = null;
      try { new PerformanceObserver((l) => { const e = l.getEntries(); v = e[e.length - 1]?.startTime ?? v; }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch { /* unsupported */ }
      setTimeout(() => resolve(v), 300);
    }));
    let fullShot = null;
    if (!args['no-full']) {
      await scrollThrough(page);
      // Lazy sections mount only after scrolling: inspect links, images and headings again on the full page.
      info = { ...(await page.evaluate(inspectPage, { viewportHeight: vp.height, mobile: vp.isMobile })), firstScreenText: foldInfo.firstScreenText };
      const height = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(400);
      fullShot = path.join('screens', vpName, `${name}-full.png`);
      await page.screenshot({ path: path.join(out, fullShot), fullPage: height <= maxHeight, clip: height > maxHeight ? { x: 0, y: 0, width: vp.width, height: maxHeight } : undefined }).catch(async () => {
        fullShot = null;
      });
      info.fullPageTruncated = height > maxHeight;
    }
    let frames = null;
    if (frameRoutes.includes('all') || frameRoutes.includes(route)) {
      frames = await captureFrames(page, path.join(out, 'screens', vpName), name);
    }
    if (vpName !== 'tablet') {
      const text = await page.evaluate(() => document.body.innerText);
      await writeFile(path.join(out, 'text', `${vpName}-${name}.txt`), text);
    }
    results.push({ route, viewport: vpName, url, status, finalUrl: page.url(), loadMs, lcpMs: lcp ? Math.round(lcp) : null, console: consoleMsgs, failedRequests: [...new Set(failed)], fold: path.join('screens', vpName, `${name}-fold.png`), full: fullShot, frames, ...info });
    await page.close();
  }
  await context.close();
}
await browser.close();

// Site-level checks.
const probe = `/__audit-missing-${Date.now()}`;
const site = {
  base,
  generatedAt: new Date().toISOString(),
  robots: await fetchStatus(`${base}/robots.txt`),
  sitemap: await fetchStatus(`${base}/sitemap.xml`),
  llms: await fetchStatus(`${base}/llms.txt`),
  notFound: await fetchStatus(`${base}${probe}`),
  rootHeaders: (await fetchStatus(`${base}/`)).headers ?? null,
};
for (const key of ['robots', 'sitemap', 'llms', 'notFound']) {
  const b = site[key].body ?? '';
  site[key].looksLikeHtmlShell = /<!doctype html|<html/i.test(b);
  site[key].bodySample = b.slice(0, 400);
  delete site[key].body;
  delete site[key].headers;
}

// Link check: every internal path once, external links once unless --no-external.
const allLinks = new Map();
for (const r of results) for (const l of r.links ?? []) if (!allLinks.has(l.abs)) allLinks.set(l.abs, { ...l, foundOn: r.route });
const linkResults = [];
for (const [abs, l] of allLinks) {
  if (/^(mailto|tel|javascript):/i.test(abs)) { linkResults.push({ abs, kind: abs.split(':')[0], status: 'not-fetched', foundOn: l.foundOn, text: l.text }); continue; }
  const internal = abs.startsWith(base);
  if (!internal && args['no-external']) continue;
  const res = await fetchStatus(abs.split('#')[0]);
  linkResults.push({ abs, internal, status: res.status, error: res.error ?? null, finalUrl: res.finalUrl ?? null, foundOn: l.foundOn, text: l.text, target: l.target, rel: l.rel });
}

const summary = { site, routes, viewports: viewportNames, pages: results.map(({ links, ...rest }) => ({ ...rest, linkCount: links?.length ?? 0 })), links: linkResults };
await writeFile(path.join(out, 'evidence.json'), JSON.stringify(summary, null, 2));

// Human-readable digest for the auditor.
const lines = [`# Evidence digest`, ``, `Base: ${base}  `, `Generated: ${site.generatedAt}  `, `Routes: ${routes.length} × viewports: ${viewportNames.join(', ')}`, ``];
lines.push('## Site-level', '', `- robots.txt: ${site.robots.status} ${site.robots.contentType ?? ''}`, `- sitemap.xml: ${site.sitemap.status}`, `- llms.txt: ${site.llms.status}${site.llms.looksLikeHtmlShell ? ' (HTML shell served: counts as missing, not a defect by itself)' : ''}`, `- Unknown URL ${probe}: status ${site.notFound.status}${site.notFound.status === 200 ? ' (soft 404 risk)' : ''}`, `- Root response headers: ${site.rootHeaders ? Object.keys(site.rootHeaders).join(', ') : 'n/a'}`, '');
lines.push('## Pages', '', '| Route | VP | Status | Load ms | LCP ms | h1 | Console | Failed req | Overflow px | Small targets | Missing alt | Broken img |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const p of results) lines.push(`| ${p.route} | ${p.viewport} | ${p.status ?? p.error} | ${p.loadMs ?? ''} | ${p.lcpMs ?? ''} | ${p.h1Count ?? ''} | ${p.console?.length ?? ''} | ${p.failedRequests?.length ?? ''} | ${p.horizontalOverflow ?? ''} | ${p.smallTargetCount ?? ''} | ${p.imagesMissingAlt?.length ?? ''} | ${p.imagesBroken?.length ?? ''} |`);
lines.push('', '## Head metadata (desktop)', '');
for (const p of results.filter((r) => r.viewport === (viewportNames.includes('desktop') ? 'desktop' : viewportNames[0]))) {
  lines.push(`### ${p.route}`, `- lang: ${p.lang} · title: ${p.title}`, `- description: ${p.description}`, `- canonical: ${p.canonical} · robots: ${p.robots}`, `- hreflang: ${p.hreflang?.join(', ')}`, `- og:image: ${p.og?.['og:image'] ?? 'none'} · twitter:card: ${p.og?.['twitter:card'] ?? 'none'}`, `- JSON-LD: ${p.jsonLd?.join(', ') || 'none'}`, `- First screen: ${p.firstScreenText?.slice(0, 400)}`, '');
}
lines.push('## Problems found automatically', '');
for (const p of results) {
  const issues = [];
  if (p.console?.length) issues.push(`console: ${p.console.slice(0, 5).join(' / ')}`);
  if (p.failedRequests?.length) issues.push(`failed: ${p.failedRequests.slice(0, 5).join(' / ')}`);
  if (p.horizontalOverflow > 1) issues.push(`horizontal overflow ${p.horizontalOverflow}px`);
  if (p.missingAnchors?.length) issues.push(`missing anchors: ${p.missingAnchors.join(', ')}`);
  if (p.duplicateIds?.length) issues.push(`duplicate ids: ${p.duplicateIds.join(', ')}`);
  if (p.unnamedControls?.length) issues.push(`unnamed controls: ${p.unnamedControls.length}`);
  if (p.smallTargetCount) issues.push(`small targets (<24px): ${p.smallTargets.slice(0, 6).join('; ')}`);
  if (p.tinyTextCount) issues.push(`text under 12px: ${p.tinyTextCount}`);
  if (p.h1Count !== 1 && p.h1Count !== undefined) issues.push(`h1 count ${p.h1Count}`);
  if (issues.length) lines.push(`- ${p.route} [${p.viewport}]: ${issues.join(' | ')}`);
}
lines.push('', '## Links', '');
const bad = linkResults.filter((l) => l.status !== 'not-fetched' && (l.status === null || l.status >= 400));
lines.push(`Checked ${linkResults.length} unique links. Problems: ${bad.length}. A null status means the runner could not reach the host: mark it Not verified, not broken.`);
for (const l of bad) lines.push(`- ${l.status ?? 'unreachable'} ${l.abs} (on ${l.foundOn}, "${l.text}")${l.error ? ` ${l.error}` : ''}`);
for (const l of linkResults.filter((x) => x.status === 'not-fetched')) lines.push(`- ${l.kind}: ${l.abs} (on ${l.foundOn})`);
await writeFile(path.join(out, 'evidence.md'), lines.join('\n'));
console.log(`Evidence written to ${out} (${results.length} page renders, ${linkResults.length} links).`);
