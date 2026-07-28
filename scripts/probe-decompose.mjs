/* Probe why FigDecompose's dashed circle renders displaced from its (52,82) center. */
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
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
process.on('exit', () =>
  children.splice(0).forEach((c) => {
    try {
      spawnSync('taskkill', ['/F', '/T', '/PID', String(c.pid)], { stdio: 'ignore' });
    } catch {}
  })
);
async function main() {
  const b = spawn(
    BROWSER,
    ['--headless=new', '--remote-debugging-port=9339', `--user-data-dir=${join(process.env.TEMP || ROOT, 'probe-dec-profile')}`, '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank'],
    { stdio: 'ignore' }
  );
  children.push(b);
  let ok = false;
  for (let i = 0; i < 60 && !ok; i++) {
    try {
      ok = (await fetch(CDP + '/json/version')).ok;
    } catch {}
    if (!ok) await sleep(250);
  }
  const page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
  const ws = await new Promise((res, rej) => {
    const s = new WebSocket(page.webSocketDebuggerUrl);
    s.onopen = () => res(s);
    s.onerror = rej;
  });
  let id = 0;
  const pend = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) {
      pend.get(m.id)(m);
      pend.delete(m.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((res) => {
      const i = ++id;
      pend.set(i, res);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const evalJs = async (e) => {
    const r = await send('Runtime.evaluate', { expression: e, returnByValue: true });
    return r.result?.result?.value;
  };
  await send('Page.enable');
  await send('Page.navigate', { url: BASE });
  await sleep(6500);
  await evalJs('window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"manufacturing-copilot"}));');
  let count = 0;
  for (let k = 0; k < 40; k++) {
    await sleep(500);
    count = await evalJs(`document.querySelectorAll('.fig').length`);
    if (count > 0) break;
  }
  await sleep(1500);
  const probe = await evalJs(`(() => {
    const svg = document.querySelectorAll('.fig')[0];
    const circle = svg.querySelector('circle[r="28"]');
    const text = [...svg.querySelectorAll('text')][0];
    const g = circle.closest('g');
    const at = g.querySelector('animateTransform');
    return {
      circleBBox: (() => { const b = circle.getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height }; })(),
      circleClient: circle.getBoundingClientRect().toJSON(),
      textClient: text.getBoundingClientRect().toJSON(),
      svgClient: svg.getBoundingClientRect().toJSON(),
      gTransformAttr: g.getAttribute('transform'),
      animCenter: at ? { from: at.getAttribute('from'), to: at.getAttribute('to') } : null,
      circleCxCy: [circle.getAttribute('cx'), circle.getAttribute('cy')],
    };
  })()`);
  console.log(JSON.stringify(probe, null, 2));
  ws.close();
}
main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
