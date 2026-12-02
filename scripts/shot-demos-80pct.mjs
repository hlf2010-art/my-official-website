/**
 * Visual check for the 80%-width live demos: boots a temporary Vite dev
 * server on :7100, drives headless Edge via CDP, and screenshots each of the
 * three live-demo tracks at start / mid / end of its pinned scroll, on both
 * desktop (1440x900) and mobile (390x844) viewports. Tears everything down
 * on exit.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9333';
const OUT = join(ROOT, 'review-shots', 'demos-80pct');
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
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-demos-80pct-profile')}`,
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
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 75 });
    writeFileSync(join(OUT, name + '.jpg'), Buffer.from(r.result.data, 'base64'));
    console.log('shot:', name);
  };

  /* jump to an absolute scroll offset with Lenis + ScrollTrigger awareness */
  const jumpTo = async (y) => {
    await evaluate(`(() => {
      window.scrollTo({ top: ${y}, behavior: 'instant' });
      window.dispatchEvent(new Event('scroll'));
      return window.scrollY;
    })()`);
  };

  /* collect track tops: the three demo tracks are direct children of #live-demos */
  const trackExpr = `(() => {
    const host = document.getElementById('live-demos');
    if (!host) return null;
    return Array.from(host.children).slice(0, 3).map((el) => ({
      top: el.getBoundingClientRect().top + window.scrollY,
      height: el.offsetHeight,
    }));
  })()`;

  await send('Page.enable');

  const NAMES = ['copilot', 'briefing', 'recruiting'];
  const STOPS = [['start', 0.12], ['mid', 0.5], ['end', 0.9]];

  for (const vp of [
    { tag: 'd', width: 1440, height: 900, dsf: 1, mobile: false },
    { tag: 'm', width: 390, height: 844, dsf: 2, mobile: true },
  ]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width: vp.width, height: vp.height, deviceScaleFactor: vp.dsf, mobile: vp.mobile,
    });
    await send('Page.navigate', { url: BASE });
    await sleep(5000);

    const tracks = await evaluate(trackExpr);
    if (!tracks || tracks.length < 3) { console.error('tracks not found', tracks); continue; }

    for (let i = 0; i < 3; i++) {
      const { top, height } = tracks[i];
      for (const [stopName, f] of STOPS) {
        const y = top + (height - vp.height) * f;
        await jumpTo(Math.round(y));
        await sleep(1800);
        await shot(`${vp.tag}-${NAMES[i]}-${stopName}`);
      }
    }
  }

  ws.close();
  console.log('done');
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
