/**
 * Captures the interactive Manufacturing Copilot demo (ProjectDetail play
 * mode) after the left-panel layout redesign: idle state + after clicking
 * 去解決 on the first alert (investigation artifact visible).
 *
 * Usage: node scripts/capture-copilot-interactive.mjs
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
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'capture-copilot-profile')}`,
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
  const waitFor = async (expr, timeoutMs = 12000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      if (await evalJs(expr)) return true;
      await sleep(400);
    }
    return false;
  };

  await send('Page.navigate', { url: BASE });
  await sleep(6000);

  await evalJs(
    'window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"manufacturing-copilot"}));'
  );
  const playUp = await waitFor(`(() => {
    const b = document.querySelector('[data-demo-play]');
    if (b) { b.click(); return true; }
    return false;
  })()`);
  if (!playUp) throw new Error('detail play button did not appear');

  const wbUp = await waitFor(`Boolean(document.querySelector('.copilot-wb'))`);
  if (!wbUp) throw new Error('interactive copilot workbench did not mount');
  await evalJs(`(() => {
    const el = document.querySelector('.copilot-split') || document.querySelector('.copilot-wb');
    const y = el.getBoundingClientRect().top + window.scrollY - 40;
    window.scrollTo({ top: y, behavior: 'instant' });
    window.dispatchEvent(new Event('scroll'));
  })()`);
  await sleep(1500);
  await shot('copilot-interactive-idle.png');

  /* level filter: 低 → empty state; 中 → 3 rows; back to 全部 for the solve flow */
  const clickChip = async (label) => {
    await evalJs(`(() => {
      const head = document.querySelector('.copilot-wb .copilot-queue-head');
      const btn = [...head.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('${label}'));
      btn?.click();
      return Boolean(btn);
    })()`);
    await sleep(700);
  };
  await clickChip('低');
  await shot('copilot-interactive-filter-empty.png');
  await clickChip('中');
  await shot('copilot-interactive-filter-mid.png');
  await clickChip('全部');
  await sleep(400);

  /* click 去解決 on the first alert — investigation + plan artifacts flow in */
  await evalJs(`[...document.querySelectorAll('.copilot-wb button')]
    .find((b) => b.textContent.trim().startsWith('去解決'))?.click();`);
  await sleep(6500); // typing animation + plan artifact
  await evalJs(`(() => {
    const wb = document.querySelector('.copilot-wb');
    wb.scrollTo({ top: 0, behavior: 'instant' });
  })()`);
  await sleep(800);
  await shot('copilot-interactive-investigating.png');

  ws.close();

  /* mobile pass: stacked layout, single-column alert grid */
  const browser2 = spawn(
    BROWSER,
    [
      '--headless=new',
      '--remote-debugging-port=9333',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'capture-copilot-profile')}`,
      '--disable-gpu',
      '--no-first-run',
      '--window-size=390,844',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );
  children.push(browser2);
  await sleep(3000);

  let page2;
  try {
    const r = await fetch(CDP + '/json/new?about:blank', { method: 'PUT' });
    page2 = await r.json();
  } catch {
    const list = await (await fetch(CDP + '/json/list')).json();
    page2 = list.find((t) => t.type === 'page');
  }
  const ws2 = await new Promise((res, rej) => {
    const s = new WebSocket(page2.webSocketDebuggerUrl);
    s.onopen = () => res(s);
    s.onerror = rej;
  });
  const pending2 = new Map();
  ws2.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending2.has(m.id)) {
      pending2.get(m.id)(m);
      pending2.delete(m.id);
    }
  };
  const send2 = (method, params = {}) =>
    new Promise((res) => {
      const id = ++msgId;
      pending2.set(id, res);
      ws2.send(JSON.stringify({ id, method, params }));
    });
  await send2('Page.enable');
  await send2('Emulation.setDeviceMetricsOverride', {
    width: 390, height: 844, deviceScaleFactor: 2, mobile: true,
  });
  const evalJs2 = async (expression) => {
    const r = await send2('Runtime.evaluate', { expression, returnByValue: true });
    return r.result?.result?.value;
  };
  const waitFor2 = async (expr, timeoutMs = 12000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      if (await evalJs2(expr)) return true;
      await sleep(400);
    }
    return false;
  };
  await send2('Page.navigate', { url: BASE });
  await sleep(6000);
  await evalJs2(
    'window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"manufacturing-copilot"}));'
  );
  await waitFor2(`(() => {
    const b = document.querySelector('[data-demo-play]');
    if (b) { b.click(); return true; }
    return false;
  })()`);
  await waitFor2(`Boolean(document.querySelector('.copilot-wb'))`);
  await evalJs2(`(() => {
    const el = document.querySelector('.copilot-wb');
    const y = el.getBoundingClientRect().top + window.scrollY - 20;
    window.scrollTo({ top: y, behavior: 'instant' });
    window.dispatchEvent(new Event('scroll'));
  })()`);
  await sleep(1500);
  const r2 = await send2('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, 'copilot-interactive-mobile.png'), Buffer.from(r2.result.data, 'base64'));
  console.log('saved validation-shots/copilot-interactive-mobile.png');
  ws2.close();

  console.log('capture complete');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
