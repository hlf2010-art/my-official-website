/**
 * One-off verification: the works index overlay must actually scroll.
 * Reuses the dev server on :5199, drives headless Edge via CDP,
 * opens the index, asserts scrollTop can move, captures two screenshots.
 * Self-contained: tears down the browser on exit.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:5199/';
const CDP = 'http://127.0.0.1:9333';
const OUT = join(ROOT, 'validation-shots');
mkdirSync(OUT, { recursive: true });

const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => existsSync(p));
if (!BROWSER) { console.error('no browser'); process.exit(1); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = spawn(BROWSER, [
  '--headless=new', '--remote-debugging-port=9333',
  `--user-data-dir=${join(process.env.TEMP || ROOT, 'verify-index-profile')}`,
  '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { spawnSync('taskkill', ['/F', '/T', '/PID', String(browser.pid)], { stdio: 'ignore' }); } catch {} };
process.on('exit', cleanup);

let ok = false;
for (let i = 0; i < 60 && !ok; i++) {
  try { ok = (await fetch(CDP + '/json/version')).ok; } catch {}
  if (!ok) await sleep(250);
}
if (!ok) throw new Error('CDP did not come up');

let page;
try { page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json(); }
catch { page = (await (await fetch(CDP + '/json/list')).json()).find((t) => t.type === 'page'); }

const ws = await new Promise((res, rej) => {
  const s = new WebSocket(page.webSocketDebuggerUrl);
  s.onopen = () => res(s); s.onerror = rej;
});
let msgId = 0; const pending = new Map();
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
};
const send = (method, params = {}) => new Promise((res) => {
  const id = ++msgId; pending.set(id, res); ws.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expression) =>
  (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.result?.value;
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
};

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE });
await sleep(6000);

await evalJs('window.dispatchEvent(new CustomEvent("linfeng-open-works-index"));');
await sleep(2500);
await shot('worksindex-top.png');

const report = await evalJs(`(() => {
  const dlg = document.querySelector('[role="dialog"]');
  if (!dlg) return { error: 'no dialog' };
  const labels = [...dlg.querySelectorAll('div')]
    .filter(d => d.style.letterSpacing === '0.3em' && d.style.fontSize === '10px')
    .map(d => d.textContent.trim());
  const before = { scrollHeight: dlg.scrollHeight, clientHeight: dlg.clientHeight, scrollTop: dlg.scrollTop };
  dlg.scrollTop = 400;
  const after = dlg.scrollTop;
  return { labels, ...before, scrollTopAfterScrollTo400: after, canScroll: after > 0, overflows: dlg.scrollHeight > dlg.clientHeight };
})()`);
console.log(JSON.stringify(report));

/* real wheel events at the viewport center — this is the actual user path
   (Lenis intercepts wheel, so programmatic scrollTop alone proves nothing) */
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 720, y: 450 });
for (let i = 0; i < 6; i++) {
  await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 720, y: 450, deltaX: 0, deltaY: 240 });
  await sleep(120);
}
await sleep(1400); /* nested Lenis eases toward the target — give it time to land */
const wheelTop = await evalJs(`document.querySelector('[role="dialog"]').scrollTop`);
console.log(JSON.stringify({ scrollTopAfterWheel: wheelTop, wheelWorks: wheelTop > 0 }));

await sleep(600);
await shot('worksindex-scrolled.png');

ws.close();
process.exit(report && report.canScroll && report.overflows && wheelTop > 0 ? 0 : 1);
