/* One-off: verify the updated philosophy quote and CopilotShowcase caption
   against the dev server on :7100. */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9336';
const OUT = join(ROOT, 'validation-shots');
const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = spawn(BROWSER, [
  '--headless=new', '--remote-debugging-port=9336',
  `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-copy-profile')}`,
  '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });
process.on('exit', () => { try { spawnSync('taskkill', ['/F', '/T', '/PID', String(browser.pid)], { stdio: 'ignore' }); } catch {} });

let ok = false;
for (let i = 0; i < 60 && !ok; i++) {
  try { ok = (await fetch(CDP + '/json/version')).ok; } catch {}
  if (!ok) await sleep(250);
}
const page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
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
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
  console.log('saved validation-shots/' + name);
};

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE });
await sleep(6000);

/* Philosophy quote — find by unique phrase, scroll into view */
const yPhil = await evalJs(`(() => {
  const els = [...document.querySelectorAll('p, div')].filter(d => d.children.length === 0 && d.textContent.includes('AI 时代的答案没有变'));
  if (!els.length) return -1;
  return els[0].getBoundingClientRect().top + window.scrollY - 320;
})()`);
if (yPhil >= 0) {
  for (let i = 0; i < 8; i++) {
    await evalJs(`window.scrollTo({ top: ${yPhil}, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
    await sleep(350);
  }
  await shot('copy-philosophy.png');
} else console.log('philosophy quote not found');

/* CopilotShowcase header — its title is unique */
const yShow = await evalJs(`(() => {
  const h = [...document.querySelectorAll('h2')].find(d => d.textContent.includes('智造 Copilot'));
  if (!h) return -1;
  return h.getBoundingClientRect().top + window.scrollY - 260;
})()`);
if (yShow >= 0) {
  for (let i = 0; i < 10; i++) {
    await evalJs(`window.scrollTo({ top: ${yShow}, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
    await sleep(350);
  }
  await shot('copy-showcase-intro.png');
} else console.log('showcase title not found');

ws.close();
process.exit(0);
