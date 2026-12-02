/** Verify the collapse-pill clearance fixes: for each detail demo, measure
 *  the geometry between the floating "收起演示" pill and the window-bar
 *  element it used to cover, at 1440 / 768 / 390. Overlap must be 0.
 *  Also captures a screenshot of each state for visual review.
 *  Everything torn down on exit. */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9466';
const OUT = join(ROOT, 'validation-shots', 'tablet');
const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(child) {
  if (!child || !child.pid) return;
  try { spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' }); } catch {}
}
process.on('exit', () => { for (const c of children.splice(0)) killTree(c); });
process.on('SIGINT', () => process.exit(130));

async function serverUp() {
  try { const r = await fetch(BASE, { signal: AbortSignal.timeout(1500) }); return r.ok; }
  catch { return false; }
}
async function ensureServer() {
  if (await serverUp()) return;
  console.log('server down — (re)starting vite');
  const vite = spawn(process.execPath,
    [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'],
    { cwd: ROOT, stdio: ['pipe', 'ignore', 'ignore'] });
  children.push(vite);
  let up = false;
  for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = await serverUp(); }
  if (!up) throw new Error('vite did not start');
}

/* pill vs target overlap; also reports whether the target stays inside its bar */
const MEASURE = (sel) => `(() => {
  const pill = Array.from(document.querySelectorAll('button')).find((b) => b.textContent && b.textContent.includes('收起演示'));
  const t = document.querySelector('${sel}');
  const r = (el) => { if (!el) return null; const x = el.getBoundingClientRect();
    return { l: Math.round(x.left), r: Math.round(x.right), t: Math.round(x.top), b: Math.round(x.bottom), w: Math.round(x.width) }; };
  const p = r(pill), tr = r(t);
  return { vw: window.innerWidth, pill: p, target: tr,
    display: t ? getComputedStyle(t).display : 'MISSING',
    overlapX: p && tr ? Math.max(0, Math.min(p.r, tr.r) - Math.max(p.l, tr.l)) : null,
    overlapY: p && tr ? Math.max(0, Math.min(p.b, tr.b) - Math.max(p.t, tr.t)) : null };
})()`;

const CHECKS = [
  // [projectId, width, height, targetSelector, tag]
  ['briefing-agent', 1440, 900, '.brix-persona-zone', 'brix-1440'],
  ['briefing-agent', 768, 1024, '.brix-persona-zone', 'brix-768'],
  ['briefing-agent', 390, 844, '.brix-persona-zone', 'brix-390'],
  ['recruiting-platform', 768, 1024, '.recruit-viewtoggle', 'recruit-768'],
  ['recruiting-platform', 390, 844, '.recruit-viewtoggle', 'recruit-390'],
  ['manufacturing-copilot', 1024, 768, '.copilot-systime', 'copilot-1024'],
  ['manufacturing-copilot', 768, 1024, '.copilot-brand', 'copilot-768'],
  ['manufacturing-copilot', 390, 844, '.copilot-brand', 'copilot-390'],
];

async function main() {
  await ensureServer();
  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9466',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'tablet-verify-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=1500,1000', 'about:blank',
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
    if (r.result?.exceptionDetails) console.log('[EVAL ERR]', JSON.stringify(r.result.exceptionDetails).slice(0, 400));
    return r.result?.result?.value;
  };
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 74 });
    writeFileSync(join(OUT, name + '.jpg'), Buffer.from(r.result.data, 'base64'));
  };
  const openDetail = async (pid) => {
    await send('Page.navigate', { url: BASE });
    for (let i = 0; i < 40; i++) {
      if (await evaluate(`!!document.querySelector('#live-demos')`)) break;
      await sleep(500);
    }
    let opened = false;
    for (let i = 0; i < 40 && !opened; i++) {
      if (i % 4 === 0) await evaluate(`window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: '${pid}' }))`);
      await sleep(500);
      opened = await evaluate(`!!document.querySelector('#project-demo [data-demo-play]')`);
    }
    if (!opened) throw new Error('detail never mounted: ' + pid);
    await sleep(600);
    await evaluate(`(() => { const b = document.querySelector('[data-demo-play]'); if (b) b.click(); return !!b; })()`);
    await sleep(2400);
    /* pin the demo's window bar into view */
    await evaluate(`(() => { const el = document.getElementById('project-demo');
      const y = el ? el.getBoundingClientRect().top + window.scrollY - 8 : 0;
      window.scrollTo({ top: y, behavior: 'instant' }); return true; })()`);
    await sleep(700);
  };

  await send('Page.enable');
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });

  let fail = 0;
  for (const [pid, w, h, sel, tag] of CHECKS) {
    await ensureServer();
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: w >= 1024 ? 1 : 2, mobile: w < 500 });
    await openDetail(pid);
    const m = await evaluate(MEASURE(sel));
    const bad = (m.overlapX ?? 0) > 0 && (m.overlapY ?? 0) > 0;
    if (bad) fail++;
    console.log(`${bad ? 'FAIL' : 'ok  '} ${tag}:`, JSON.stringify(m));
    await shot(`vf-${tag}`);
  }
  console.log(fail === 0 ? 'ALL CLEAR — zero overlaps' : `${fail} OVERLAP(S) REMAIN`);
  ws.close();
  process.exit(fail === 0 ? 0 : 1);
}
main().catch((e) => { console.error(e); process.exit(1); });
