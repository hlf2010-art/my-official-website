/**
 * Focused screenshot check for the new ai-short-drama case.
 * Boots a temporary Vite dev server on :7100 (or reuses one), drives
 * headless Edge via CDP, captures the archive row, detail hero + link,
 * figure sections, decisions, and the works-index third tier.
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
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-asd-profile')}`,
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
  /* Lenis pulls scroll back to its internal target — re-assert continuously */
  const scrollTo = async (y, holdMs = 2600) => {
    const rounds = Math.ceil(holdMs / 350);
    for (let i = 0; i < rounds; i++) {
      await evalJs(`window.scrollTo({ top: ${y}, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
      await sleep(350);
    }
    await evalJs(`window.scrollTo({ top: ${y}, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
    await sleep(200);
  };

  await send('Page.navigate', { url: BASE });
  await sleep(6000);

  /* 1 — gallery archive row: the new case at the end of the archive list */
  await evalJs(`(() => {
    const rows = [...document.querySelectorAll('h3')].filter((h) => h.textContent.trim() === '剧创 AI');
    if (rows[0]) window.scrollTo({ top: rows[0].getBoundingClientRect().top + window.scrollY - 420, behavior: 'instant' });
    window.dispatchEvent(new Event('scroll'));
  })()`);
  await sleep(2200);
  await shot('asd-1-archive-row.png');

  /* 2 — works index: the new third tier */
  await evalJs(`window.dispatchEvent(new CustomEvent('linfeng-open-works-index'));`);
  await sleep(2600);
  await shot('asd-2-works-index.png');
  await evalJs(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));`);
  await sleep(800);

  /* 3 — detail hero with the GitHub link */
  await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"ai-short-drama"}));`);
  await sleep(2600);
  await shot('asd-3-detail-hero.png');

  /* 4 — figure sections: scroll through, hold, shoot two windows */
  const secTops = await evalJs(`(() => {
    const ids = ['pd-sec-0','pd-sec-1','pd-sec-2','pd-sec-3','pd-sec-4','pd-sec-5'];
    return ids.map((id) => {
      const el = document.getElementById(id);
      return el ? Math.round(el.getBoundingClientRect().top + window.scrollY) : null;
    });
  })()`);
  console.log('section tops:', JSON.stringify(secTops));
  if (Array.isArray(secTops)) {
    await scrollTo((secTops[1] ?? 1200) - 260, 2800);
    await shot('asd-4-figures-early.png');
    await scrollTo((secTops[3] ?? 2600) - 260, 2800);
    await shot('asd-5-figures-mid.png');
    await scrollTo((secTops[5] ?? 4200) - 260, 2800);
    await shot('asd-6-figures-late.png');
  }

  /* 5 — decisions block */
  await evalJs(`(() => {
    const els = [...document.querySelectorAll('.pd-decision')];
    if (els[0]) window.scrollTo({ top: els[0].getBoundingClientRect().top + window.scrollY - 220, behavior: 'instant' });
    window.dispatchEvent(new Event('scroll'));
  })()`);
  await sleep(1600);
  await shot('asd-7-decisions.png');

  /* 6 — coda */
  await evalJs(`window.scrollTo({ top: document.scrollingElement.scrollHeight, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
  await sleep(1600);
  await shot('asd-8-coda.png');

  /* 7 — mobile hero */
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(6000);
  await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"ai-short-drama"}));`);
  await sleep(2600);
  await shot('asd-9-mobile-hero.png');

  const overflow = await evalJs('document.scrollingElement.scrollWidth - window.innerWidth');
  console.log('mobile horizontal overflow px:', overflow);

  ws.close();
  console.log('ai-short-drama shots complete');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
