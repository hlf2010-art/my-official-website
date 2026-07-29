/* one-off: measure text-column vs figure-plate right edges on a detail page */
import { spawn, spawnSync } from 'child_process';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.MEASURE_BASE || 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9340';
const PID = process.argv[2] || 'ai-short-drama';

const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(child) {
  if (!child || !child.pid) return;
  try { spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' }); } catch {}
}
process.on('exit', () => children.splice(0).forEach(killTree));

async function main() {
  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9340',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'measure-text-profile')}`,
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
  await sleep(4500);
  await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"${PID}"}));`);
  await sleep(3500);

  const rows = await evalJs(`(() => {
    const secs = [...document.querySelectorAll('[id^="pd-sec-"]')];
    return secs.map((sec) => {
      const plate = sec.querySelector('.fig-plate');
      const paras = [...sec.querySelectorAll('p')].filter((p) => !p.closest('.fig-plate'));
      const stmt = paras[0];
      const body = paras[paras.length - 1];
      const r = (el) => el ? Math.round(el.getBoundingClientRect().right) : null;
      return { id: sec.id, plateRight: r(plate), stmtRight: r(stmt), bodyRight: r(body) };
    }).filter((x) => x.plateRight || x.bodyRight);
  })()`);
  console.table(rows);
  for (const x of rows) {
    if (x.plateRight && x.bodyRight) {
      const d = x.plateRight - x.bodyRight;
      console.log(x.id, 'plate-body right-edge delta:', d, 'px', Math.abs(d) > 2 ? '<<< MISALIGNED' : 'ok');
    }
  }
  children.splice(0).forEach(killTree);
  process.exit(0);
}
main();
