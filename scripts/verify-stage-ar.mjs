/**
 * StageFrame aspect-ratio verification.
 *
 * Sweeps viewport widths across the desktop tier (768–1920) and the mobile
 * tier (320–767), measures every live-demo stage on the homepage, and
 * asserts each board's rendered aspect ratio stays constant within its
 * tier (previously it drifted from ~1.69:1 to ~1.33:1 as width changed).
 *
 * Usage: node scripts/verify-stage-ar.mjs
 * Reuses a dev server on :7100 if one is running, else boots a temporary
 * Vite and tears everything down on exit. Exits non-zero on failure.
 */
import { spawn, spawnSync } from 'child_process';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9333';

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

const DESKTOP_WIDTHS = [1920, 1600, 1440, 1280, 1024, 900, 800, 768];
const MOBILE_WIDTHS = [767, 700, 500, 414, 390, 360, 320];
const TOLERANCE = 0.01; // AR must agree within 1% inside a tier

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
      '--remote-debugging-port=9333',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'verify-stage-ar-profile')}`,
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
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    return r.result?.result?.value;
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await sleep(6000); // vite transform + fonts + intro animations

  const MEASURE = `(() => [...document.querySelectorAll('#live-demos [data-stage-frame]')].map((el) => {
    const r = el.getBoundingClientRect();
    return { canvas: Number(el.dataset.stageFrame), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
  }))()`;

  const sweep = async (widths, mobile) => {
    const rows = [];
    for (const w of widths) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile });
      await sleep(800); // React tier switch + ResizeObserver settle
      const frames = await evalJs(MEASURE);
      rows.push(frames.map((f) => ({ viewport: w, ...f, ar: f.h > 0 ? f.w / f.h : 0 })));
    }
    return rows;
  };

  const desktop = await sweep(DESKTOP_WIDTHS, false);
  const mobile = await sweep(MOBILE_WIDTHS, true);

  let failed = false;
  const report = (label, rows) => {
    if (!rows.length || !rows[0].length) {
      console.error(`FAIL — ${label}: no stage frames found`);
      failed = true;
      return;
    }
    const boards = rows[0].length;
    for (let b = 0; b < boards; b++) {
      const ars = rows.map((r) => r[b]?.ar ?? 0);
      const min = Math.min(...ars);
      const max = Math.max(...ars);
      const drift = min > 0 ? (max - min) / min : Infinity;
      const heightsOk = rows.every((r) => r[b] && r[b].h > 100);
      const detail = rows.map((r) => `${r[b].viewport}px→${r[b].w}×${r[b].h} (AR ${r[b].ar.toFixed(4)})`).join('  ');
      if (drift <= TOLERANCE && heightsOk) {
        console.log(`PASS — ${label} board #${b + 1}: AR ${ars[0].toFixed(4)} constant, drift ${(drift * 100).toFixed(2)}%`);
      } else {
        console.error(`FAIL — ${label} board #${b + 1}: AR drift ${(drift * 100).toFixed(2)}% or collapsed height\n  ${detail}`);
        failed = true;
      }
    }
  };
  report('desktop tier', desktop);
  report('mobile tier', mobile);

  console.log('\nDesktop tier sample:', JSON.stringify(desktop[2]));
  console.log('Mobile tier sample:', JSON.stringify(mobile[3]));
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
