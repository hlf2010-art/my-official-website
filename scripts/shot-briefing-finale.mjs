/* one-off: screenshot the DeckBuddy showcase finale (desktop + mobile) */
import { spawn, spawnSync } from 'child_process';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync, writeFileSync } from 'fs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9333';
const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
];
const BROWSER = EDGE_CANDIDATES.find((p) => existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
process.on('exit', () => { for (const c of children.splice(0)) { try { if (process.platform === 'win32') spawnSync('taskkill', ['/F', '/T', '/PID', String(c.pid)], { stdio: 'ignore' }); } catch {} } });
async function serverUp() { try { return (await fetch(BASE, { signal: AbortSignal.timeout(1500) })).ok; } catch { return false; } }

async function main() {
  if (!(await serverUp())) {
    const vite = spawn(process.execPath, [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
    children.push(vite);
    let up = false; for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = await serverUp(); }
  }
  const browser = spawn(BROWSER, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-briefing-profile')}`, '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });
  children.push(browser);
  let ok = false; for (let i = 0; i < 60 && !ok; i++) { try { ok = (await fetch(CDP + '/json/version')).ok; } catch {} if (!ok) await sleep(250); }
  let page;
  try { page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json(); }
  catch { page = (await (await fetch(CDP + '/json/list')).json()).find((t) => t.type === 'page'); }
  const ws = await new Promise((res, rej) => { const s = new WebSocket(page.webSocketDebuggerUrl); s.onopen = () => res(s); s.onerror = rej; });
  let msgId = 0; const pending = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params = {}) => new Promise((res) => { const id = ++msgId; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  const evalJs = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await sleep(6000);
  const SCROLL = `(async () => {
    const frames = [...document.querySelectorAll('#live-demos [data-stage-frame]')];
    const frame = frames[1];
    let track = frame;
    while (track && !(track.style.height && track.style.height.endsWith('vh'))) track = track.parentElement;
    const trackTop = track.getBoundingClientRect().top + window.scrollY;
    const scrollable = track.offsetHeight - window.innerHeight;
    window.scrollTo(0, trackTop + scrollable * 0.9);
    document.documentElement.scrollTop = trackTop + scrollable * 0.9;
    await new Promise((r) => setTimeout(r, 3000));
    return true;
  })()`;
  await evalJs(SCROLL);
  let shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(ROOT, 'validation-shots', 'briefing-finale-desktop.png'), Buffer.from(shot.result.data, 'base64'));
  await send('Emulation.setDeviceMetricsOverride', { width: 414, height: 900, deviceScaleFactor: 1, mobile: true });
  await sleep(1500);
  await evalJs(SCROLL);
  shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(ROOT, 'validation-shots', 'briefing-finale-mobile.png'), Buffer.from(shot.result.data, 'base64'));
  console.log('saved briefing-finale-{desktop,mobile}.png');
  process.exit(0);
}
main().catch((e) => { console.error(e.message || e); process.exit(1); });
