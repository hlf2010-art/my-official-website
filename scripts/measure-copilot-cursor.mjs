/**
 * Measures button positions inside the Copilot showcase frame (as % of the
 * frame rect) so the simulated cursor choreography can be recalibrated
 * after a layout change. Saves keyframe screenshots for eyeballing.
 *
 * Usage: node scripts/measure-copilot-cursor.mjs
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9333';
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
      '--remote-debugging-port=9333',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'measure-copilot-profile')}`,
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
    width: 1440, height: 900, deviceScaleFactor: 1, mobile: false,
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

  await send('Page.navigate', { url: BASE });
  await sleep(6000);

  /* CopilotShowcase desktop track is 660vh (recruiting is 640vh) */
  const trackFound = await evalJs(`(() => {
    const t = [...document.querySelectorAll('div')].find((d) => d.style.height === '660vh');
    if (t) window.__copilotTrack = t;
    return Boolean(t);
  })()`);
  if (!trackFound) throw new Error('CopilotShowcase track (660vh) not found on homepage');

  const scrollToProgress = async (q) => {
    const t0 = Date.now();
    let raw = null;
    while (Date.now() - t0 < 15000) {
      await evalJs(`(() => {
        const t = window.__copilotTrack;
        const y = t.getBoundingClientRect().top + window.scrollY + ${q} * (t.offsetHeight - window.innerHeight);
        window.scrollTo({ top: y, behavior: 'instant' });
        window.dispatchEvent(new Event('scroll'));
      })()`);
      await sleep(500);
      raw = await evalJs(`(() => {
        const t = window.__copilotTrack;
        const docTop = t.getBoundingClientRect().top + window.scrollY;
        return (window.scrollY - docTop) / (t.offsetHeight - window.innerHeight);
      })()`);
      if (raw !== null && Math.abs(raw - q) < 0.002) break;
    }
    await sleep(1500);
    return raw;
  };

  /* measure a button's center as % of the dashboard frame rect */
  const measureBtn = (btnExpr) => `(() => {
    const btn = ${btnExpr};
    if (!btn) return null;
    let f = btn.parentElement;
    while (f && getComputedStyle(f).borderRadius !== '18px') f = f.parentElement;
    if (!f) return null;
    const b = btn.getBoundingClientRect();
    const fr = f.getBoundingClientRect();
    return {
      x: +(((b.left + b.width / 2 - fr.left) / fr.width) * 100).toFixed(1),
      y: +(((b.top + b.height / 2 - fr.top) / fr.height) * 100).toFixed(1),
      frame: { w: Math.round(fr.width), h: Math.round(fr.height) },
      btnVisible: b.width > 0 && b.height > 0,
    };
  })()`;

  /* keyframe 1: a1 card 去解決 click (cursor arrives ~p=0.40-0.43) */
  await scrollToProgress(0.43);
  const solve = await evalJs(measureBtn(
    `[...document.querySelectorAll('button')].filter((b) => b.textContent.trim().startsWith('去解決'))[0]`
  ));
  console.log('a1 去解決 @p0.43:', JSON.stringify(solve));
  await shot('copilot-p043-solve.png');

  /* keyframe 2: chat action 採納建議 click (cursor arrives ~p=0.94-0.96) */
  await scrollToProgress(0.95);
  const accept = await evalJs(measureBtn(
    `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === '採納建議')`
  ));
  console.log('chat 採納建議 @p0.95:', JSON.stringify(accept));
  await shot('copilot-p095-accept.png');

  ws.close();
  console.log('measurement complete');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
