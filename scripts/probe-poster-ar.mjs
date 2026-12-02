/** Measure each demo poster's StageFrame geometry on its detail page. */
import { spawn, spawnSync } from 'child_process';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9339';
const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
process.on('exit', () => { for (const c of children.splice(0)) { try { spawnSync('taskkill', ['/F', '/T', '/PID', String(c.pid)], { stdio: 'ignore' }); } catch {} } });

const PROJECTS = ['manufacturing-copilot', 'recruiting-platform', 'briefing-agent', 'ai-short-drama'];

async function main() {
  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9339',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'probe-posters-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=1920,1080', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);
  let ok = false;
  for (let i = 0; i < 60 && !ok; i++) { try { ok = (await fetch(CDP + '/json/version')).ok; } catch {} if (!ok) await sleep(250); }
  let page;
  try { page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json(); }
  catch { page = (await (await fetch(CDP + '/json/list')).json()).find((t) => t.type === 'page'); }
  const ws = await new Promise((res, rej) => { const s = new WebSocket(page.webSocketDebuggerUrl); s.onopen = () => res(s); s.onerror = rej; });
  let id = 0; const pending = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const evalJs = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.result?.value;

  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  for (let i = 0; i < 60; i++) { if (await evalJs(`!document.querySelector('.loader-root')`)) break; await sleep(500); }

  for (const pid of PROJECTS) {
    let opened = false;
    for (let i = 0; i < 40 && !opened; i++) {
      await evalJs(`window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: '${pid}' }))`);
      await sleep(700);
      opened = await evalJs(`!!document.querySelector('#project-demo')`);
    }
    await sleep(1500);
    const m = await evalJs(`(() => {
      const stage = document.querySelector('#project-demo [data-stage-frame]');
      if (!stage) return null;
      const r = stage.getBoundingClientRect();
      const designW = +stage.getAttribute('data-stage-frame');
      const scale = r.width / designW;
      return { renderedW: Math.round(r.width), renderedH: Math.round(r.height), designW, designH: Math.round(r.height / scale), ar: +(r.width / r.height).toFixed(3) };
    })()`);
    console.log(pid.padEnd(24), JSON.stringify(m));
    /* back home */
    await evalJs(`window.dispatchEvent(new CustomEvent('linfeng-scroll-section', { detail: 'works' }))`);
    await sleep(1200);
  }
  ws.close();
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
