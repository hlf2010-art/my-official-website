/**
 * Screenshot walkthrough for the ai-short-drama live demo (五道批准门).
 * Reuses the dev server on :7100, drives headless Edge via CDP, shoots the
 * poster still frame, activates the interactive stage, then clicks through
 * G1→G5 like a producer. Mobile pass checks the split-pane collapse and
 * horizontal overflow. Shots land in validation-shots/.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9447';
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
      '--remote-debugging-port=9447',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-drama-profile')}`,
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
  /* click a visible button whose text contains the needle; returns hit count */
  const clickBtn = async (needle) =>
    evalJs(`(() => {
      const els = [...document.querySelectorAll('button')].filter((b) => b.offsetParent !== null && b.textContent.includes(${JSON.stringify(needle)}));
      if (els[0]) { els[0].click(); return els.length; }
      return 0;
    })()`);
  const scrollDemoIntoView = async () => {
    await evalJs(`(() => {
      const el = document.getElementById('project-demo');
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90, behavior: 'instant' });
      window.dispatchEvent(new Event('scroll'));
    })()`);
  };

  await send('Page.navigate', { url: BASE });
  await sleep(6000);
  await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"ai-short-drama"}));`);
  await sleep(2600);

  /* 1 — poster still frame */
  await scrollDemoIntoView();
  await sleep(2200);
  await shot('drd-1-poster.png');

  /* 2 — activate the live demo */
  const played = await clickBtn('上手玩玩');
  console.log('play button hits:', played);
  await sleep(2600);
  await scrollDemoIntoView();
  await sleep(800);
  await shot('drd-2-interactive-idle.png');

  /* 3 — G1: treatment streams, then approve */
  const started = await clickBtn('生成导演方案');
  console.log('start pipeline hits:', started);
  await sleep(3400);
  await shot('drd-3-g1-treatment.png');
  const g1 = await clickBtn('批准导演方案');
  console.log('approve G1 hits:', g1);
  await sleep(3200);

  /* 4 — G2: pick look A, lock the cast */
  const picked = await clickBtn('写实 · 电影感');
  console.log('cast A hits:', picked);
  await sleep(700);
  await shot('drd-4-g2-cast.png');
  const g2 = await clickBtn('锁定角色形象');
  console.log('lock cast hits:', g2);

  /* 5 — G3: storyboard streams 8 shots */
  await sleep(5600);
  await shot('drd-5-g3-storyboard.png');
  const g3 = await clickBtn('批准全部分镜');
  console.log('approve G3 hits:', g3);

  /* 6 — G4: timeline + QC */
  await sleep(5200);
  await shot('drd-6-g4-compose-qc.png');
  const g4 = await clickBtn('批准成片');
  console.log('approve G4 hits:', g4);

  /* 7 — G5: export */
  await sleep(1600);
  await shot('drd-7-g5-export-ready.png');
  const g5 = await clickBtn('导出 MP4');
  console.log('export hits:', g5);
  await sleep(3000);
  await shot('drd-8-exported.png');

  /* 8 — mobile: poster + activated split collapse + overflow */
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(6000);
  await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"ai-short-drama"}));`);
  await sleep(2600);
  await scrollDemoIntoView();
  await sleep(1800);
  await shot('drd-9-mobile-poster.png');
  const playedM = await clickBtn('上手玩玩');
  console.log('mobile play hits:', playedM);
  await sleep(2600);
  await scrollDemoIntoView();
  await sleep(800);
  await shot('drd-10-mobile-interactive.png');

  const overflow = await evalJs('document.scrollingElement.scrollWidth - window.innerWidth');
  console.log('mobile horizontal overflow px:', overflow);

  ws.close();
  console.log('drama demo shots complete');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
