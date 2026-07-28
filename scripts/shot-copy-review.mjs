/* One-off: after the copy polish pass, capture the homepage hero, the
   PRACTICE (mediums) section, and the DeckBuddy detail page (background +
   users sections) to verify line-breaking. Desktop 1440. */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9344';
const OUT = join(ROOT, 'validation-shots');
mkdirSync(OUT, { recursive: true });
const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const dev = spawn(process.execPath, [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort'], {
  cwd: ROOT, stdio: 'ignore',
});
const browser = spawn(BROWSER, [
  '--headless=new', '--remote-debugging-port=9344',
  `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-copyreview-profile')}`,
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
const scrollToText = async (text, offsetRatio = 0.15) => {
  const y = await evalJs(`(() => {
    const els = [...document.querySelectorAll('h1,h2,h3,p,div,span')].filter(d => d.textContent.includes(${JSON.stringify(text)}) && ![...d.children].some(c => c.textContent && c.textContent.includes(${JSON.stringify(text)})));
    const el = els[0];
    if (!el) return -1;
    return el.getBoundingClientRect().top + window.scrollY - Math.round(window.innerHeight * ${offsetRatio});
  })()`);
  if (y < 0) return false;
  for (let i = 0; i < 6; i++) {
    await evalJs(`window.scrollTo({ top: ${y}, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
    await sleep(300);
  }
  return true;
};

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE });
let rendered = false;
for (let i = 0; i < 90 && !rendered; i++) {
  rendered = await evalJs(`document.body.innerText.includes('商业的尽头')`);
  if (!rendered) await sleep(500);
}
await sleep(4000);

/* 1. Hero */
await shot('copy-hero-desktop.png');

/* 2. PRACTICE section — it lives embedded in the About page */
await send('Page.navigate', { url: BASE });
rendered = false;
for (let i = 0; i < 90 && !rendered; i++) {
  rendered = await evalJs(`document.body.innerText.includes('商业的尽头')`);
  if (!rendered) await sleep(500);
}
await sleep(2000);
await evalJs('window.dispatchEvent(new CustomEvent("linfeng-open-about"));');
await sleep(1500);
let mediumsFound = false;
for (let i = 0; i < 160 && !mediumsFound; i++) {
  mediumsFound = await evalJs(`document.body.innerText.includes('STRATEGY')`);
  if (mediumsFound) break;
  await evalJs(`window.scrollBy({ top: Math.round(window.innerHeight * 0.7), behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
  await sleep(400);
}
console.log('mediums in DOM:', mediumsFound);
if (mediumsFound && await scrollToText('把模糊的机会', 0.25)) await shot('copy-mediums-desktop.png');
else console.log('mediums section not found');

/* 3. DeckBuddy detail — 主要用户 section (fresh page) */
await send('Page.navigate', { url: BASE });
rendered = false;
for (let i = 0; i < 90 && !rendered; i++) {
  rendered = await evalJs(`document.body.innerText.includes('商业的尽头')`);
  if (!rendered) await sleep(500);
}
await sleep(2000);
await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"briefing-agent"}));`);
let mounted = false;
for (let i = 0; i < 40 && !mounted; i++) {
  mounted = await evalJs(`document.body.innerText.includes('三类人')`);
  if (!mounted) await sleep(500);
}
await sleep(1500);
if (await scrollToText('主要用户', 0.1)) await shot('copy-briefing-users-desktop.png');
else console.log('briefing users section not found');

ws.close();
process.exit(0);
