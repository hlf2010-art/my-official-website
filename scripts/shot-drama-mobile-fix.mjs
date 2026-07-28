/** Quick re-check: mobile poster of the ai-short-drama demo after the
 *  drama-stats !important fix. One shot + overflow check. */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9451';
const OUT = join(ROOT, 'validation-shots');
mkdirSync(OUT, { recursive: true });

const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];
const BROWSER = EDGE_CANDIDATES.find((p) => existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function cleanup() {
  for (const c of children.splice(0)) {
    try { spawnSync('taskkill', ['/F', '/T', '/PID', String(c.pid)], { stdio: 'ignore' }); } catch {}
  }
}
process.on('exit', cleanup);

async function main() {
  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9451',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-drm2-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=390,844', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);

  let up = false;
  for (let i = 0; i < 60 && !up; i++) {
    try { up = (await fetch(CDP + '/json/version')).ok; } catch {}
    if (!up) await sleep(250);
  }
  if (!up) throw new Error('no CDP');
  const r = await fetch(CDP + '/json/new?about:blank', { method: 'PUT' });
  const page = await r.json();
  const ws = await new Promise((res, rej) => {
    const s = new WebSocket(page.webSocketDebuggerUrl);
    s.onopen = () => res(s); s.onerror = rej;
  });
  let msgId = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise((res) => {
    const id = ++msgId; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async (expression) =>
    (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.result?.value;

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(6000);
  await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"ai-short-drama"}));`);
  await sleep(2600);
  await evalJs(`(() => {
    const el = document.getElementById('project-demo');
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90, behavior: 'instant' });
    window.dispatchEvent(new Event('scroll'));
  })()`);
  await sleep(2200);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, 'drd-11-mobile-poster-fixed.png'), Buffer.from(shot.result.data, 'base64'));
  console.log('saved validation-shots/drd-11-mobile-poster-fixed.png');
  console.log('overflow px:', await evalJs('document.scrollingElement.scrollWidth - window.innerWidth'));
  ws.close();
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
