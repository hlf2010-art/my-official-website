/** Minimal probe: does linfeng-open-works-index mount the overlay? */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9338';
const OUT = join(ROOT, 'validation-shots');
mkdirSync(OUT, { recursive: true });

const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function cleanup() {
  for (const c of children.splice(0)) {
    try {
      if (c.pid) spawnSync('taskkill', ['/F', '/T', '/PID', String(c.pid)], { stdio: 'ignore' });
    } catch {}
  }
}
process.on('exit', cleanup);

async function serverUp() {
  try {
    return (await fetch(BASE, { signal: AbortSignal.timeout(1500) })).ok;
  } catch {
    return false;
  }
}

async function main() {
  if (!(await serverUp())) {
    const vite = spawn(process.execPath, [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
    children.push(vite);
    for (let i = 0; i < 80 && !(await serverUp()); i++) await sleep(500);
  }
  const browser = spawn(BROWSER, ['--headless=new', '--remote-debugging-port=9338', `--user-data-dir=${join(process.env.TEMP || ROOT, 'probe-qn-profile')}`, '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });
  children.push(browser);
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(CDP + '/json/version')).ok) break;
    } catch {}
    await sleep(250);
  }
  const list = await (await fetch(CDP + '/json/list')).json();
  const page = list.find((t) => t.type === 'page');
  const ws = await new Promise((res, rej) => {
    const s = new WebSocket(page.webSocketDebuggerUrl);
    s.onopen = () => res(s);
    s.onerror = rej;
  });
  let msgId = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((res) => {
      const id = ++msgId;
      pending.set(id, res);
      ws.send(JSON.stringify({ id, method, params }));
    });
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (r.result?.exceptionDetails) console.log('JS EX:', JSON.stringify(r.result.exceptionDetails).slice(0, 500));
    return r.result?.result?.value;
  };

  await send('Page.enable');
  await send('Page.navigate', { url: BASE });
  await sleep(9000);

  /* error collector — installed before the click path runs */
  await evalJs(`window.__errs = [];
    window.addEventListener('error', (e) => __errs.push('ERR: ' + e.message + ' @ ' + (e.filename||'') + ':' + (e.lineno||'')));
    window.addEventListener('unhandledrejection', (e) => __errs.push('REJ: ' + String(e.reason && e.reason.stack || e.reason).slice(0,400)));
    'hooked'`);

  console.log('nav labels:', await evalJs(`[...document.querySelectorAll('nav button')].map(b => (b.textContent||'').trim()).join(' | ')`));

  // open index, click the DeckBuddy row — the path that went black
  await evalJs(`window.dispatchEvent(new CustomEvent('linfeng-open-works-index'));`);
  await sleep(1200);
  await evalJs(`(() => {
    const rows = [...document.querySelectorAll('[role="dialog"] button')].filter((b) => b.textContent.includes('DeckBuddy'));
    if (rows[0]) rows[0].click();
  })()`);
  await sleep(4000);

  console.log('errors:', await evalJs(`window.__errs.join('\\n') || 'none'`));
  console.log('detail top bar present:', await evalJs(`!!document.getElementById('pd-top')`));
  console.log('chapter rail present:', await evalJs(`!!document.querySelector('nav[aria-label="章节"], nav[aria-label="Chapters"]')`));
  console.log('body children:', await evalJs(`document.body.innerHTML.length`));

  const r2 = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, 'probe-detail.png'), Buffer.from(r2.result.data, 'base64'));
  console.log('saved probe-detail.png');

  /* ——— Mobile emulation: open the recruiting-platform case directly ——— */
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(9500);
  await evalJs(`window.__errs = [];
    window.addEventListener('error', (e) => __errs.push('ERR: ' + e.message));
    window.addEventListener('unhandledrejection', (e) => __errs.push('REJ: ' + String(e.reason && e.reason.stack || e.reason).slice(0,400)));
    'hooked'`);
  await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"recruiting-platform"}));`);
  await sleep(5000);
  console.log('mobile errors:', await evalJs(`window.__errs.join('\\n') || 'none'`));
  console.log('mobile pd-top:', await evalJs(`!!document.getElementById('pd-top')`));
  console.log('mobile pill:', await evalJs(`[...document.querySelectorAll('button')].filter(b=>/章节|Chapters/.test(b.textContent||'')).length`));
  const r3 = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, 'probe-mobile-detail.png'), Buffer.from(r3.result.data, 'base64'));
  console.log('saved probe-mobile-detail.png');
  ws.close();
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
