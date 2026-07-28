/* Debug: dump the FigBlueprint svg's text elements + computed opacity. */
import { spawn, spawnSync } from 'child_process';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CDP = 'http://127.0.0.1:9337';
const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = spawn(BROWSER, [
  '--headless=new', '--remote-debugging-port=9337',
  `--user-data-dir=${join(process.env.TEMP || ROOT, 'fig-debug-profile')}`,
  '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });
process.on('exit', () => { try { spawnSync('taskkill', ['/F', '/T', '/PID', String(browser.pid)], { stdio: 'ignore' }); } catch {} });

let ok = false;
for (let i = 0; i < 60 && !ok; i++) { try { ok = (await fetch(CDP + '/json/version')).ok; } catch {} if (!ok) await sleep(250); }
const page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
const ws = await new Promise((res, rej) => { const s = new WebSocket(page.webSocketDebuggerUrl); s.onopen = () => res(s); s.onerror = rej; });
let msgId = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((res) => { const id = ++msgId; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.result?.value;

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'http://localhost:7100/' });
await sleep(6000);
await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"manufacturing-copilot"}));`);
await sleep(2500);
for (let i = 0; i < 8; i++) { await evalJs(`window.scrollTo({ top: 3300, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`); await sleep(350); }

const out = await evalJs(`(() => {
  const figs = [...document.querySelectorAll('svg.fig')];
  const fig = figs.find(f => f.textContent.includes('已验证') || f.textContent.includes('VALIDATED') || f.textContent.includes('PoC'));
  if (!fig) return 'figure not found; total figs=' + figs.length;
  return [...fig.querySelectorAll('text')].map(t => {
    const cs = getComputedStyle(t);
    const bb = t.getBBox();
    return JSON.stringify({ txt: t.textContent, x: bb.x, y: bb.y, w: bb.width, op: cs.opacity, fill: cs.fill, fs: cs.fontSize, cls: t.getAttribute('class') });
  }).join('\\n');
})()`);
console.log(out);
ws.close();
process.exit(0);
