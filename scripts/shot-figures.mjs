/**
 * Close-up capture of every CaseFigure across all projects — robust edition.
 * Full-viewport screenshots (known-good under Lenis) + rect metadata;
 * a Python step crops the figure region afterwards.
 * Usage: node scripts/shot-figures.mjs [projectId,projectId,...]
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9336';
const OUT = join(ROOT, 'validation-shots', 'figs');
mkdirSync(OUT, { recursive: true });

const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => existsSync(p));
if (!BROWSER) {
  console.error('No Edge/Chrome found for headless capture.');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(child) {
  if (!child || !child.pid) return;
  try {
    spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' });
  } catch {}
}
process.on('exit', () => children.splice(0).forEach(killTree));
process.on('SIGINT', () => process.exit(130));

const ONLY = process.argv[2] ? process.argv[2].split(',') : null;
const ALL_PROJECTS = {
  'manufacturing-copilot': ['decompose', 'barrier', 'screen', 'division', 'blueprint'],
  'briefing-agent': ['shuffle', 'carousel', 'tiers', 'pipeline', 'align'],
  'recruiting-platform': ['sink', 'balance', 'twosides', 'radar', 'ring'],
  'ux-metrics': ['discord', 'timeline', 'quadrants', 'cascade', 'dashhonest'],
  'dg-portal': ['swarm', 'paths', 'halve'],
  icustomer: ['desktophone', 'dayjourney', 'intophone'],
  'bk-ostore': ['maze', 'lanes', 'reconnect'],
};
const PROJECTS = ONLY
  ? Object.fromEntries(Object.entries(ALL_PROJECTS).filter(([k]) => ONLY.includes(k)))
  : ALL_PROJECTS;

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
      '--remote-debugging-port=9336',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-figs-profile')}`,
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

  const page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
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
    return r.result?.result?.value;
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await sleep(6000);

  const manifest = [];
  for (const [pid, names] of Object.entries(PROJECTS)) {
    await evalJs('window.scrollTo(0, 0);');
    await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"${pid}"}));`);
    let count = 0;
    for (let k = 0; k < 40; k++) {
      await sleep(500);
      count = await evalJs(`document.querySelectorAll('.fig').length`);
      if (count > 0) break;
    }
    await sleep(1500);
    console.log(pid, 'figures:', count);
    for (let i = 0; i < count; i++) {
      /* scroll figure into view and hold until Lenis settles */
      let rect = null;
      for (let k = 0; k < 30; k++) {
        await evalJs(`(() => {
          const el = document.querySelectorAll('.fig')[${i}];
          if (el) {
            const y = el.getBoundingClientRect().top + window.scrollY - 320;
            window.scrollTo({ top: y, behavior: 'instant' });
            window.dispatchEvent(new Event('scroll'));
          }
        })()`);
        await sleep(280);
        const settled = await evalJs(`!document.documentElement.classList.contains('lenis-scrolling')`);
        if (settled) {
          const ok = await evalJs(`(() => {
            const el = document.querySelectorAll('.fig')[${i}];
            if (!el) return false;
            const r = el.getBoundingClientRect();
            return r.top > 60 && r.bottom < innerHeight - 20;
          })()`);
          if (ok) break;
        }
      }
      await sleep(2800); /* draw choreography */
      rect = await evalJs(`(() => {
        const el = document.querySelectorAll('.fig')[${i}];
        if (!el) return null;
        const host = el.closest('div[style*="border"]') || el.parentElement;
        const r = host.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return null;
        return { x: Math.max(0, r.x - 12), y: Math.max(0, r.y - 12), width: r.width + 24, height: r.height + 24 };
      })()`);
      if (!rect) {
        console.log('skip (off viewport)', pid, i);
        continue;
      }
      const name = `${pid}-${i}-${names[i] || 'fig'}.png`;
      const r = await send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
      manifest.push({ file: name, rect });
      console.log('saved figs/' + name);
    }
  }
  writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
  ws.close();
  console.log('figure captures complete — crop with scripts/crop-figs.py');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
