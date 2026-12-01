#!/usr/bin/env node
/**
 * capture.cjs — render a real page in headless Chromium and save screenshots
 * for visual self-critique. Part of the visual-art-direction skill.
 *
 * Usage:
 *   node capture.cjs --url http://localhost:5173/ --out <dir> [options]
 *
 * Options:
 *   --name <slug>        file prefix (default: "shot")
 *   --viewports <list>   comma list of desktop,tablet,mobile (default: desktop,mobile)
 *   --dpr <n>            device scale factor (default: 2; use 1 for quick internal checks)
 *   --full               capture the full scrollable page instead of the first screen
 *   --scroll             scroll the whole page once first so scroll-triggered reveals run
 *   --reduced-motion     emulate prefers-reduced-motion: reduce (captures the end state)
 *   --wait <ms>          settle time after load (default: 1200)
 *   --hover <selector>   hover an element before capturing
 *   --click <selector>   click an element before capturing (e.g. open a drawer)
 *   --after-click <ms>   wait after the click (default: 800)
 *   --selector <css>     capture only this element instead of the viewport
 *
 * Output: PNG files at <out>/<name>-<viewport>.png, and a JSON report on stdout
 * with console errors, failed requests and horizontal overflow per viewport.
 * Exit code 0 on success, 1 on a capture failure.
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
  const args = { viewports: 'desktop,mobile', dpr: 2, wait: 1200, afterClick: 800, name: 'shot' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    switch (a) {
      case '--url': args.url = next(); break;
      case '--out': args.out = next(); break;
      case '--name': args.name = next(); break;
      case '--viewports': args.viewports = next(); break;
      case '--dpr': args.dpr = Number(next()); break;
      case '--full': args.full = true; break;
      case '--scroll': args.scroll = true; break;
      case '--reduced-motion': args.reducedMotion = true; break;
      case '--wait': args.wait = Number(next()); break;
      case '--hover': args.hover = next(); break;
      case '--click': args.click = next(); break;
      case '--after-click': args.afterClick = Number(next()); break;
      case '--selector': args.selector = next(); break;
      default:
        throw new Error(`Unknown argument: ${a}`);
    }
  }
  if (!args.url || !args.out) throw new Error('--url and --out are required');
  return args;
}

async function launch() {
  try {
    return await chromium.launch({ headless: true });
  } catch (firstErr) {
    if (!process.env.CHROMIUM_PATH) throw firstErr;
    return chromium.launch({
      headless: true,
      executablePath: process.env.CHROMIUM_PATH,
      args: ['--no-sandbox'],
    });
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

async function captureOne(browser, args, vpName) {
  const size = VIEWPORTS[vpName];
  if (!size) throw new Error(`Unknown viewport: ${vpName}`);

  const context = await browser.newContext({
    viewport: size,
    deviceScaleFactor: args.dpr,
    reducedMotion: args.reducedMotion ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  const consoleErrors = [];
  const failedRequests = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 300));
  });
  page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${String(err.message).slice(0, 300)}`));
  page.on('requestfailed', (req) => failedRequests.push(req.url().slice(0, 200)));

  await page.goto(args.url, { waitUntil: 'networkidle', timeout: 30000 });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.waitForTimeout(args.wait);

  if (args.scroll) await scrollThrough(page);
  if (args.hover) await page.hover(args.hover);
  if (args.click) {
    await page.click(args.click);
    await page.waitForTimeout(args.afterClick);
  }

  const overflow = await page.evaluate(() => {
    const el = document.documentElement;
    return { scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, overflowsX: el.scrollWidth > el.clientWidth };
  });

  const file = path.join(args.out, `${args.name}-${vpName}.png`);
  if (args.selector) {
    await page.locator(args.selector).first().screenshot({ path: file });
  } else {
    await page.screenshot({ path: file, fullPage: !!args.full });
  }

  await context.close();
  return {
    viewport: vpName,
    size: `${size.width}x${size.height}`,
    dpr: args.dpr,
    file,
    horizontalOverflow: overflow.overflowsX,
    consoleErrors,
    failedRequests,
  };
}

(async () => {
  const args = parseArgs(process.argv.slice(2));
  fs.mkdirSync(args.out, { recursive: true });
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
