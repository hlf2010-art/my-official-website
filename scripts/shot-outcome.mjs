/* One-off: capture the Outcomes + Reflection area of the manufacturing-copilot
   detail page against the dev server already on :7100. */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9335';
const OUT = join(ROOT, 'validation-shots');
const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = spawn(BROWSER, [
  '--headless=new', '--remote-debugging-port=9335',
  `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-outcome-profile')}`,
  '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { spawnSync('taskkill', ['/F', '/T', '/PID', String(browser.pid)], { stdio: 'ignore' }); } catch {} };
process.on('exit', cleanup);

let ok = false;
for (let i = 0; i < 60 && !ok; i++) {
  try { ok = (await fetch(CDP + '/json/version')).ok; } catch {}
  if (!ok) await sleep(250);
}
const r = await fetch(CDP + '/json/new?about:blank', { method: 'PUT' });
const page = await r.json();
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
  const id = ++msgId; pending.set(id, res);
  ws.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.result?.value;

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE });
await sleep(2500);
/* optional 4th arg: force UI language (zh default; pass "en" to switch) */
if (process.argv[4]) {
  await evalJs(`localStorage.setItem('site-lang', '${process.argv[4]}')`);
  await send('Page.navigate', { url: BASE });
}
await sleep(6000);
await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"manufacturing-copilot"}));`);
await sleep(2500);
/* scroll so the Outcomes section (05) sits in view */
const y = process.argv[3] ? Number(process.argv[3]) : await evalJs(`(() => {
  const labels = [...document.querySelectorAll('section div')].filter(d => d.textContent.trim() === (process.argv[2] || '项目成果'));
  if (!labels.length) return 3400;
  const sec = labels[0].closest('section');
  return sec.getBoundingClientRect().top + window.scrollY - 140;
})()`);
for (let i = 0; i < 8; i++) {
  await evalJs(`window.scrollTo({ top: ${y}, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
  await sleep(350);
}
const shot = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync(join(OUT, 'fig-target.png'), Buffer.from(shot.result.data, 'base64'));
console.log('saved validation-shots/fig-target.png');
ws.close();
process.exit(0);
