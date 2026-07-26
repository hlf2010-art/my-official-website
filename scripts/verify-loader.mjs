/* Focused check: the loading curtain — counter climbs, bar grows, curtain
 * lifts at 100 and unmounts, hero entrance plays after the reveal, and the
 * loader never appears under prefers-reduced-motion.
 * Reuses the dev server on :7100. */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9338';
const OUT = join(ROOT, 'validation-shots');
mkdirSync(OUT, { recursive: true });

const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];
const BROWSER = EDGE_CANDIDATES.find((p) => existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
let failed = 0;
const check = (name, cond, detail = '') => {
  console.log((cond ? '  ✓ ' : '  ✗ ') + name + (cond ? '' : ' ' + detail));
  if (!cond) failed++;
};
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
    '--remote-debugging-port=9338',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'verify-loader-profile')}`,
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
  if (r.result?.exceptionDetails) {
    console.log('  JS exception:', JSON.stringify(r.result.exceptionDetails).slice(0, 300));
  }
  return r.result?.result?.value;
};
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
  console.log('saved validation-shots/' + name);
};

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE });

/* loader appears quickly after navigation */
let loaderUp = false;
for (let i = 0; i < 80 && !loaderUp; i++) {
  loaderUp = await evalJs(`document.querySelector('.loader-root') !== null`);
  if (!loaderUp) await sleep(100);
}
check('loader curtain appears on load', loaderUp);

const readCounter = () =>
  evalJs(`(() => {
    const n = document.querySelector('.loader-count span');
    const bar = document.querySelector('.loader-bar');
    return {
      n: n ? Number(n.textContent) : null,
      bar: bar ? bar.style.transform : '',
      wordmark: document.querySelector('.loader-wordmark')?.textContent ?? '',
    };
  })()`);

const c1 = await readCounter();
console.log('  first sample:', JSON.stringify(c1));
check('counter shows a number', Number.isFinite(c1?.n), String(c1?.n));
check('wordmark caption present', (c1?.wordmark?.length ?? 0) > 0, c1?.wordmark);
await shot('motion-8-loader-mid.png');

await sleep(500);
const c2 = await readCounter();
console.log('  second sample:', JSON.stringify(c2));
check('counter climbs', (c2?.n ?? 0) > (c1?.n ?? 0), `${c1?.n} → ${c2?.n}`);
check('progress bar grows', c2?.bar.startsWith('scaleX') && c2.bar !== 'scaleX(0)', c2?.bar);

/* curtain lifts, then unmounts */
let lifting = false;
for (let i = 0; i < 100 && !lifting; i++) {
  lifting = await evalJs(`document.querySelector('.loader-root')?.classList.contains('loader-lift') === true`);
  if (!lifting) await sleep(100);
}
check('counter reaches 100 and curtain lifts', lifting);
await sleep(350);
await shot('motion-9-loader-lift.png');

let gone = false;
for (let i = 0; i < 40 && !gone; i++) {
  gone = await evalJs(`document.querySelector('.loader-root') === null`);
  if (!gone) await sleep(100);
}
check('loader unmounts after the lift', gone);

/* hero entrance must play after the reveal: chars should still be settling
 * right after the curtain leaves, and fully settled a few seconds later */
await sleep(3200);
const settled = await evalJs(`(() => {
  const bad = [];
  document.querySelectorAll('.char-inner, .line-inner').forEach((el) => {
    const t = getComputedStyle(el).transform;
    if (t !== 'none' && t !== 'matrix(1, 0, 0, 1, 0, 0)') bad.push(t);
  });
  return bad;
})()`);
check('hero entrance completed after reveal', settled.length === 0, JSON.stringify(settled.slice(0, 2)));

/* reduced motion: the curtain never appears */
await send('Emulation.setEmulatedMedia', {
  features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
});
await send('Page.navigate', { url: BASE });
let everSeen = false;
for (let i = 0; i < 20; i++) {
  const seen = await evalJs(`document.querySelector('.loader-root') !== null`);
  if (seen) everSeen = true;
  await sleep(150);
}
check('reduced motion: loader never renders', everSeen === false);
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: '' }] });

console.log(failed ? `FAILED (${failed})` : 'loader check passed');
process.exit(failed ? 1 : 0);
