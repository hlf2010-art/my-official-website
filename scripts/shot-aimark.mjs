/* One-off: verify the ChatWidget's new symbolic AI mark (Sparkles disc) in the
   panel header + greeting, and confirm the human portrait still anchors the
   philosophy section. Starts the dev server on :7100, uses headless Edge/CDP,
   then tears everything down. */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9339';
const OUT = join(ROOT, 'validation-shots');
const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const dev = spawn(process.execPath, [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort'], {
  cwd: ROOT, stdio: 'ignore',
});
const browser = spawn(BROWSER, [
  '--headless=new', '--remote-debugging-port=9339',
  `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-aimark-profile')}`,
  '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });
process.on('exit', () => {
  try { spawnSync('taskkill', ['/F', '/T', '/PID', String(browser.pid)], { stdio: 'ignore' }); } catch {}
  try { spawnSync('taskkill', ['/F', '/T', '/PID', String(dev.pid)], { stdio: 'ignore' }); } catch {}
});

let ok = false;
for (let i = 0; i < 120 && !ok; i++) {
  try { ok = (await fetch(BASE)).ok; } catch {}
  if (!ok) await sleep(500);
}
if (!ok) { console.log('dev server did not come up'); process.exit(1); }

let cdp = false;
for (let i = 0; i < 60 && !cdp; i++) {
  try { cdp = (await fetch(CDP + '/json/version')).ok; } catch {}
  if (!cdp) await sleep(250);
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

/* Poll until the app has actually rendered (cold vite start can be slow) */
let rendered = false;
for (let i = 0; i < 90 && !rendered; i++) {
  rendered = await evalJs(`document.body.innerText.includes('少则得') || document.body.innerText.includes('华临风')`);
  if (!rendered) await sleep(500);
}
console.log('rendered:', rendered);
await sleep(3000); // let loader/reveal settle

/* Open the chat panel via its custom event */
await evalJs(`window.dispatchEvent(new Event('open-linfeng-chat'))`);
await sleep(1200);

/* Sanity: the assistant mark is a SPAN disc with an inline SVG, not an IMG */
const markCheck = await evalJs(`(() => {
  const marks = [...document.querySelectorAll('span[aria-label="AI assistant"]')];
  const imgs = [...document.querySelectorAll('img[alt="AI Linfeng"]')];
  return JSON.stringify({ spanMarks: marks.length, oldImgs: imgs.length });
})()`);
console.log('mark check:', markCheck);

await shot('aimark-panel.png');

/* Philosophy section — the human portrait should still be there */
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
  const portrait = await evalJs(`(() => {
    const img = document.querySelector('img[src*="avatar"]');
    return img ? 'portrait present: ' + img.getAttribute('src') : 'PORTRAIT MISSING';
  })()`);
  console.log('philosophy portrait:', portrait);
  await shot('aimark-philosophy.png');
} else console.log('philosophy quote not found');

ws.close();
process.exit(0);
