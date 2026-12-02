/* probe the radar card's live layout at mobile storyP ~0.8 */
import { spawn, spawnSync } from 'child_process';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9411';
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
  try { const r = await fetch(BASE, { signal: AbortSignal.timeout(1500) }); return r.ok; } catch { return false; }
}
async function main() {
  if (!(await serverUp())) {
    const vite = spawn(process.execPath,
      [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'],
      { cwd: ROOT, stdio: 'ignore' });
    children.push(vite);
    let up = false;
    for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = await serverUp(); }
    if (!up) throw new Error('no server');
  }
  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9411',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'probe-radar-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=390,844', 'about:blank',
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
    if (r.result?.exceptionDetails) console.log('ERR', JSON.stringify(r.result.exceptionDetails).slice(0, 300));
    return r.result?.result?.value;
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(5000);
  await evaluate(`(() => {
    const d = document.querySelectorAll('#live-demos > div')[2];
    const top = d.getBoundingClientRect().top + window.scrollY;
    const y = top + (d.offsetHeight - window.innerHeight) * 0.68;
    const L = window.__lenis && window.__lenis.current;
    if (L) { L.scrollTo(y, { immediate: true, force: true }); } else { window.scrollTo({ top: y, behavior: 'instant' }); }
    return true; })()`);
  await sleep(2600);

  const out = await evaluate(`(() => {
    const card = document.querySelector('.recruit-radar-card');
    if (!card) return 'no card';
    const r = (el) => { const b = el.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; };
    const header = card.children[0];
    const body = card.children[1];
    const cta = header.children[1];
    const canvas = card.closest('[data-stage-frame]').parentElement; // scaled canvas wrapper
    const scale = card.getBoundingClientRect().width / card.offsetWidth;
    return {
      scale: Math.round(scale * 1000) / 1000,
      card: r(card),
      header: r(header),
      titleDiv: r(header.children[0]),
      cta: r(cta),
      ctaOpacity: getComputedStyle(cta).opacity,
      ctaDisplay: getComputedStyle(cta).display,
      body: r(body),
      svg: r(body.querySelector('svg')),
      values: r(body.children[1]),
      headerStyles: { display: getComputedStyle(header).display, alignItems: getComputedStyle(header).alignItems },
    };
  })()`);
  console.log(JSON.stringify(out, null, 2));

  ws.close();
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
