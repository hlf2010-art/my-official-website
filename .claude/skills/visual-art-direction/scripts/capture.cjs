#!/usr/bin/env node
/**
 * capture.cjs — render a real page in headless Chromium and save screenshots
 * for visual self-critique. Part of the visual-art-direction skill.
 *
 * Usage:
 *   node capture.cjs --url http://localhost:5173/ --out <dir> [options]
 *
 * Page and timing
 *   --name <slug>             file prefix (default: "shot")
 *   --viewports <list>        comma list of desktop,tablet,mobile (default: desktop,mobile)
 *   --dpr <n>                 device scale factor (default: 2; 1 for quick internal checks)
 *   --timeout <ms>            navigation / --wait-for timeout (default: 60000)
 *   --wait-for <js expr>      wait until this expression is true after load
 *   --wait <ms>               settle time after load and --wait-for (default: 1200)
 *   --reduced-motion          emulate prefers-reduced-motion: reduce (captures the end state)
 *
 * Intro gates (loaders, cookie walls, "seen once" flags)
 *   --session-storage k=v     set sessionStorage before any page script runs (repeatable)
 *   --local-storage k=v       set localStorage before any page script runs (repeatable)
 *   --init-script <file>      run a JS file before any page script runs
 *
 * What to capture
 *   --full                    capture the full scrollable page instead of the first screen
 *   --scroll                  scroll the whole page once first so scroll-triggered reveals run
 *   --hover <selector>        hover an element before capturing
 *   --click <selector>        click an element before capturing (e.g. open a drawer)
 *   --after-click <ms>        wait after the click (default: 800)
 *   --selector <css>          capture only this element
 *
 * Motion frames (deterministic filmstrip)
 *   --frames <ms,ms,...>      freeze the page clock and capture at these page-time offsets
 *   --anchor <js expr>        offsets count from the moment this becomes true (else from
 *                             DOMContentLoaded). Make it specific to the state you want:
 *                             early in load, before CSS applies, loose checks match too soon.
 *   --anchor-step <ms>        page-time step while waiting for the anchor (default: 16)
 *   --anchor-timeout <ms>     give up after this much page time (default: 8000)
 *   With --hover / --click, frames count from that interaction instead (after
 *   --wait-for / --anchor). Page time is readable in conditions:
 *   "performance.now() > 5000" waits for an entrance to finish.
 *   The frozen clock drives JS animation (GSAP, rAF, timers, smooth scroll).
 *   CSS transitions and keyframes run on real time; pause and seek those with
 *   the Web Animations API (document.getAnimations()) in an --init-script.
 *
 * Accessibility
 *   --focus-scope <css>       report the focusable elements inside this container in DOM
 *                             order, and whether that matches the visual top-to-bottom order
 *
 * Output: PNGs in <out>, and a JSON report on stdout with console errors, failed
 * requests, horizontal overflow, frame files and focus order per viewport.
 * Exit code 0 on success, 1 on failure.
 *
 * Why frames freeze the clock: screenshots can take longer than a whole
 * animation (WebGL rendered in software, large pages), so fixed waits land
 * frames late. With page.clock installed AND paused, rAF / timers / Date only
 * advance when runFor() is called, so each frame lands at its exact offset.
 * Gotchas this script handles: install() alone does not freeze time; pausing
 * only after a full load can miss a short animation window; and
 * locator.screenshot() can return a stale frame while the clock is paused, so
 * frames use page.screenshot with a clip box.
 *
 * Browser: uses the pre-installed Chromium. Do not run `playwright install`.
 * If the default launch fails, set CHROMIUM_PATH to the binary.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 1024, height: 768 },
  mobile: { width: 390, height: 844 },
};

function parseArgs(argv) {
  const args = {
    viewports: 'desktop,mobile', dpr: 2, wait: 1200, afterClick: 800, name: 'shot',
    timeout: 60000, sessionStorage: [], localStorage: [], anchorStep: 16, anchorTimeout: 8000,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`${a} needs a value`);
      return v;
    };
    switch (a) {
      case '--url': args.url = next(); break;
      case '--out': args.out = next(); break;
      case '--name': args.name = next(); break;
      case '--viewports': args.viewports = next(); break;
      case '--dpr': args.dpr = Number(next()); break;
      case '--timeout': args.timeout = Number(next()); break;
      case '--wait-for': args.waitFor = next(); break;
      case '--wait': args.wait = Number(next()); break;
      case '--reduced-motion': args.reducedMotion = true; break;
      case '--session-storage': args.sessionStorage.push(next()); break;
      case '--local-storage': args.localStorage.push(next()); break;
      case '--init-script': args.initScript = next(); break;
      case '--full': args.full = true; break;
      case '--scroll': args.scroll = true; break;
      case '--hover': args.hover = next(); break;
      case '--click': args.click = next(); break;
      case '--after-click': args.afterClick = Number(next()); break;
      case '--selector': args.selector = next(); break;
      case '--frames': args.frames = next().split(',').map(Number); break;
      case '--anchor': args.anchor = next(); break;
      case '--anchor-step': args.anchorStep = Number(next()); break;
      case '--anchor-timeout': args.anchorTimeout = Number(next()); break;
      case '--focus-scope': args.focusScope = next(); break;
      default:
        throw new Error(`Unknown argument: ${a}`);
    }
  }
  if (!args.url || !args.out) throw new Error('--url and --out are required');
  return args;
}

function splitKV(s) {
  const i = s.indexOf('=');
  if (i < 1) throw new Error(`expected key=value, got "${s}"`);
  return [s.slice(0, i), s.slice(i + 1)];
}

async function launch() {
  try {
    return await chromium.launch({ headless: true });
  } catch (firstErr) {
    if (!process.env.CHROMIUM_PATH) throw firstErr;
    return chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] });
  }
}

/* Dev servers (Vite, Next) compile on the first request, and again after a
 * hot update; the first navigation can time out. One untimed-out warm-up
 * request absorbs that cost before any browser work. */
async function warmUp(url, timeout) {
  if (!/^https?:/.test(url)) return;
  try {
    await fetch(url, { signal: AbortSignal.timeout(timeout) });
  } catch {
    /* the real navigation below reports a genuine failure */
  }
}

async function gotoWithRetry(page, url, timeout, waitUntil = 'networkidle') {
  try {
    await page.goto(url, { waitUntil, timeout });
  } catch (err) {
    await page.waitForTimeout(2000);
    await page.goto(url, { waitUntil, timeout });
  }
}

async function scrollThrough(page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = await page.evaluate(() => Math.round(window.innerHeight * 0.8));
  for (let y = 0; y < height; y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(150);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
}

async function focusOrder(page, scope) {
  return page.evaluate((sel) => {
    const root = document.querySelector(sel);
    if (!root) return { error: `no element matches ${sel}` };
    const q = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
    const items = [...root.querySelectorAll(q)]
      .filter((el) => el.getClientRects().length > 0)
      .map((el) => {
        const r = el.getBoundingClientRect();
        const label = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 32);
        return { label, top: r.top, left: r.left };
      });
    const visual = [...items].sort((a, b) => (Math.abs(a.top - b.top) > 4 ? a.top - b.top : a.left - b.left));
    return {
      dom: items.map((i) => i.label),
      matchesVisual: items.every((it, idx) => it === visual[idx]),
    };
  }, scope);
}

async function clipFor(page, selector) {
  if (!selector) return undefined;
  const box = await page.locator(selector).first().boundingBox();
  if (!box) return undefined;
  const pad = 8;
  return { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad), width: box.width + pad * 2, height: box.height + pad * 2 };
}

async function captureOne(browser, args, vpName) {
  const size = VIEWPORTS[vpName];
  if (!size) throw new Error(`Unknown viewport: ${vpName}`);

  const context = await browser.newContext({
    viewport: size,
    deviceScaleFactor: args.dpr,
    reducedMotion: args.reducedMotion ? 'reduce' : 'no-preference',
  });
  const session = args.sessionStorage.map(splitKV);
  const local = args.localStorage.map(splitKV);
  if (session.length || local.length) {
    await context.addInitScript(({ session, local }) => {
      try {
        for (const [k, v] of session) sessionStorage.setItem(k, v);
        for (const [k, v] of local) localStorage.setItem(k, v);
      } catch {
        /* storage blocked: the page runs as a first visit */
      }
    }, { session, local });
  }
  if (args.initScript) await context.addInitScript({ path: path.resolve(args.initScript) });

  const page = await context.newPage();
  const consoleErrors = [];
  const failedRequests = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 300));
  });
  page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${String(err.message).slice(0, 300)}`));
  page.on('requestfailed', (req) => failedRequests.push(req.url().slice(0, 200)));

  const result = { viewport: vpName, size: `${size.width}x${size.height}`, dpr: args.dpr };

  if (args.frames) {
    /* ——— Deterministic filmstrip ———
     * Page time is frozen before the first script runs, so nothing animates
     * while the page loads and a short anchor window cannot be missed. Load
     * only to DOMContentLoaded; everything after that advances by stepping
     * the clock — --wait-for included, since a frozen page never satisfies
     * a time-dependent condition by itself. */
    await page.clock.install();
    await page.clock.pauseAt(Date.now() + 1000);
    await gotoWithRetry(page, args.url, args.timeout, 'domcontentloaded');
    let stepped = 0;
    const stepUntil = async (expr, flag) => {
      while (!(await page.evaluate(expr))) {
        await page.clock.runFor(args.anchorStep);
        stepped += args.anchorStep;
        if (stepped > args.anchorTimeout) {
          throw new Error(`${flag} never became true within ${args.anchorTimeout} ms of page time`);
        }
      }
    };
    if (args.waitFor) await stepUntil(args.waitFor, '--wait-for');
    if (args.anchor) await stepUntil(args.anchor, '--anchor');
    result.anchorAfterMs = stepped;
    /* Interaction-triggered motion: frames count from the hover/click. force
     * skips Playwright's "stable" check, which waits on animation frames a
     * frozen clock never produces. */
    if (args.hover) await page.hover(args.hover, { force: true });
    if (args.click) await page.click(args.click, { force: true });
    result.framesFrom = args.click ? 'click' : args.hover ? 'hover' : args.anchor ? 'anchor' : 'DOMContentLoaded';
    result.frames = [];
    let at = 0;
    for (const ms of args.frames) {
      if (ms > at) {
        await page.clock.runFor(ms - at);
        at = ms;
      }
      const file = path.join(args.out, `${args.name}-${vpName}-${String(ms).padStart(5, '0')}.png`);
      await page.screenshot({ path: file, fullPage: !!args.full, clip: await clipFor(page, args.selector) });
      result.frames.push({ ms, file });
    }
  } else {
    /* ——— Single settled capture ——— */
    await gotoWithRetry(page, args.url, args.timeout);
    await page.evaluate(() => document.fonts && document.fonts.ready);
    if (args.waitFor) await page.waitForFunction(args.waitFor, null, { timeout: args.timeout });
    await page.waitForTimeout(args.wait);
    if (args.scroll) await scrollThrough(page);
    if (args.hover) await page.hover(args.hover);
    if (args.click) {
      await page.click(args.click);
      await page.waitForTimeout(args.afterClick);
    }
    const file = path.join(args.out, `${args.name}-${vpName}.png`);
    if (args.selector) {
      await page.locator(args.selector).first().screenshot({ path: file });
    } else {
      await page.screenshot({ path: file, fullPage: !!args.full });
    }
    result.file = file;
  }

  const overflow = await page.evaluate(() => {
    const el = document.documentElement;
    return el.scrollWidth > el.clientWidth;
  });
  result.horizontalOverflow = overflow;
  if (args.focusScope) result.focusOrder = await focusOrder(page, args.focusScope);
  result.consoleErrors = consoleErrors;
  result.failedRequests = failedRequests;

  await context.close();
  return result;
}

(async () => {
  const args = parseArgs(process.argv.slice(2));
  fs.mkdirSync(args.out, { recursive: true });
  await warmUp(args.url, args.timeout);
  const names = args.viewports.split(',').map((s) => s.trim()).filter(Boolean);
  const browser = await launch();
  const report = { url: args.url, captures: [] };
  try {
    for (const vp of names) {
      report.captures.push(await captureOne(browser, args, vp));
    }
  } finally {
    await browser.close();
  }
  console.log(JSON.stringify(report, null, 2));
})().catch((err) => {
  console.error(`capture failed: ${err.message}`);
  process.exit(1);
});
