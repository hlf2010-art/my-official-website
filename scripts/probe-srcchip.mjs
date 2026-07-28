/** One-off probe: why is .briefing-srcchip still visible on the phone tier? */
import { spawn, spawnSync } from 'child_process';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9388';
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
  try { spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' }); } catch {}
}
process.on('exit', () => { for (const c of children.splice(0)) killTree(c); });

async function main() {
  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9388',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'probe-srcchip-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=390,844', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);
  let devtools = false;
  for (let i = 0; i < 60 && !devtools; i++) {
    try { const r = await fetch(CDP + '/json/version'); devtools = r.ok; } catch {}
    if (!devtools) await sleep(250);
  }
  let page;
  try {
    const r = await fetch(CDP + '/json/new?about:blank', { method: 'PUT' });
    page = await r.json();
  } catch {
    const list = await (await fetch(CDP + '/json/list')).json();
    page = list.find((t) => t.type === 'page');
  }
  const ws = await new Promise((res, rej) => {
    const s = new WebSocket(page.webSocketDebuggerUrl);
    s.onopen = () => res(s); s.onerror = rej;
  });
  let msgId = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) =>
    new Promise((res) => { const id = ++msgId; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) console.log('[EVAL ERR]', JSON.stringify(r.result.exceptionDetails).slice(0, 500));
    return r.result?.result?.value;
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(5000);

  /* scroll into the briefing showcase track (second vh child of #live-demos) */
  await evaluate(`(() => {
    const kids = Array.from(document.querySelectorAll('#live-demos > div')).filter((d) => d.style.height.includes('vh'));
    const d = kids[1];
    if (!d) return 'no-track';
    const top = d.getBoundingClientRect().top + window.scrollY;
    const y = top + (d.offsetHeight - window.innerHeight) * 0.7;
    const L = window.__lenis && window.__lenis.current;
    if (L) { L.scrollTo(y, { immediate: true, force: true }); }
    else { window.scrollTo({ top: y, behavior: 'instant' }); }
    return 'ok';
  })()`);
  await sleep(1800);

  const out = await evaluate(`(() => {
    const mm = matchMedia('(max-width:767px)').matches;
    const kids = Array.from(document.querySelectorAll('#live-demos > div')).filter((d) => d.style.height.includes('vh'));
    const rows = document.querySelectorAll('.briefing-outrow');
    const chip = document.querySelector('.briefing-srcchip');
    const outline = document.querySelector('.briefing-outline');
    let rowKids = null;
    if (rows[2]) rowKids = Array.from(rows[2].querySelectorAll('span')).map((s) => s.className || '(no-class)');
    let ruleText = null;
    for (const ss of Array.from(document.styleSheets)) {
      let rules; try { rules = ss.cssRules; } catch { continue; }
      for (const r of Array.from(rules)) {
        if (r.conditionText && r.conditionText.includes('767')) {
          for (const inner of Array.from(r.cssRules)) {
            if (inner.selectorText && inner.selectorText.includes('srcchip')) ruleText = inner.cssText;
          }
        }
      }
    }
    return {
      mm, vw: window.innerWidth,
      vhKids: kids.length,
      scrollY: Math.round(window.scrollY),
      rows: rows.length,
      chipFound: !!chip,
      chipDisplay: chip ? getComputedStyle(chip).display : null,
      outlineFound: !!outline,
      rowKids, ruleText,
    };
  })()`);
  console.log(JSON.stringify(out, null, 2));
  ws.close();
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
