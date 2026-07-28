/** Re-capture the EN archive row with console-error reporting. */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'validation-shots');
mkdirSync(OUT, { recursive: true });
const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find(existsSync);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
const killAll = () => children.splice(0).forEach((c) => {
  try { spawnSync('taskkill', ['/F', '/T', '/PID', String(c.pid)], { stdio: 'ignore' }); } catch {}
});
process.on('exit', killAll);

const browser = spawn(BROWSER, [
  '--headless=new', '--remote-debugging-port=9447',
  `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-en2-profile')}`,
  '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });
children.push(browser);

let up = false;
for (let i = 0; i < 60 && !up; i++) {
  try { const r = await fetch('http://127.0.0.1:9447/json/version'); up = r.ok; } catch {}
  if (!up) await sleep(250);
}
if (!up) { console.error('CDP failed'); process.exit(1); }
const r = await fetch('http://127.0.0.1:9447/json/new?about:blank', { method: 'PUT' });
const page = await r.json();
const ws = await new Promise((res, rej) => { const s = new WebSocket(page.webSocketDebuggerUrl); s.onopen = () => res(s); s.onerror = rej; });
let id = 0;
const pending = new Map();
const logs = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') logs.push('EXC: ' + JSON.stringify(m.params.exceptionDetails).slice(0, 400));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push('ERR: ' + m.params.args.map((a) => a.value || a.description || '').join(' ').slice(0, 300));
};
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.result?.value;

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'http://localhost:7100/' });
await sleep(6000);
await evalJs(`(() => { const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'EN'); if (btn) btn.click(); })()`);
await sleep(1500);
await evalJs(`(() => {
  const rows = [...document.querySelectorAll('h3')].filter((h) => h.textContent.trim() === 'JuChuang AI');
  if (rows[0]) window.scrollTo({ top: rows[0].getBoundingClientRect().top + window.scrollY - 420, behavior: 'instant' });
  window.dispatchEvent(new Event('scroll'));
})()`);
await sleep(2600);
const shot = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync(join(OUT, 'asd-12-en-archive.png'), Buffer.from(shot.result.data, 'base64'));
console.log('shot saved. console issues:', logs.length ? JSON.stringify(logs.slice(0, 5), null, 1) : 'none');
ws.close();
process.exit(0);
