/**
 * One-off UX review capture: boots a temporary Vite dev server on :7100,
 * drives headless Edge via CDP, and screenshots the homepage at key scroll
 * anchors plus mobile viewport. Everything is torn down on exit.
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
if (!BROWSER) { console.error('No Edge/Chrome found.'); process.exit(1); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(child) {
  if (!child || !child.pid) return;
  try { spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' }); } catch {}
}
function cleanup() { for (const c of children.splice(0)) killTree(c); }
process.on('exit', cleanup);
process.on('SIGINT', () => process.exit(130));
process.on('SIGTERM', () => process.exit(143));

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
    '--headless=new', '--remote-debugging-port=9333',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'review-shots-profile')}`,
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
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    return r.result?.result?.value;
  };
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 72 });
    writeFileSync(join(OUT, name + '.jpg'), Buffer.from(r.result.data, 'base64'));
    console.log('shot:', name);
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await sleep(4500); // fonts + first GSAP intro

  const anchors = [
    ['01-hero', null],
    ['02-philosophy', 'philosophy'],
    ['03-path', 'path'],
    ['04-gallery-top', 'gallery'],
    ['05-gallery-mid', null],
    ['06-demos', 'live-demos'],
    ['07-demos-mid', null],
    ['08-mediums', 'mediums'],
    ['09-experience', 'experience'],
    ['10-footer', 'footer'],
  ];
  for (const [name, id] of anchors) {
    if (id) {
      await evaluate(`(() => { const el = document.getElementById('${id}'); if (el) window.scrollTo({top: el.getBoundingClientRect().top + window.scrollY, behavior: 'instant'}); return true; })()`);
    } else {
      await evaluate(`window.scrollBy({top: window.innerHeight * 1.2, behavior: 'instant'})`);
    }
    await sleep(2200);
    await shot(name);
  }

  // mobile pass
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(4500);
  await shot('m1-hero');
  await evaluate(`(() => { const el = document.getElementById('gallery'); if (el) window.scrollTo({top: el.getBoundingClientRect().top + window.scrollY, behavior: 'instant'}); return true; })()`);
  await sleep(2000);
  await shot('m2-gallery');
  await evaluate(`(() => { const el = document.getElementById('footer'); if (el) window.scrollTo({top: el.getBoundingClientRect().top + window.scrollY, behavior: 'instant'}); return true; })()`);
  await sleep(2000);
  await shot('m3-footer');

  ws.close();
  console.log('done');
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
