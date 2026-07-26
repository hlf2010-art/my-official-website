/* Focused check: switching language re-splits the wordmark and replays the
 * entrance without breaking. Reuses the dev server on :7100. */
import { spawn, spawnSync } from 'child_process';
import { existsSync } from 'fs';
import { join } from 'path';

const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9335';
const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];
const BROWSER = EDGE_CANDIDATES.find((p) => existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(c) {
  if (!c || !c.pid) return;
  try {
    spawnSync('taskkill', ['/F', '/T', '/PID', String(c.pid)], { stdio: 'ignore' });
  } catch {}
}
process.on('exit', () => children.forEach(killTree));

const browser = spawn(
  BROWSER,
  [
    '--headless=new',
    '--remote-debugging-port=9335',
    `--user-data-dir=${join(process.env.TEMP || '.', 'verify-lang-profile')}`,
    '--disable-gpu',
    '--no-first-run',
    '--window-size=1440,900',
    'about:blank',
  ],
  { stdio: 'ignore' }
);
children.push(browser);

let ok = false;
for (let i = 0; i < 60 && !ok; i++) {
  try {
    ok = (await fetch(CDP + '/json/version')).ok;
  } catch {}
  if (!ok) await sleep(250);
}
const page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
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
await sleep(2500);
/* Test isolation: the persistent profile remembers the language from earlier
 * runs — reset to the default zh before asserting. */
await evalJs(`localStorage.removeItem('site-lang')`);
await send('Page.navigate', { url: BASE });
await sleep(6500); // loader + entrance

const before = await evalJs(`(() => {
  const h2 = document.querySelector('#hero-section h2');
  return { label: h2.getAttribute('aria-label'), masks: document.querySelectorAll('.char-mask').length };
})()`);
console.log('before switch:', JSON.stringify(before));

/* click the EN toggle */
await evalJs(`(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'EN');
  btn.click();
})()`);
await sleep(400);

const mid = await evalJs(`(() => {
  const h2 = document.querySelector('#hero-section h2');
  return { label: h2.getAttribute('aria-label'), masks: document.querySelectorAll('.char-mask').length };
})()`);
console.log('right after switch:', JSON.stringify(mid));

await sleep(3500);
const after = await evalJs(`(() => {
  const bad = [];
  document.querySelectorAll('.char-inner, .line-inner').forEach((el) => {
    const t = getComputedStyle(el).transform;
    if (t !== 'none' && t !== 'matrix(1, 0, 0, 1, 0, 0)') bad.push(t);
  });
  const h2 = document.querySelector('#hero-section h2');
  const words = document.querySelectorAll('.word-keep').length;
  return { label: h2.getAttribute('aria-label'), words, masks: document.querySelectorAll('.char-mask').length, bad };
})()`);
console.log('after settle:', JSON.stringify(after));

let failed = 0;
const check = (name, cond, detail = '') => {
  console.log((cond ? '  ✓ ' : '  ✗ ') + name + (cond ? '' : ' ' + detail));
  if (!cond) failed++;
};
check('zh label before switch', before.label === 'LINFENG 华临风', before.label);
check('label switched to EN wordmark', mid.label === 'LINFENG HUA', mid.label);
check('wordmark re-split after switch', mid.masks === 10, `masks=${mid.masks}`);
check('two word groups (LINFENG / HUA)', after.words === 2, `words=${after.words}`);
check('entrance replayed and settled', after.bad.length === 0, JSON.stringify(after.bad.slice(0, 2)));
console.log(failed ? `FAILED (${failed})` : 'lang-switch check passed');
process.exit(failed ? 1 : 0);
