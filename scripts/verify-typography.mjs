/* Typography pass verification: boots the dev server, confirms the four
   webfonts are actually available to the renderer, then captures the
   refined sections. Self-contained: spawns and kills its own vite. */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9337';
const OUT = join(ROOT, 'validation-shots');
const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* --- dev server (spawn vite directly; .cmd shims need shell on win32) --- */
const dev = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', '7100', '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
const cleanup = () => {
  try { spawnSync('taskkill', ['/F', '/T', '/PID', String(dev.pid)], { stdio: 'ignore' }); } catch {}
  try { spawnSync('taskkill', ['/F', '/T', '/PID', String(browser.pid)], { stdio: 'ignore' }); } catch {}
};
process.on('exit', cleanup);

let up = false;
for (let i = 0; i < 120 && !up; i++) {
  try { up = (await fetch(BASE)).ok; } catch {}
  if (!up) await sleep(500);
}
if (!up) { console.log('dev server failed to start'); process.exit(1); }
console.log('dev server up');

/* --- headless browser --- */
const browser = spawn(BROWSER, [
  '--headless=new', '--remote-debugging-port=9337',
  `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-typo-profile')}`,
  '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });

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
await sleep(9000); // loader curtain + font settle

/* --- font availability --- */
const fonts = await evalJs(`({
  cormorant300: document.fonts.check('300 100px "Cormorant Garamond"', 'E'),
  cormorant400: document.fonts.check('400 100px "Cormorant Garamond"', 'E'),
  notoSerifSC300: document.fonts.check('300 40px "Noto Serif SC"', '经'),
  notoSerifSC400: document.fonts.check('400 40px "Noto Serif SC"', '历'),
  inter400: document.fonts.check('400 16px "Inter"', 'a'),
  notoSansSC400: document.fonts.check('400 16px "Noto Sans SC"', '临'),
  notoSansSC300: document.fonts.check('300 16px "Noto Sans SC"', '临'),
})`);
console.log('font checks:', JSON.stringify(fonts));

/* hero */
await shot('typo-0-hero.png');

/* philosophy */
const yPhil = await evalJs(`(() => {
  const els = [...document.querySelectorAll('p, div')].filter(d => d.children.length === 0 && d.textContent.includes('AI 时代的答案没有变'));
  if (!els.length) return -1;
  return els[0].getBoundingClientRect().top + window.scrollY - 300;
})()`);
if (yPhil >= 0) {
  for (let i = 0; i < 8; i++) {
    await evalJs(`window.scrollTo({ top: ${yPhil}, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
    await sleep(300);
  }
  await shot('typo-1-philosophy.png');
}

/* experience eyebrow + heading */
const yExp = await evalJs(`(() => {
  const h = [...document.querySelectorAll('h2')].find(d => d.textContent.trim() === '经历');
  if (!h) return -1;
  return h.getBoundingClientRect().top + window.scrollY - 240;
})()`);
if (yExp >= 0) {
  for (let i = 0; i < 8; i++) {
    await evalJs(`window.scrollTo({ top: ${yExp}, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
    await sleep(300);
  }
  await shot('typo-2-experience.png');
}

/* showcase header (weight 200 -> 300 check) */
const yShow = await evalJs(`(() => {
  const h = [...document.querySelectorAll('h2')].find(d => d.textContent.includes('智造 Copilot'));
  if (!h) return -1;
  return h.getBoundingClientRect().top + window.scrollY - 220;
})()`);
if (yShow >= 0) {
  for (let i = 0; i < 10; i++) {
    await evalJs(`window.scrollTo({ top: ${yShow}, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
    await sleep(300);
  }
  await shot('typo-3-showcase.png');
}

ws.close();
process.exit(0);
