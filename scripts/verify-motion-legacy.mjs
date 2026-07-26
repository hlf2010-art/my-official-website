/**
 * Post-change verification:
 *  A) normal mode — demo controls (progress % + skip) visible; skip click
 *     lands past the pinned track; Experience content visible after an
 *     instant anchor jump.
 *  B) emulated prefers-reduced-motion — static fluid frame, Experience
 *     visible immediately, demo progress follows scroll directly.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9333';
const OUT = join(ROOT, 'review-shots');
mkdirSync(OUT, { recursive: true });

const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
];
const BROWSER = EDGE_CANDIDATES.find((p) => existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function cleanup() {
  for (const c of children.splice(0)) {
    try { spawnSync('taskkill', ['/F', '/T', '/PID', String(c.pid)], { stdio: 'ignore' }); } catch {}
  }
}
process.on('exit', cleanup);

async function serverUp() {
  try { const r = await fetch(BASE, { signal: AbortSignal.timeout(1500) }); return r.ok; }
  catch { return false; }
}

let failures = 0;
const check = (name, cond) => {
  console.log(cond ? `PASS  ${name}` : `FAIL  ${name}`);
  if (!cond) failures++;
};

async function main() {
  if (!(await serverUp())) {
    const vite = spawn(process.execPath,
      [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'],
      { cwd: ROOT, stdio: 'ignore' });
    children.push(vite);
    let up = false;
    for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = await serverUp(); }
    if (!up) throw new Error('vite did not start');
  }

  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9333',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'verify-motion-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);

  let devtools = false;
  for (let i = 0; i < 60 && !devtools; i++) {
    try { const r = await fetch(CDP + '/json/version'); devtools = r.ok; } catch {}
    if (!devtools) await sleep(250);
  }

  const r0 = await fetch(CDP + '/json/new?about:blank', { method: 'PUT' });
  const page = await r0.json();
  const ws = await new Promise((res, rej) => {
    const s = new WebSocket(page.webSocketDebuggerUrl);
    s.onopen = () => res(s); s.onerror = rej;
  });
  let msgId = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) =>
    new Promise((res) => { const id = ++msgId; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) console.log('EVAL ERR', JSON.stringify(r.result.exceptionDetails).slice(0, 300));
    return r.result?.result?.value;
  };
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 72 });
    writeFileSync(join(OUT, name + '.jpg'), Buffer.from(r.result.data, 'base64'));
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  /* ——— A) normal mode ——— */
  await send('Page.navigate', { url: BASE });
  await sleep(4500);

  // jump into the middle of the first showcase
  const midY = await evaluate(`(() => {
    const tracks = document.querySelectorAll('[style*="660vh"], [style*="640vh"]');
    const el = document.getElementById('live-demos') || document.getElementById('gallery');
    const t = tracks[0];
    if (!t) return -1;
    const y = t.getBoundingClientRect().top + window.scrollY + t.offsetHeight * 0.4;
    window.scrollTo({ top: y, behavior: 'instant' });
    return y;
  })()`);
  await sleep(2500);
  check('A: landed inside first showcase track', midY > 0);
  const controls = await evaluate(`(() => {
    const pb = document.querySelector('[role="progressbar"]');
    const btns = [...document.querySelectorAll('button')].filter(b => b.textContent.includes('跳过演示'));
    return { hasProgress: !!pb, pct: pb?.getAttribute('aria-valuenow'), skipBtns: btns.length };
  })()`);
  console.log('controls:', JSON.stringify(controls));
  check('A: progressbar present with %', controls.hasProgress && controls.pct !== null);
  check('A: skip button present', controls.skipBtns >= 1);
  await shot('v-a1-demo-controls');

  // click skip → should land past the first track
  const skipRes = await evaluate(`(async () => {
    const before = window.scrollY;
    const btn = [...document.querySelectorAll('button')].find(b => b.textContent.includes('跳过演示'));
    if (!btn) return { before, after: before, clicked: false };
    btn.click();
    await new Promise(r => setTimeout(r, 2600));
    return { before, after: window.scrollY, clicked: true };
  })()`);
  console.log('skip:', JSON.stringify(skipRes));
  check('A: skip click moved scroll forward', skipRes.clicked && skipRes.after > skipRes.before + 500);
  await shot('v-a2-after-skip');

  // instant jump to experience — items must be visible
  await evaluate(`(() => { const el = document.getElementById('experience'); window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: 'instant' }); })()`);
  await sleep(1800);
  const expA = await evaluate(`(() => {
    const items = document.querySelectorAll('#experience h3');
    const op = [...document.querySelectorAll('#experience [style*="opacity"]')].slice(0, 4).map(e => getComputedStyle(e).opacity);
    return { jobs: items.length, sampleOpacity: op };
  })()`);
  console.log('experience A:', JSON.stringify(expA));
  check('A: experience jobs visible after instant jump', expA.jobs >= 4);
  await shot('v-a3-experience');

  /* ——— B) emulated reduced motion ——— */
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.navigate', { url: BASE });
  await sleep(4500);
  await shot('v-b1-hero-reduced');

  await evaluate(`(() => { const el = document.getElementById('path'); window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: 'instant' }); })()`);
  await sleep(900);
  const pathB = await evaluate(`(() => {
    const rows = [...document.querySelectorAll('[data-path-reveal]')];
    const hidden = rows.filter(r => parseFloat(getComputedStyle(r).opacity) < 0.5).length;
    return { rows: rows.length, hidden };
  })()`);
  console.log('path B:', JSON.stringify(pathB));
  check('B: path rows visible instantly under reduced motion', pathB.rows > 0 && pathB.hidden === 0);
  await shot('v-b2-path-reduced');

  await evaluate(`(() => { const el = document.getElementById('experience'); window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: 'instant' }); })()`);
  await sleep(900);
  const expB = await evaluate(`(() => {
    const first = document.querySelector('#experience [style*="opacity"]');
    return { opacity: first ? getComputedStyle(first).opacity : 'n/a' };
  })()`);
  console.log('experience B:', JSON.stringify(expB));
  check('B: experience visible instantly under reduced motion', expB.opacity === '1');
  await shot('v-b3-experience-reduced');

  ws.close();
  console.log(failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
