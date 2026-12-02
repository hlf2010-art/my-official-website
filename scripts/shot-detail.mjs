/**
 * Focused screenshot check for the redesigned ProjectDetail page.
 * Boots a temporary Vite dev server (or reuses one on :7100), drives
 * headless Edge via CDP, captures desktop + mobile detail views.
 * Everything is torn down on exit. Shots land in validation-shots/.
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
if (!BROWSER) {
  console.error('No Edge/Chrome found for headless capture.');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(child) {
  if (!child || !child.pid) return;
  try {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' });
    } else {
      process.kill(-child.pid, 'SIGKILL');
    }
  } catch {}
}
function cleanup() {
  for (const c of children.splice(0)) killTree(c);
}
process.on('exit', cleanup);
process.on('SIGINT', () => process.exit(130));
process.on('SIGTERM', () => process.exit(143));

async function serverUp() {
  try {
    const r = await fetch(BASE, { signal: AbortSignal.timeout(1500) });
    return r.ok;
  } catch {
    return false;
  }
}

async function main() {
  if (await serverUp()) {
    console.log('reusing dev server already on :7100');
  } else {
    const vite = spawn(
      process.execPath,
      [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'],
      { cwd: ROOT, stdio: 'ignore' }
    );
    children.push(vite);
    let up = false;
    for (let i = 0; i < 80 && !up; i++) {
      await sleep(500);
      up = await serverUp();
    }
    if (!up) throw new Error('Vite dev server did not start');
    console.log('vite dev server up on :7100');
  }

  const browser = spawn(
    BROWSER,
    [
      '--headless=new',
      '--remote-debugging-port=9334',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-detail-profile')}`,
      '--disable-gpu',
      '--no-first-run',
      '--window-size=1440,900',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );
  children.push(browser);

  let devtools = false;
  for (let i = 0; i < 60 && !devtools; i++) {
    try {
      const r = await fetch(CDP + '/json/version');
      devtools = r.ok;
    } catch {}
    if (!devtools) await sleep(250);
  }
  if (!devtools) throw new Error('CDP endpoint did not come up');

  let page;
  try {
    const r = await fetch(CDP + '/json/new?about:blank', { method: 'PUT' });
    page = await r.json();
  } catch {
    const list = await (await fetch(CDP + '/json/list')).json();
    page = list.find((t) => t.type === 'page');
  }
  if (!page) throw new Error('no CDP page target');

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

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved validation-shots/' + name);
  };
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    return r.result?.result?.value;
  };
  const scrollInstant = async (y) => {
    for (let i = 0; i < 3; i++) {
      await evalJs(`window.scrollTo({ top: ${y}, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
      await sleep(500);
    }
    await sleep(800);
  };

  /* Desktop — figure-rich sections across three flagship projects */
  await send('Page.navigate', { url: BASE });
  await sleep(6000);

  const projects = ['manufacturing-copilot', 'recruiting-platform', 'briefing-agent', 'ux-metrics', 'dg-portal', 'icustomer', 'bk-ostore'];
  for (const pid of projects) {
    await evalJs('window.scrollTo(0, 0);');
    await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"${pid}"}));`);
    await sleep(2500);
    /* two section-level scrolls: early + middle sections with figures.
       Lenis keeps pulling the scroll back to its internal target — re-assert
       continuously for the whole activation window, shoot right after. */
    for (const [tag, y] of [
      ['a', 1200],
      ['b', 2300],
    ]) {
      for (let i = 0; i < 8; i++) {
        await evalJs(`window.scrollTo({ top: ${y}, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
        await sleep(350);
      }
      await evalJs(`window.scrollTo({ top: ${y}, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
      await sleep(120);
      await shot(`fig-${pid}-${tag}.png`);
    }
  }

  /* back to copilot for decisions + coda */
  await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"manufacturing-copilot"}));`);
  await sleep(2000);

  /* decisions block */
  await evalJs(`(() => {
    const els = [...document.querySelectorAll('.pd-decision')];
    if (els[0]) window.scrollTo({ top: els[0].getBoundingClientRect().top + window.scrollY - 220, behavior: 'instant' });
    window.dispatchEvent(new Event('scroll'));
  })()`);
  await sleep(1200);
  await shot('pd-4-decisions.png');

  /* coda / next project */
  await evalJs(`window.scrollTo({ top: document.scrollingElement.scrollHeight, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
  await sleep(1400);
  await shot('pd-5-coda.png');

  /* Mobile viewport */
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(6000);
  await evalJs('window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"manufacturing-copilot"}));');
  await sleep(2500);
  await shot('pd-6-mobile-hero.png');
  await scrollInstant(1400);
  await shot('pd-7-mobile-sections.png');

  const overflow = await evalJs('document.scrollingElement.scrollWidth - window.innerWidth');
  console.log('mobile horizontal overflow px:', overflow);

  ws.close();
  console.log('detail shots complete');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
