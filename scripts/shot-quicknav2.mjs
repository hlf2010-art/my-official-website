/**
 * Second pass: rail after the hover-only-label fix (desktop) + the mobile
 * chapter pill/sheet and mobile works index that the first run missed.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE || 'http://localhost:7400/';
const CDP = 'http://127.0.0.1:9339';
const OUT = join(ROOT, 'validation-shots');
mkdirSync(OUT, { recursive: true });

const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function cleanup() {
  for (const c of children.splice(0)) {
    try {
      if (c.pid) spawnSync('taskkill', ['/F', '/T', '/PID', String(c.pid)], { stdio: 'ignore' });
    } catch {}
  }
}
process.on('exit', cleanup);

async function serverUp() {
  try {
    return (await fetch(BASE, { signal: AbortSignal.timeout(1500) })).ok;
  } catch {
    return false;
  }
}

let vite = null;
async function ensureServer() {
  if (await serverUp()) return;
  const isPreview = BASE.includes('7400');
  vite = spawn(
    process.execPath,
    [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), ...(isPreview ? ['preview'] : []), '--port', new URL(BASE).port, '--strictPort', '--host', '127.0.0.1'],
    { cwd: ROOT, stdio: 'ignore' }
  );
  children.push(vite);
  for (let i = 0; i < 80 && !(await serverUp()); i++) await sleep(500);
  if (!(await serverUp())) throw new Error('server did not start');
  console.log('server (re)started on ' + BASE);
}

async function main() {
  await ensureServer();
  const browser = spawn(BROWSER, ['--headless=new', '--remote-debugging-port=9339', `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-qn2-profile')}`, '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });
  children.push(browser);
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(CDP + '/json/version')).ok) break;
    } catch {}
    await sleep(250);
  }
  const list = await (await fetch(CDP + '/json/list')).json();
  const page = list.find((t) => t.type === 'page');
  const ws = await new Promise((res, rej) => {
    const s = new WebSocket(page.webSocketDebuggerUrl);
    s.onopen = () => res(s);
    s.onerror = rej;
  });
  let msgId = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((res) => {
      const id = ++msgId;
      pending.set(id, res);
      ws.send(JSON.stringify({ id, method, params }));
    });
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved ' + name);
  };
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (r.result?.exceptionDetails) console.log('JS EX:', JSON.stringify(r.result.exceptionDetails).slice(0, 300));
    return r.result?.result?.value;
  };
  const scrollInstant = async (y) => {
    /* Lenis pulls native scrolls back to its internal target — re-assert. */
    for (let i = 0; i < 6; i++) {
      await evalJs(`(window.__lenis && window.__lenis.current)
        ? window.__lenis.current.scrollTo(${y}, { immediate: true, force: true })
        : window.scrollTo({ top: ${y}, behavior: 'instant' });
        window.dispatchEvent(new Event('scroll'));`);
      await sleep(350);
    }
    await sleep(500);
  };

  await send('Page.enable');

  /* ——— Desktop: rail after fix ——— */
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await sleep(9500);

  // 0. Works index with per-case subtitles (desktop)
  await evalJs(`window.dispatchEvent(new CustomEvent('linfeng-open-works-index'));`);
  await sleep(1400);
  await shot('qn2-0-desktop-index.png');
  await evalJs(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));`);
  await sleep(700);

  await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"manufacturing-copilot"}));`);
  await sleep(4500);
  await scrollInstant(2600);
  await shot('qn2-1-rail-quiet.png');

  // hover one rail tick → label appears (React simulates enter via mouseover)
  await evalJs(`(() => {
    const rail = document.querySelector('nav[aria-label="章节"], nav[aria-label="Chapters"]');
    const btns = [...rail.querySelectorAll('button')];
    btns[3].dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
  })()`);
  await sleep(700);
  await shot('qn2-2-rail-hover.png');

  /* ——— Mobile ——— */
  await ensureServer();
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(9500);

  // hamburger → 项目 → mobile works index
  await evalJs(`document.querySelector('button[aria-label="Open menu"]')?.click()`);
  await sleep(900);
  await evalJs(`(() => {
    const btns = [...document.querySelectorAll('[role="dialog"] button')];
    const works = btns.find((b) => /项目|作品|Works/.test(b.textContent || ''));
    if (works) works.click();
  })()`);
  await sleep(1400);
  await shot('qn2-3-mobile-index.png');

  // pick a case from the index → detail; pill appears after scroll
  await evalJs(`(() => {
    const rows = [...document.querySelectorAll('[role="dialog"] button')].filter((b) => b.textContent.includes('跨境招聘'));
    if (rows[0]) rows[0].click();
  })()`);
  await sleep(4500);
  await scrollInstant(2200);
  await shot('qn2-4-mobile-pill.png');

  // pill → bottom sheet
  await evalJs(`(() => {
    const btns = [...document.querySelectorAll('button')];
    const pill = btns.find((b) => /章节|Chapters/.test(b.textContent || ''));
    if (pill) pill.click();
  })()`);
  await sleep(1000);
  await shot('qn2-5-mobile-sheet.png');

  // tap a chapter in the sheet
  await evalJs(`(() => {
    const sheet = document.querySelectorAll('[role="dialog"]');
    const btns = [...document.querySelectorAll('button')].filter((b) => /设计决策|Decisions/.test(b.textContent || ''));
    if (btns[0]) btns[0].click();
  })()`);
  await sleep(2000);
  await shot('qn2-6-mobile-sheet-jump.png');

  const overflow = await evalJs('document.scrollingElement.scrollWidth - window.innerWidth');
  console.log('mobile horizontal overflow px:', overflow);
  ws.close();
  console.log('pass-2 complete');
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
