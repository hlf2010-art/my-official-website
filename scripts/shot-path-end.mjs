/**
 * One-off: capture the END of the 「来路」(path) section — where the
 * certification chips used to sit — to confirm the statements now close
 * the section cleanly. Desktop 1440. Reuses a dev server already on :7100.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9337';
const OUT = join(ROOT, 'review-shots');
mkdirSync(OUT, { recursive: true });

const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
];
const BROWSER = EDGE_CANDIDATES.find((p) => existsSync(p));
if (!BROWSER) { console.error('No Edge/Chrome found.'); process.exit(1); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(child) {
  if (!child || !child.pid) return;
  try { spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' }); } catch {}
}
function cleanup() { for (const c of children.splice(0)) killTree(c); }
process.on('exit', cleanup);
process.on('SIGINT', () => process.exit(130));
process.on('SIGTERM', () => process.exit(143));

async function main() {
  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9337',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-path-end-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);

  let devtools = false;
  for (let i = 0; i < 60 && !devtools; i++) {
    try { const r = await fetch(CDP + '/json/version'); devtools = r.ok; } catch {}
    if (!devtools) await sleep(250);
  }
  if (!devtools) throw new Error('CDP endpoint did not come up');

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
  const send = (method, params = {}) =>
    new Promise((res) => { const id = ++msgId; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await sleep(11000); /* WebGL + loader reveal need the extra beat */

  /* land on the bottom of the path section so the statements + former
     chips area fill the viewport, then let the reveal tweens finish */
  await send('Runtime.evaluate', {
    expression: `(() => {
      const lenis = window.__lenis?.current;
      const el = document.getElementById('path');
      const y = el.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo({ top: y, behavior: 'instant' });
      return true;
    })()`,
  });
  await sleep(2500);

  const r2 = await send('Page.captureScreenshot', { format: 'jpeg', quality: 78 });
  writeFileSync(join(OUT, '04-path-end.jpg'), Buffer.from(r2.result.data, 'base64'));
  console.log('shot: 04-path-end');

  ws.close();
  console.log('done');
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
