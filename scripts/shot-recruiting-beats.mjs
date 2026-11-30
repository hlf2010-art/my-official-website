/**
 * Targeted beat verification for the recruiting-platform homepage demo:
 * desktop cursor-click moments + mobile reject/replace and seeker-hero beats.
 * Reuses a dev server on :7100.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9399';
const OUT = join(ROOT, 'validation-shots', 'recruit-beats');
mkdirSync(OUT, { recursive: true });

const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];
const BROWSER = EDGE_CANDIDATES.find((p) => existsSync(p));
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
  if (!(await serverUp())) {
    const vite = spawn(process.execPath,
      [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'],
      { cwd: ROOT, stdio: 'ignore' });
    children.push(vite);
    let up = false;
    for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = await serverUp(); }
    if (!up) throw new Error('Vite dev server did not start');
  }

  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9399',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'recruit-beats-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);

  let devtools = false;
  for (let i = 0; i < 60 && !devtools; i++) {
    try { const r = await fetch(CDP + '/json/version'); devtools = r.ok; } catch {}
    if (!devtools) await sleep(250);
  }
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
    return r.result?.result?.value;
  };
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 78 });
    writeFileSync(join(OUT, name + '.jpg'), Buffer.from(r.result.data, 'base64'));
    console.log('shot:', name);
  };
  /* Lenis-aware scroll: track `idx` to story progress `frac` */
  const toProgress = async (idx, frac) => {
    await evaluate(`(() => {
      const d = document.querySelectorAll('#live-demos > div')[${idx}];
      const top = d.getBoundingClientRect().top + window.scrollY;
      const y = top + (d.offsetHeight - window.innerHeight) * ${frac};
      const L = window.__lenis && window.__lenis.current;
      if (L) { L.scrollTo(y, { immediate: true, force: true }); }
      else { window.scrollTo({ top: y, behavior: 'instant' }); }
      return true; })()`);
    await sleep(2600);
  };

  await send('Page.enable');

  // desktop: click moments — storyP 0.44 (view) & 0.58 (reject) → track 0.374 / 0.493
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await sleep(5000);
  await toProgress(2, 0.374);
  await shot('d-click1-view-profile');
  await toProgress(2, 0.493);
  await shot('d-click2-not-a-fit');
  await toProgress(2, 0.66);
  await shot('d-seeker-hero');
  await toProgress(2, 0.697);
  await shot('d-seeker-mid');

  // mobile: reject/replace beat & radar hero — storyP 0.63 / 0.80 → track 0.536 / 0.68
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Page.navigate', { url: BASE });
  await sleep(5000);
  await toProgress(2, 0.536);
  await shot('m-replace-beat');
  await toProgress(2, 0.68);
  await shot('m-radar-hero');
  await toProgress(2, 0.697);
  await shot('m-radar-mid');
  await toProgress(2, 0.755);
  await shot('m-banner-tracker');

  ws.close();
  console.log('done');
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
