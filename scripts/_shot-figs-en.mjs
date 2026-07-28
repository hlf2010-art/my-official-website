/* one-off: capture figures in EN (localStorage site-lang=en) for given projects */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9338';
const OUT = join(ROOT, 'validation-shots', 'figs-en');
mkdirSync(OUT, { recursive: true });

const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(child) {
  if (!child || !child.pid) return;
  try { spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' }); } catch {}
}
process.on('exit', () => children.splice(0).forEach(killTree));

const PROJECTS = (process.argv[2] || 'briefing-agent,ux-metrics,dg-portal,icustomer,bk-ostore').split(',');

async function main() {
  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9338',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-figs-en2-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);

  let ok = false;
  for (let i = 0; i < 60 && !ok; i++) {
    try { ok = (await fetch(CDP + '/json/version')).ok; } catch {}
    if (!ok) await sleep(250);
  }
  if (!ok) throw new Error('no CDP');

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
  const evalJs = async (expression) =>
    (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.result?.value;

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await sleep(4000);
  await evalJs(`localStorage.setItem('site-lang','en'); location.reload();`);
  await sleep(6000);

  const manifest = [];
  for (const pid of PROJECTS) {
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
          const inView = await evalJs(`(() => {
            const el = document.querySelectorAll('.fig')[${i}];
            if (!el) return false;
            const r = el.getBoundingClientRect();
            return r.top > 60 && r.bottom < innerHeight - 20;
          })()`);
          if (inView) break;
        }
      }
      await sleep(2800);
      const rect = await evalJs(`(() => {
        const el = document.querySelectorAll('.fig')[${i}];
        if (!el) return null;
        const host = el.closest('.fig-plate') || el.closest('div[style*="border"]') || el.parentElement;
        const r = host.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return null;
        return { x: Math.max(0, r.x - 12), y: Math.max(0, r.y - 12), width: r.width + 24, height: r.height + 24 };
      })()`);
      if (!rect) { console.log('skip', pid, i); continue; }
      const name = `${pid}-en-${i}.png`;
      const r = await send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
      manifest.push({ file: name, rect });
      console.log('saved', name);
    }
  }
  writeFileSync(join(OUT, 'manifest-en2.json'), JSON.stringify(manifest, null, 2));
  ws.close();
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
