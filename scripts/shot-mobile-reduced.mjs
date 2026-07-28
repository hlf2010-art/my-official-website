/**
 * One-off regression: mobile 390px figure-in-context + prefers-reduced-motion
 * static fallback. Waits for .fig nodes (project-open transition is slow).
 * Delete after validation.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9338';
const OUT = join(ROOT, 'validation-shots', 'figs');
mkdirSync(OUT, { recursive: true });

const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
const killTree = (c) => {
  if (!c || !c.pid) return;
  try { spawnSync('taskkill', ['/F', '/T', '/PID', String(c.pid)], { stdio: 'ignore' }); } catch {}
};
process.on('exit', () => children.splice(0).forEach(killTree));

async function main() {
  const browser = spawn(
    BROWSER,
    ['--headless=new', '--remote-debugging-port=9338',
     `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-mr-profile')}`,
     '--disable-gpu', '--no-first-run', 'about:blank'],
    { stdio: 'ignore' }
  );
  children.push(browser);

  let up = false;
  for (let i = 0; i < 60 && !up; i++) {
    try { up = (await fetch(CDP + '/json/version')).ok; } catch {}
    if (!up) await sleep(250);
  }
  if (!up) throw new Error('CDP did not come up');

  const page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
  const ws = await new Promise((res, rej) => {
    const s = new WebSocket(page.webSocketDebuggerUrl);
    s.onopen = () => res(s); s.onerror = rej;
  });
  let msgId = 0; const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise((res) => {
    const id = ++msgId; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    return r.result?.result?.value;
  };
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved figs/' + name);
  };
  const openProject = async (pid) => {
    await evalJs('window.scrollTo(0, 0);');
    await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"${pid}"}));`);
    let count = 0;
    for (let k = 0; k < 40; k++) {
      await sleep(500);
      count = await evalJs(`document.querySelectorAll('.fig').length`);
      if (count > 0) break;
    }
    await sleep(1200);
    return count;
  };
  const scrollToFig = async (i, offset) => {
    for (let k = 0; k < 30; k++) {
      await evalJs(`(() => {
        const el = document.querySelectorAll('.fig')[${i}];
        if (el) {
          const y = el.getBoundingClientRect().top + window.scrollY - ${offset};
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
          return r.top > 40 && r.bottom < innerHeight - 10;
        })()`);
        if (ok) break;
      }
    }
    await sleep(2600);
  };

  await send('Page.enable');

  /* ---- mobile 390 ---- */
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(6000);

  console.log('copilot figs:', await openProject('manufacturing-copilot'));
  await scrollToFig(0, 200);
  await shot('mr-mobile-copilot.png');

  console.log('nora figs:', await openProject('nora-hiring'));
  await scrollToFig(3, 200);
  await shot('mr-mobile-nora-radar.png');

  const overflow = await evalJs('document.scrollingElement.scrollWidth - window.innerWidth');
  console.log('mobile horizontal overflow px:', overflow);

  /* ---- desktop reduced-motion ---- */
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.navigate', { url: BASE });
  await sleep(6000);

  console.log('ux figs:', await openProject('ux-metrics'));
  await scrollToFig(4, 300);
  await shot('mr-reduced-dashhonest.png');

  console.log('nora figs (reduced):', await openProject('nora-hiring'));
  await scrollToFig(4, 300);
  await shot('mr-reduced-ring.png');

  ws.close();
  console.log('mobile + reduced-motion regression complete');
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
