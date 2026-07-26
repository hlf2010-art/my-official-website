/* Focused check: floating archive preview (appear / inertia follow / exit)
 * and the cursor staying visible while the page scrolls.
 * Reuses the dev server on :7100. */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9337';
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
    '--remote-debugging-port=9337',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'verify-preview-profile')}`,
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
await sleep(6500); // loader + entrance

/* bring the archive rows into view */
const rowBox = await evalJs(`(() => {
  const rows = document.querySelectorAll('[data-cursor="view"]');
  if (!rows.length) return null;
  rows[0].scrollIntoView({ block: 'center', behavior: 'instant' });
  const r = rows[0].getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), count: rows.length };
})()`);
check('archive rows found', Boolean(rowBox), '');
await sleep(900); // Lenis settle
const rowBox2 = await evalJs(`(() => {
  const row = document.querySelectorAll('[data-cursor="view"]')[0];
  const r = row.getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
})()`);

/* hover the first row → preview appears with the right cover */
await moveMouse(rowBox2.x, rowBox2.y - 100);
await sleep(150);
await moveMouse(rowBox2.x, rowBox2.y);
await sleep(700);
const appear = await evalJs(`(() => {
  const card = document.querySelector('.fp-card');
  if (!card) return null;
  return {
    cls: card.className,
    src: card.querySelector('img')?.getAttribute('src') ?? '',
    caption: card.querySelector('.fp-caption')?.textContent ?? '',
  };
})()`);
check('preview card appears on row hover', Boolean(appear));
check('preview uses wipe-in animation', appear?.cls.includes('fp-wipe-in'), appear?.cls);
check('preview shows a project cover', /images\/cases\/.+\.jpg/.test(appear?.src ?? ''), appear?.src);
check('preview caption shows the project title', (appear?.caption?.length ?? 0) > 0, appear?.caption);

/* inertia: move the cursor, the card must lag behind */
const before = await evalJs(`document.querySelector('.fp-pos').style.transform`);
await moveMouse(rowBox2.x + 260, rowBox2.y + 4);
await sleep(50);
const during = await evalJs(`document.querySelector('.fp-pos').style.transform`);
check('card follows the cursor', before !== during, `${before} → ${during}`);
const lag = await evalJs(`(() => {
  const t = document.querySelector('.fp-pos').style.transform;
  const m = t.match(/translate3d\\(([\\d.-]+)px/);
  return m ? Number(m[1]) : null;
})()`);
check('card trails with inertia (not snapped)', lag !== null && Math.abs(lag - (rowBox2.x + 260 + 40)) > 30, `cardX=${lag}, cursorX=${rowBox2.x + 260}`);
await sleep(400);
await shot('motion-7-floating-preview.png');

/* leave the rows → exit wipe, then unmount */
await moveMouse(rowBox2.x + 260, 80);
await sleep(120);
const exiting = await evalJs(`document.querySelector('.fp-card')?.className ?? ''`);
check('exit wipe plays on leave', exiting.includes('fp-wipe-out') || exiting === '', exiting);
await sleep(600);
const gone = await evalJs(`document.querySelector('.fp-card') === null`);
check('preview unmounts after exit', gone === true);

/* cursor stays visible while the page scrolls */
await evalJs('window.dispatchEvent(new CustomEvent("linfeng-scroll-section", { detail: "philosophy" }))');
await sleep(500); // mid-scroll
const midScroll = await evalJs(`(() => ({
  scrolling: document.documentElement.classList.contains('lenis-scrolling'),
  opacity: Number(getComputedStyle(document.querySelectorAll('.cc-pos')[0]).opacity),
  ringCls: document.querySelector('.cc-ring')?.className ?? '',
}))()`);
console.log('  mid-scroll cursor:', JSON.stringify(midScroll));
check('page is mid-scroll during check', midScroll.scrolling === true);
check('cursor stays visible while scrolling', midScroll.opacity > 0.9 && !midScroll.ringCls.includes('cc-hidden'), `opacity=${midScroll.opacity}`);

console.log(failed ? `FAILED (${failed})` : 'floating preview check passed');
process.exit(failed ? 1 : 0);
