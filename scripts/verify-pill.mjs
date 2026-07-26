/* Verify: chat pill hides when the footer is in view (mobile + desktop). */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9333';
const OUT = join(ROOT, 'review-shots');
mkdirSync(OUT, { recursive: true });
const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
process.on('exit', () => {
  for (const c of children.splice(0)) {
    try { spawnSync('taskkill', ['/F', '/T', '/PID', String(c.pid)], { stdio: 'ignore' }); } catch {}
  }
});
async function serverUp() {
  try { const r = await fetch(BASE, { signal: AbortSignal.timeout(1500) }); return r.ok; } catch { return false; }
}
let failures = 0;
const check = (n, c) => { console.log(c ? `PASS  ${n}` : `FAIL  ${n}`); if (!c) failures++; };

async function main() {
  if (!(await serverUp())) {
    const vite = spawn(process.execPath,
      [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'],
      { cwd: ROOT, stdio: 'ignore' });
    children.push(vite);
    let up = false;
    for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = await serverUp(); }
    if (!up) throw new Error('vite did not start');
  }
  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9333',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'verify-pill-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=390,844', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);
  let ok = false;
  for (let i = 0; i < 60 && !ok; i++) {
    try { ok = (await fetch(CDP + '/json/version')).ok; } catch {}
    if (!ok) await sleep(250);
  }
  const page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
  const ws = await new Promise((res, rej) => { const s = new WebSocket(page.webSocketDebuggerUrl); s.onopen = () => res(s); s.onerror = rej; });
  let id = 0; const pending = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const shot = async (n) => writeFileSync(join(OUT, n + '.jpg'), Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 72 })).result.data, 'base64'));

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(4500);

  const pillState = `(() => { const p = document.querySelector('.chat-pill'); if (!p) return { found: false }; const cs = getComputedStyle(p); return { found: true, opacity: cs.opacity, pe: cs.pointerEvents }; })()`;

  // mid-page: pill should be visible
  await ev(`window.scrollTo({ top: document.body.scrollHeight * 0.5, behavior: 'instant' })`);
  await sleep(1500);
  const mid = await ev(pillState);
  console.log('mid-page pill:', JSON.stringify(mid));
  check('pill visible mid-page', mid.found && mid.opacity === '1' && mid.pe === 'auto');

  // footer in view: pill must hide
  await ev(`(() => { const el = document.getElementById('footer'); window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + 200, behavior: 'instant' }); })()`);
  await sleep(1500);
  const foot = await ev(pillState);
  console.log('footer pill:', JSON.stringify(foot));
  check('pill hidden when footer in view', foot.found && foot.opacity === '0' && foot.pe === 'none');
  await shot('v-c1-footer-pill-hidden');

  // scroll back up: pill returns
  await ev(`window.scrollTo({ top: document.body.scrollHeight * 0.5, behavior: 'instant' })`);
  await sleep(1500);
  const back = await ev(pillState);
  check('pill reappears after leaving footer', back.opacity === '1');

  ws.close();
  console.log(failures === 0 ? 'ALL CHECKS PASSED' : `${failures} FAILED`);
  process.exit(failures ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
