/**
 * Screenshot walkthrough for the quick-navigation additions:
 * works-index overlay (home + detail) and the chapter nav (rail + sheet).
 * Boots a temporary Vite dev server on :7100 and headless Edge via CDP;
 * everything is torn down on exit. Shots land in validation-shots/.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9337';
const OUT = join(ROOT, 'validation-shots');
mkdirSync(OUT, { recursive: true });

const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
];
const BROWSER = EDGE_CANDIDATES.find((p) => existsSync(p));
if (!BROWSER) {
  console.error('No Edge/Chrome found for headless capture.');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(child) {
  if (!child || !child.pid) return;
  try {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' });
    } else {
      process.kill(-child.pid, 'SIGKILL');
    }
  } catch {}
}
function cleanup() {
  for (const c of children.splice(0)) killTree(c);
}
process.on('exit', cleanup);
process.on('SIGINT', () => process.exit(130));
process.on('SIGTERM', () => process.exit(143));

async function serverUp() {
  try {
    const r = await fetch(BASE, { signal: AbortSignal.timeout(1500) });
    return r.ok;
  } catch {
    return false;
  }
}

async function main() {
  if (await serverUp()) {
    console.log('reusing dev server already on :7100');
  } else {
    const vite = spawn(
      process.execPath,
      [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'],
      { cwd: ROOT, stdio: 'ignore' }
    );
    children.push(vite);
    let up = false;
    for (let i = 0; i < 80 && !up; i++) {
      await sleep(500);
      up = await serverUp();
    }
    if (!up) throw new Error('Vite dev server did not start');
    console.log('vite dev server up on :7100');
  }

  const browser = spawn(
    BROWSER,
    [
      '--headless=new',
      '--remote-debugging-port=9337',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-quicknav-profile')}`,
      '--disable-gpu',
      '--no-first-run',
      '--window-size=1440,900',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );
  children.push(browser);

  let devtools = false;
  for (let i = 0; i < 60 && !devtools; i++) {
    try {
      const r = await fetch(CDP + '/json/version');
      devtools = r.ok;
    } catch {}
    if (!devtools) await sleep(250);
  }
  if (!devtools) throw new Error('CDP endpoint did not come up');

  let page;
  try {
    const r = await fetch(CDP + '/json/new?about:blank', { method: 'PUT' });
    page = await r.json();
  } catch {
    const list = await (await fetch(CDP + '/json/list')).json();
    page = list.find((t) => t.type === 'page');
  }
  if (!page) throw new Error('no CDP page target');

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

  await send('Page.enable');

  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved validation-shots/' + name);
  };
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (r.result?.exceptionDetails) console.log('JS error:', JSON.stringify(r.result.exceptionDetails).slice(0, 300));
    return r.result?.result?.value;
  };
  /* Lenis-aware instant scroll (dev hook), native fallback */
  const scrollInstant = async (y) => {
    for (let i = 0; i < 3; i++) {
      await evalJs(`(window.__lenis && window.__lenis.current)
        ? window.__lenis.current.scrollTo(${y}, { immediate: true, force: true })
        : window.scrollTo({ top: ${y}, behavior: 'instant' });
        window.dispatchEvent(new Event('scroll'));`);
      await sleep(400);
    }
    await sleep(600);
  };

  /* ——— Desktop ——— */
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await sleep(9500);

  // 1. Works index opened from the top nav (real click path)
  await evalJs(`(() => {
    const btns = [...document.querySelectorAll('nav button')];
    const works = btns.find((b) => /项目|作品|Works/.test(b.textContent || ''));
    if (works) works.click();
  })()`);
  await sleep(1400);
  await shot('qn-1-index-from-nav.png');

  // 2. Hover affordance on a row (synthetic mouseenter) + click through to the case
  await evalJs(`(() => {
    const rows = [...document.querySelectorAll('[role="dialog"] button')].filter((b) => b.textContent.includes('DeckBuddy'));
    if (rows[0]) {
      rows[0].dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    }
  })()`);
  await sleep(700);
  await shot('qn-2-index-row-hover.png');
  await evalJs(`(() => {
    const rows = [...document.querySelectorAll('[role="dialog"] button')].filter((b) => b.textContent.includes('DeckBuddy'));
    if (rows[0]) rows[0].click();
  })()`);
  await sleep(2800);
  await shot('qn-3-detail-topbar.png');

  // 3. Scroll into the read — chapter rail fades in, active tick lit
  await scrollInstant(2600);
  await shot('qn-4-chapter-rail.png');

  // 4. Jump via the rail — click the "设计决策" chapter
  await evalJs(`(() => {
    const rail = document.querySelector('nav[aria-label="章节"], nav[aria-label="Chapters"]');
    if (!rail) return 'no-rail';
    const btns = [...rail.querySelectorAll('button')];
    const target = btns[btns.length - 2]; /* decisions */
    if (target) target.click();
  })()`);
  await sleep(2200);
  await shot('qn-5-chapter-jump.png');

  // 5. Index from the detail top bar — current case marked
  await evalJs(`(() => {
    const btns = [...document.querySelectorAll('button')];
    const idx = btns.find((b) => (b.textContent || '').trim() === '作品索引' || (b.textContent || '').trim() === 'Works index');
    if (idx) idx.click();
  })()`);
  await sleep(1400);
  await shot('qn-6-index-from-detail.png');
  await evalJs(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));`);
  await sleep(600);

  /* ——— Mobile ——— */
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(9500);

  // 6. Mobile index via hamburger → 项目
  await evalJs(`(() => {
    const btn = document.querySelector('button[aria-label="Open menu"]');
    if (btn) btn.click();
  })()`);
  await sleep(900);
  await evalJs(`(() => {
    const btns = [...document.querySelectorAll('[role="dialog"] button')];
    const works = btns.find((b) => /项目|作品|Works/.test(b.textContent || ''));
    if (works) works.click();
  })()`);
  await sleep(1400);
  await shot('qn-7-mobile-index.png');
  await evalJs(`(() => {
    const btns = [...document.querySelectorAll('[role="dialog"] button')];
    const close = btns.find((b) => /关闭|Close/.test(b.textContent || ''));
    if (close) close.click();
  })()`);
  await sleep(700);

  // 7. Mobile detail — chapters pill + sheet
  await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"manufacturing-copilot"}));`);
  await sleep(2800);
  await scrollInstant(2200);
  await shot('qn-8-mobile-pill.png');
  await evalJs(`(() => {
    const btns = [...document.querySelectorAll('button')];
    const pill = btns.find((b) => /章节|Chapters/.test(b.textContent || ''));
    if (pill) pill.click();
  })()`);
  await sleep(900);
  await shot('qn-9-mobile-sheet.png');

  const overflow = await evalJs('document.scrollingElement.scrollWidth - window.innerWidth');
  console.log('mobile horizontal overflow px:', overflow);

  ws.close();
  console.log('quick-nav shots complete');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
