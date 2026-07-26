/* Probe: inspect the live DOM of the carousel figure to find why rotated
 * card groups don't render at their rotated positions. */
import { spawn, spawnSync } from 'child_process';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9335';
const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];
const BROWSER = EDGE_CANDIDATES.find((p) => existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(child) {
  if (!child || !child.pid) return;
  try {
    spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' });
  } catch {}
}
process.on('exit', () => children.splice(0).forEach(killTree));

async function main() {
  const browser = spawn(
    BROWSER,
    ['--headless=new', '--remote-debugging-port=9335', `--user-data-dir=${join(process.env.TEMP || ROOT, 'probe-fig-profile')}`, '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank'],
    { stdio: 'ignore' }
  );
  children.push(browser);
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
  await send('Page.navigate', { url: BASE });
  await sleep(6000);
  await evalJs('window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"briefing-agent"}));');
  await sleep(2500);
  await evalJs('window.scrollTo({top:1200,behavior:"instant"}); window.dispatchEvent(new Event("scroll"));');
  await sleep(2000);

  const probe = await evalJs(`(() => {
    const figs = [...document.querySelectorAll('.fig')];
    const report = { figCount: figs.length, animateTransform: document.querySelectorAll('animateTransform').length };
    /* find the carousel figure: the one with 4 rotate groups */
    const out = [];
    for (const f of figs) {
      const gs = [...f.querySelectorAll('g')].filter((g) => g.getAttribute('transform'));
      if (gs.length >= 4) {
        report.carousel = {
          rotateGroups: gs.map((g) => g.getAttribute('transform')),
          rects: gs.map((g) => {
            const r = g.querySelector('rect');
            const bb = r ? r.getBoundingClientRect() : null;
            return bb ? { x: Math.round(bb.x), y: Math.round(bb.y), w: Math.round(bb.width) } : null;
          }),
          groupCount: f.querySelectorAll('g').length,
        };
      }
      out.push({ gWithTransform: gs.length });
    }
    report.perFig = out;
    return report;
  })()`);
  console.log(JSON.stringify(probe, null, 2));
  ws.close();
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
