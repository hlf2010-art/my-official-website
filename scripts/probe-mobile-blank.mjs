/** Probe: why does the detail page render blank at mobile viewport? */
import { spawn, spawnSync } from 'child_process';
import { mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9355';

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
    '--headless=new', '--remote-debugging-port=9355',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'probe-blank-profile')}`,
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
    if (m.method === 'Runtime.consoleAPICalled') {
      const args = (m.params.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
      console.log('[console]', m.params.type, args.slice(0, 500));
    }
    if (m.method === 'Runtime.exceptionThrown') {
      console.log('[EXCEPTION]', JSON.stringify(m.params.exceptionDetails).slice(0, 1200));
    }
  };
  const send = (method, params = {}) =>
    new Promise((res) => { const id = ++msgId; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) console.log('[EVAL ERR]', JSON.stringify(r.result.exceptionDetails).slice(0, 800));
    return r.result?.result?.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Page.navigate', { url: BASE });
  await sleep(5000);

  await evaluate(`window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: 'recruiting-platform' }))`);
  await sleep(3000);

  const info = await evaluate(`(() => {
    const root = document.getElementById('root');
    const demo = document.getElementById('project-demo');
    const top = document.getElementById('pd-top');
    return {
      scrollY: window.scrollY,
      bodyChildren: document.body.children.length,
      rootHtml: root ? root.innerHTML.length : -1,
      hasDemo: !!demo,
      hasTop: !!top,
      bodyText: document.body.innerText.slice(0, 400),
    };
  })()`);
  console.log('PAGE INFO:', JSON.stringify(info, null, 2));

  const r2 = await send('Page.captureScreenshot', { format: 'jpeg', quality: 74 });
  const { writeFileSync } = await import('fs');
  writeFileSync(join(ROOT, 'validation-shots', 'mobile', 'probe-recruiting.jpg'), Buffer.from(r2.result.data, 'base64'));
  console.log('probe shot saved');

  ws.close();
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
