/**
 * Focused capture of the ProjectDetail meta placard (desktop + mobile).
 * Boots a temporary Vite dev server (or reuses one on :7100), drives
 * headless Edge via CDP. Tears everything down on exit.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9334';
const OUT = join(ROOT, 'validation-shots');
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
  try {
    if (process.platform === 'win32') spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' });
    else process.kill(-child.pid, 'SIGKILL');
  } catch {}
}
function cleanup() { for (const c of children.splice(0)) killTree(c); }
process.on('exit', cleanup);
process.on('SIGINT', () => process.exit(130));
process.on('SIGTERM', () => process.exit(143));

async function serverUp() {
  try { const r = await fetch(BASE, { signal: AbortSignal.timeout(1500) }); return r.ok; } catch { return false; }
}

async function main() {
  if (!(await serverUp())) {
    const vite = spawn(process.execPath, [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
    children.push(vite);
    let up = false;
    for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = await serverUp(); }
    if (!up) throw new Error('Vite dev server did not start');
  }

  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9334',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-placard-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);

  let devtools = false;
  for (let i = 0; i < 60 && !devtools; i++) {
    try { const r = await fetch(CDP + '/json/version'); devtools = r.ok; } catch {}
    if (!devtools) await sleep(250);
  }
  if (!devtools) throw new Error('CDP endpoint did not come up');

  let page;
  try { page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json(); }
  catch { page = (await (await fetch(CDP + '/json/list')).json()).find((t) => t.type === 'page'); }
  if (!page) throw new Error('no CDP page target');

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
  const send = (method, params = {}) => new Promise((res) => { const id = ++msgId; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved validation-shots/' + name);
  };
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    return r.result?.result?.value;
  };

  await send('Page.enable');

  const capturePlacard = async (name, width, height, mobile) => {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    await send('Page.navigate', { url: BASE });
    await sleep(mobile ? 0 : 4000);
    await sleep(2000);
    await evalJs('window.scrollTo(0, 0);');
    await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"manufacturing-copilot"}));`);
    await sleep(2500);
    // Scroll the placard (grid containing the 角色 label) into view.
    for (let i = 0; i < 8; i++) {
      await evalJs(`(() => {
        const label = [...document.querySelectorAll('div')].find((d) => d.children.length === 0 && d.textContent.trim() === '角色');
        if (!label) return 'no-label';
        const grid = label.parentElement.parentElement;
        window.scrollTo({ top: grid.getBoundingClientRect().top + window.scrollY - ${mobile ? 420 : 320}, behavior: 'instant' });
        window.dispatchEvent(new Event('scroll'));
        return 'ok';
      })()`);
      await sleep(350);
    }
    await sleep(400);
    await shot(name);
  };

  await capturePlacard('placard-desktop.png', 1440, 900, false);
  await capturePlacard('placard-mobile.png', 390, 844, true);

  console.log('placard shots complete');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => process.exit(0));
