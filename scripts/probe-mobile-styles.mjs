/** Probe 2: computed styles inside the mobile StageFrame canvas */
import { spawn, spawnSync } from 'child_process';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9366';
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

async function main() {
  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9366',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'probe2-profile')}`,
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
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) console.log('[EVAL ERR]', JSON.stringify(r.result.exceptionDetails).slice(0, 500));
    return r.result?.result?.value;
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Page.navigate', { url: BASE });
  // wait for the app to fully mount (loader + lazy chunks vary)
  for (let i = 0; i < 40; i++) {
    const ready = await evaluate(`!!document.querySelector('#live-demos .recruit-nav')`);
    if (ready) break;
    await sleep(500);
  }
  await sleep(1000);

  // homepage recruiting showcase board (track3) — mid scroll so board exists
  const home = await evaluate(`(() => {
    const stage = document.querySelector('[data-stage-frame]');
    const nav = document.querySelector('.recruit-nav');
    return {
      innerWidth: window.innerWidth,
      mq767: window.matchMedia('(max-width: 767px)').matches,
      stageW: stage ? stage.getAttribute('data-stage-frame') : null,
      navDisplay: nav ? getComputedStyle(nav).display : 'none-found',
      navCount: document.querySelectorAll('.recruit-nav').length,
    };
  })()`);
  console.log('HOME:', JSON.stringify(home));

  // detail page poster
  await evaluate(`window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: 'recruiting-platform' }))`);
  for (let i = 0; i < 40; i++) {
    const ready = await evaluate(`!!document.querySelector('#project-demo .recruit-nav')`);
    if (ready) break;
    await sleep(500);
  }
  await sleep(800);
  const detail = await evaluate(`(() => {
    const navs = Array.from(document.querySelectorAll('.recruit-nav'));
    const stage = document.querySelector('#project-demo [data-stage-frame]');
    return {
      innerWidth: window.innerWidth,
      mq767: window.matchMedia('(max-width: 767px)').matches,
      navCount: navs.length,
      navDisplays: navs.map((n) => getComputedStyle(n).display),
      stageW: stage ? stage.getAttribute('data-stage-frame') : null,
      demoHtml: document.getElementById('project-demo') ? 'yes' : 'no',
    };
  })()`);
  console.log('DETAIL:', JSON.stringify(detail));

  ws.close();
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
