/**
 * Homepage demo comparison capture: screenshots the Copilot and recruiting-platform
 * scroll demos at matching story-progress points, on desktop (1440×900)
 * and mobile (390×844). Reuses a dev server on :7100 if running.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9388';
const OUT = join(ROOT, 'validation-shots', 'recruit-compare');
mkdirSync(OUT, { recursive: true });

const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];
const BROWSER = EDGE_CANDIDATES.find((p) => existsSync(p));
if (!BROWSER) { console.error('No Edge/Chrome found.'); process.exit(1); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(child) {
  if (!child || !child.pid) return;
  try { spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' }); } catch {}
}
process.on('exit', () => { for (const c of children.splice(0)) killTree(c); });

async function serverUp() {
  try { const r = await fetch(BASE, { signal: AbortSignal.timeout(1500) }); return r.ok; }
  catch { return false; }
}

async function main() {
  if (await serverUp()) {
    console.log('reusing dev server on :7100');
  } else {
    const vite = spawn(process.execPath,
      [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'],
      { cwd: ROOT, stdio: 'ignore' });
    children.push(vite);
    let up = false;
    for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = await serverUp(); }
    if (!up) throw new Error('Vite dev server did not start');
    console.log('vite up on :7100');
  }

  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9388',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'recruit-compare-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);

  let devtools = false;
  for (let i = 0; i < 60 && !devtools; i++) {
    try { const r = await fetch(CDP + '/json/version'); devtools = r.ok; } catch {}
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
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
    if (r.result?.exceptionDetails) console.log('[EVAL ERR]', JSON.stringify(r.result.exceptionDetails).slice(0, 300));
    return r.result?.result?.value;
  };
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 76 });
    writeFileSync(join(OUT, name + '.jpg'), Buffer.from(r.result.data, 'base64'));
    console.log('shot:', name);
  };

  /* scroll so the pinned showcase track `idx` sits at story progress `p` */
  const scrollToProgress = async (idx, p) => {
    await evaluate(`(() => {
      const tracks = [...document.querySelectorAll('#live-demos > div')];
      const el = tracks[${idx}];
      if (!el) return 'missing';
      const top = el.getBoundingClientRect().top + window.scrollY;
      const scrollable = el.offsetHeight - window.innerHeight;
      window.scrollTo({ top: top + scrollable * ${p}, behavior: 'instant' });
      return 'ok';
    })()`);
    await sleep(2600); // lerp smoothing settles
  };

  await send('Page.enable');

  // ---------- desktop ----------
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await sleep(5200);

  await scrollToProgress(0, 0.55);
  await shot('d1-copilot-mid');
  await scrollToProgress(2, 0.45);
  await shot('d2-recruit-employer');
  await scrollToProgress(2, 0.82);
  await shot('d3-recruit-seeker');

  // ---------- mobile ----------
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Page.navigate', { url: BASE });
  await sleep(5200);

  await scrollToProgress(0, 0.4);
  await shot('m1-copilot-a');
  await scrollToProgress(0, 0.75);
  await shot('m2-copilot-b');
  await scrollToProgress(2, 0.3);
  await shot('m3-recruit-employer-a');
  await scrollToProgress(2, 0.5);
  await shot('m4-recruit-employer-b');
  await scrollToProgress(2, 0.82);
  await shot('m5-recruit-seeker');
  await scrollToProgress(2, 0.97);
  await shot('m6-recruit-chat');

  ws.close();
  console.log('done');
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
