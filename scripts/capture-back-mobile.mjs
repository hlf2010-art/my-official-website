/**
 * Mobile back-button verification.
 *
 * Boots (or reuses) a Vite dev server on :7100, drives headless Edge via CDP
 * at an iPhone-14-class viewport (390x844 @2x), and captures the back control
 * on the project detail page (rest, scrolled-sticky, bottom link) and the
 * About page top bar. Screenshots land in validation-shots/.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9336';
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
      child.kill('SIGKILL');
    }
  } catch {}
}

async function serverUp() {
  try {
    const r = await fetch(BASE, { method: 'HEAD' });
    return r.ok;
  } catch {
    return false;
  }
}

let viteStartedByUs = false;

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
    viteStartedByUs = true;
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
      '--remote-debugging-port=9336',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'capture-back-mobile-profile')}`,
      '--disable-gpu',
      '--no-first-run',
      '--window-size=390,844',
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

  let finished = false;
  const ws = await new Promise((res, rej) => {
    const s = new WebSocket(page.webSocketDebuggerUrl);
    s.onopen = () => res(s);
    s.onerror = rej;
  });
  ws.onclose = () => {
    if (finished) return;
    console.error('CDP websocket closed mid-run (renderer crash?)');
    process.exit(1);
  };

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
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });

  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved validation-shots/' + name);
  };
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    return r.result?.result?.value;
  };

  /* ——— Project detail, mobile viewport ——— */
  await send('Page.navigate', { url: BASE });
  await sleep(6500);
  await evalJs(
    'window.dispatchEvent(new CustomEvent("linfeng-open-project", { detail: "manufacturing-copilot" }));'
  );
  await sleep(3000);
  await shot('m0-detail-top-rest.png');

  /* geometry probe: back pill bounds vs viewport */
  const probe = await evalJs(`(() => {
    const pill = document.querySelector('.back-pill');
    if (!pill) return null;
    const r = pill.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), left: Math.round(r.left), vw: window.innerWidth };
  })()`);
  console.log('back-pill geometry:', JSON.stringify(probe));

  /* scrolled state: sticky bar gains its blur + tint */
  await evalJs('window.scrollTo({ top: 600, behavior: "instant" }); window.dispatchEvent(new Event("scroll"));');
  await sleep(1200);
  await shot('m1-detail-top-scrolled.png');

  /* bottom text back link */
  await evalJs('window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }); window.dispatchEvent(new Event("scroll"));');
  await sleep(1500);
  await shot('m2-detail-bottom-link.png');

  const linkProbe = await evalJs(`(() => {
    const link = document.querySelector('.pd-back-link');
    if (!link) return null;
    const r = link.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height) };
  })()`);
  console.log('pd-back-link geometry:', JSON.stringify(linkProbe));

  /* ——— About page, mobile viewport ——— */
  await send('Page.navigate', { url: BASE });
  await sleep(6500);
  await evalJs('window.dispatchEvent(new CustomEvent("linfeng-open-about"));');
  await sleep(3000);
  await shot('m3-about-top.png');

  console.log('mobile back-button capture complete');
  finished = true;
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => {
    children.forEach(killTree);
  });
