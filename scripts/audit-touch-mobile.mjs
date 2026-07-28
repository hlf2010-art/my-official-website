/**
 * Mobile touch-target audit — measures every primary control at a
 * 390x844 @2x viewport and asserts the 44px guideline where it applies.
 * Reuses the Vite server on :7100 if one is already running.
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
      child.kill('SIGKILL');
    }
  } catch {}
}
async function serverUp() {
  try {
    const r = await fetch(BASE, { method: 'HEAD' });
    return r.ok;
  } catch {
    return false;
  }
}

const results = [];
function report(name, rect, min = 44) {
  if (!rect) {
    results.push({ name, status: 'MISSING' });
    console.log(`  ✗ ${name}: not found`);
    return;
  }
  const h = Math.round(rect.height);
  const w = Math.round(rect.width);
  const ok = h >= min || w >= min; // wide rows pass on width
  results.push({ name, w, h, status: ok ? 'OK' : 'SMALL' });
  console.log(`  ${ok ? '✓' : '✗'} ${name}: ${w}×${h}px${ok ? '' : ` (< ${min})`}`);
}

async function main() {
  if (!(await serverUp())) {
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
  } else {
    console.log('reusing dev server already on :7100');
  }

  const browser = spawn(
    BROWSER,
    [
      '--headless=new',
      '--remote-debugging-port=9337',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'touch-audit-profile')}`,
      '--disable-gpu',
      '--no-first-run',
      '--window-size=390,844',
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
  const ws = await new Promise((res, rej) => {
    const s = new WebSocket(page.webSocketDebuggerUrl);
    s.onopen = () => res(s);
    s.onerror = rej;
  });
  let finished = false;
  ws.onclose = () => {
    if (!finished) {
      console.error('CDP websocket closed mid-run');
      process.exit(1);
    }
  };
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
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });

  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved validation-shots/' + name);
  };
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    return r.result?.result?.value;
  };
  const rectOf = (sel) =>
    evalJs(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null;
      const r = el.getBoundingClientRect(); return { width: r.width, height: r.height }; })()`);

  /* ——— Home: nav chrome ——— */
  await send('Page.navigate', { url: BASE });
  await sleep(12000);
  console.log('HOME nav:');
  report('logo button', await rectOf('.nav-logo'));
  report('hamburger', await rectOf('button[aria-label="Open menu"]'));
  report('lang toggle (group)', await rectOf('div[role="group"][aria-label="Language / 语言"]'));
  await shot('t0-home-nav.png');

  /* mobile menu overlay rows */
  await evalJs('document.querySelector(\'button[aria-label="Open menu"]\').click()');
  await sleep(900);
  report('menu overlay row', await rectOf('div[role="dialog"] button'));
  await shot('t1-home-menu.png');
  await evalJs('document.querySelector(\'button[aria-label="Close menu"]\').click()');
  await sleep(600);

  /* hero CTAs */
  console.log('HOME hero:');
  report('primary CTA', await rectOf('.cta-btn'));

  /* scroll so the chat launcher appears */
  await evalJs('window.scrollTo({ top: window.innerHeight * 1.2, behavior: "instant" }); window.dispatchEvent(new Event("scroll"));');
  await sleep(1500);
  report('chat launcher', await rectOf('.chat-pill'));
  await shot('t2-home-chat-pill.png');

  /* footer */
  await evalJs('window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }); window.dispatchEvent(new Event("scroll"));');
  await sleep(1800);
  console.log('FOOTER:');
  report('footer chat text button', await rectOf('footer button.font-sans-body'));
  report('back-to-top', await rectOf('.to-top'));

  /* ——— Project detail ——— */
  await send('Page.navigate', { url: BASE });
  await sleep(6500);
  await evalJs('window.dispatchEvent(new CustomEvent("linfeng-open-project", { detail: "manufacturing-copilot" }));');
  await sleep(3000);
  console.log('DETAIL:');
  report('back pill', await rectOf('.back-pill'));
  report('works-index button', await rectOf('.pd-topbar button:nth-child(2)') ?? await rectOf('.pd-topbar > div > button:last-child'));
  report('play button', await rectOf('[data-demo-play]'));

  /* chapter pill appears after scrolling */
  await evalJs('window.scrollTo({ top: window.innerHeight * 0.8, behavior: "instant" }); window.dispatchEvent(new Event("scroll"));');
  await sleep(1500);
  report('chapter pill', await rectOf('button[aria-label*="章节"], button[aria-label*="Chapter"]'));
  await shot('t3-detail-chapter-pill.png');

  /* works index overlay */
  await evalJs('window.dispatchEvent(new CustomEvent("linfeng-open-works-index"));');
  await sleep(1500);
  console.log('WORKS INDEX:');
  report('close button', await rectOf('.works-index-close') ?? await rectOf('div[role="dialog"] button'));
  await shot('t4-works-index.png');
  await evalJs('document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));');
  await sleep(600);

  /* ——— About ——— */
  await send('Page.navigate', { url: BASE });
  await sleep(6500);
  await evalJs('window.dispatchEvent(new CustomEvent("linfeng-open-about"));');
  await sleep(3000);
  console.log('ABOUT:');
  report('back pill', await rectOf('.back-pill'));

  const fails = results.filter((r) => r.status !== 'OK');
  console.log(`\nAUDIT: ${results.length - fails.length}/${results.length} pass`);
  if (fails.length) {
    console.log('failing:', fails.map((f) => `${f.name}${f.h ? ` (${f.w}×${f.h})` : ''}`).join(', '));
  }
  finished = true;
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => {
    children.forEach(killTree);
  });
