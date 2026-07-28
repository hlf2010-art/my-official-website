/**
 * Capture the DeckBuddy homepage showcase (scroll-driven BriefingBoard) at
 * the new step-by-step generation beats: drafting narration + page counter,
 * decision with layout reasons, export render progress, finale.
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
if (!BROWSER) { console.error('No Edge/Chrome found.'); process.exit(1); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(child) {
  if (!child || !child.pid) return;
  try {
    if (process.platform === 'win32') spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' });
    else process.kill(-child.pid, 'SIGKILL');
  } catch {}
}
process.on('exit', () => { for (const c of children.splice(0)) killTree(c); });

async function serverUp() {
  try { const r = await fetch(BASE, { signal: AbortSignal.timeout(1500) }); return r.ok; }
  catch { return false; }
}

/* story progress inside the board = trackP / 0.85 */
const BEATS = [
  ['scgen-1-drafting.png', 0.55 * 0.85],
  ['scgen-2-decision.png', 0.8 * 0.85],
  ['scgen-3-rendering.png', 0.928 * 0.85],
  ['scgen-4-finale.png', 0.865],
];

async function main() {
  if (await serverUp()) console.log('reusing dev server on :7100');
  else {
    const vite = spawn(process.execPath,
      [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'],
      { cwd: ROOT, stdio: 'ignore' });
    children.push(vite);
    let up = false;
    for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = await serverUp(); }
    if (!up) throw new Error('Vite dev server did not start');
  }

  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9337',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'capture-scgen-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);

  let devtools = false;
  for (let i = 0; i < 60 && !devtools; i++) {
    try { devtools = (await fetch(CDP + '/json/version')).ok; } catch {}
    if (!devtools) await sleep(250);
  }
  if (!devtools) throw new Error('CDP endpoint did not come up');

  let page;
  try { page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json(); }
  catch { page = (await (await fetch(CDP + '/json/list')).json()).find((t) => t.type === 'page'); }

  const ws = await new Promise((res, rej) => {
    const s = new WebSocket(page.webSocketDebuggerUrl);
    s.onopen = () => res(s); s.onerror = rej;
  });
  let msgId = 0; const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise((res) => {
    const id = ++msgId; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async (expression) =>
    (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.result?.value;
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved', name);
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await sleep(6500);

  /* locate the 659vh briefing track */
  const track = await evalJs(`(() => {
    const tracks = [...document.querySelectorAll('div')].filter((d) => /659vh/.test(d.style.height));
    if (!tracks.length) return null;
    const t = tracks[tracks.length - 1].getBoundingClientRect();
    return { top: t.top + window.scrollY, height: t.height, viewH: window.innerHeight };
  })()`);
  if (!track) { console.error('no 659vh track'); process.exit(1); }
  console.log('track:', JSON.stringify(track));

  for (const [name, tp] of BEATS) {
    const y = Math.round(track.top + tp * (track.height - track.viewH));
    for (let i = 0; i < 8; i++) {
      await evalJs(`window.scrollTo({ top: ${y}, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
      await sleep(300);
    }
    await sleep(1600); // let the smoothed progress settle
    await shot(name);
  }

  ws.close();
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
