/* One-off: capture the About bio section at its entry (portrait beside the
   华临风 title + first paragraphs) on desktop and mobile. */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9345';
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
  '--headless=new', '--remote-debugging-port=9345',
  `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-bio-en-profile')}`,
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

await send('Page.enable');

async function captureBio(width, height, name) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
  await send('Page.navigate', { url: BASE });
  let rendered = false;
  for (let i = 0; i < 90 && !rendered; i++) {
    rendered = await evalJs(`document.body.innerText.includes('查看项目')`);
    if (!rendered) await sleep(500);
  }
  await sleep(2500);
  /* Switch to English */
  await evalJs(`(() => { const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'EN'); if (btn) btn.click(); })()`);
  await sleep(800);
  await evalJs('window.dispatchEvent(new CustomEvent("linfeng-open-about"));');
  /* Wait until the About page has actually mounted */
  let mounted = false;
  for (let i = 0; i < 40 && !mounted; i++) {
    mounted = await evalJs(`[...document.querySelectorAll('h2')].some(d => d.textContent.includes('Linfeng Hua'))`);
    if (!mounted) await sleep(500);
  }
  await sleep(1200);
  /* Jump past the pinned journey straight to the bio section top */
  const y = await evalJs(`(() => {
    const h = [...document.querySelectorAll('h2')].find(d => d.textContent.includes('Linfeng Hua'));
    if (!h) return -1;
    return h.getBoundingClientRect().top + window.scrollY - Math.round(window.innerHeight * 0.18);
  })()`);
  if (y < 0) { console.log('bio title not found for', name); return; }
  for (let i = 0; i < 6; i++) {
    await evalJs(`window.scrollTo({ top: ${y}, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
    await sleep(300);
  }
  await shot(name);
}

await captureBio(1440, 900, 'bio-en-desktop.png');
await captureBio(390, 844, 'bio-en-mobile.png');

ws.close();
process.exit(0);
