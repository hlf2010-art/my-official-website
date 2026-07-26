/* Focused check: the hero wind field bends chars during a cursor sweep and
 * lets them spring back to rest afterwards. Reuses the dev server on :7100. */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9336';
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
    '--remote-debugging-port=9336',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'verify-wind-profile')}`,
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
const moveMouse = (x, y) => send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE });
await sleep(6500); // loader + entrance completes, wind arms at timeline onComplete

/* wordmark geometry: sweep across the middle of the wordmark */
const geo = await evalJs(`(() => {
  const h2 = document.querySelector('#hero-section h2');
  const r = h2.getBoundingClientRect();
  return { x0: Math.round(r.left - 60), x1: Math.round(r.right + 60), y: Math.round(r.top + r.height / 2), w: r.width };
})()`);
console.log('wordmark rect:', JSON.stringify(geo));
check('wordmark laid out', geo && geo.w > 200, `w=${geo?.w}`);

/* masks at rest before the sweep */
const rest = await evalJs(
  `[...document.querySelectorAll('.char-mask')].map((m) => m.style.transform).filter(Boolean).length`
);
check('all chars at rest before sweep', rest === 0, `${rest} still transformed`);

/* fast horizontal sweep across the wordmark — gust of wind. Measure and
 * screenshot mid-sweep, while the springs are near peak displacement. */
let peak = { rot: 0, moved: 0, sample: '' };
for (let i = 0; i <= 14; i++) {
  await moveMouse(Math.round(geo.x0 + ((geo.x1 - geo.x0) * i) / 14), geo.y + (i % 2 ? 6 : -6));
  await sleep(16);
  const cur = await evalJs(`(() => {
    let maxRot = 0, moved = 0, sample = '';
    document.querySelectorAll('.char-mask').forEach((m) => {
      const t = m.style.transform;
      if (!t) return;
      moved++;
      const r = t.match(/rotate\\((-?[\\d.]+)deg\\)/);
      if (r && Math.abs(Number(r[1])) > maxRot) { maxRot = Math.abs(Number(r[1])); sample = t; }
    });
    return { maxRot, moved, sample };
  })()`);
  if (cur && cur.maxRot > peak.rot) peak = { rot: cur.maxRot, moved: cur.moved, sample: cur.sample };
  if (i === 9) await shot('motion-6-wind-gust.png');
}
console.log('  peak:', JSON.stringify(peak));
check('chars displaced by the gust', peak.moved >= 3, `moved=${peak.moved}`);
check('peak bend clearly visible (>= 3deg)', peak.rot >= 3, `peak=${peak.rot.toFixed(2)}deg`);
check('transform carries rotation (grass bend)', /rotate\(-?\d/.test(peak.sample), peak.sample);

/* springs settle back once the wind stops */
await sleep(2500);
const settled = await evalJs(
  `[...document.querySelectorAll('.char-mask')].map((m) => m.style.transform).filter(Boolean).length`
);
check('chars spring back to rest', settled === 0, `${settled} still transformed`);

/* reduced motion: no wind at all */
await send('Emulation.setEmulatedMedia', {
  features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
});
await send('Page.navigate', { url: BASE });
await sleep(4000);
for (let i = 0; i <= 10; i++) {
  await moveMouse(Math.round(geo.x0 + ((geo.x1 - geo.x0) * i) / 10), geo.y);
  await sleep(16);
}
await sleep(300);
const reducedMoved = await evalJs(
  `[...document.querySelectorAll('.char-mask')].map((m) => m.style.transform).filter(Boolean).length`
);
check('reduced motion: wind field inactive', reducedMoved === 0, `moved=${reducedMoved}`);
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: '' }] });

console.log(failed ? `FAILED (${failed})` : 'wind field check passed');
process.exit(failed ? 1 : 0);
