/**
 * One-off probe: on a 390px mobile viewport, prints the box metrics of the
 * interactive copilot demo's layout chain to find what overflows.
 */
import { spawn, spawnSync } from 'child_process';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(child) {
  if (!child || !child.pid) return;
  try {
    spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' });
  } catch {}
}
process.on('exit', () => children.splice(0).forEach(killTree));

async function main() {
  const browser = spawn(
    BROWSER,
    [
      '--headless=new',
      '--remote-debugging-port=9333',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'probe-copilot-profile')}`,
      '--disable-gpu',
      '--no-first-run',
      '--window-size=390,844',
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
    if (r.result?.exceptionDetails) return 'EX: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300);
    return r.result?.result?.value;
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390, height: 844, deviceScaleFactor: 2, mobile: true,
  });
  await send('Page.navigate', { url: BASE });
  await sleep(6000);
  await evalJs(
    'window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"manufacturing-copilot"}));'
  );
  const t0 = Date.now();
  while (Date.now() - t0 < 12000) {
    const ok = await evalJs(`(() => {
      const b = document.querySelector('[data-demo-play]');
      if (b) { b.click(); return true; }
      return false;
    })()`);
    if (ok) break;
    await sleep(400);
  }
  await sleep(2500);

  const report = await evalJs(`(() => {
    const out = { innerWidth: window.innerWidth, docScrollW: document.scrollingElement.scrollWidth };
    const q = (sel) => document.querySelector(sel);
    const box = (el) => el ? {
      clientW: Math.round(el.clientWidth),
      scrollW: Math.round(el.scrollWidth),
      rectW: Math.round(el.getBoundingClientRect().width),
      rectL: Math.round(el.getBoundingClientRect().left),
      flexDir: getComputedStyle(el).flexDirection,
      minW: getComputedStyle(el).minWidth,
    } : null;
    out.split = box(q('.copilot-split'));
    out.wb = box(q('.copilot-wb'));
    out.list = box(q('.copilot-alert-list'));
    const row = q('.copilot-alert-list > div');
    out.row = box(row);
    const txt = row?.querySelector(':scope > div');
    out.rowText = box(txt);
    const issueSpan = txt?.querySelector('span');
    out.issueSpan = issueSpan ? { w: Math.round(issueSpan.getBoundingClientRect().width), scrollW: issueSpan.scrollWidth } : null;
    out.strip = box(q('.copilot-status-strip'));
    out.queue = box(q('.copilot-queue-head'));
    /* walk up from list to find the widest ancestor */
    let el = q('.copilot-alert-list');
    out.ancestors = [];
    for (let i = 0; i < 12 && el; i++, el = el.parentElement) {
      out.ancestors.push({
        cls: (el.className || '').toString().slice(0, 40),
        w: Math.round(el.getBoundingClientRect().width),
        scrollW: Math.round(el.scrollWidth),
        minW: getComputedStyle(el).minWidth,
        display: getComputedStyle(el).display,
      });
    }
    return out;
  })()`);
  console.log(JSON.stringify(report, null, 2));
  ws.close();
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
