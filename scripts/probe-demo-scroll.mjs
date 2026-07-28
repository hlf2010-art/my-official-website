/**
 * Probe: with the live demo ACTIVE on ProjectDetail, what actually moves
 * when the user scrolls?
 *   A) does the demo frame itself translate (residual parallax bug), or
 *   B) does the wheel scroll the demo's inner panes instead of the page?
 * Boots a temporary Vite dev server (or reuses one on :7100), drives
 * headless Edge via CDP. Tears everything down on exit.
 */
import { spawn, spawnSync } from 'child_process';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
/* default: local dev server on :7100 (booted if absent). Set PROBE_BASE to
   point at production — server boot is skipped and Lenis is handled without
   the dev-only __lenis hook. */
const BASE = process.env.PROBE_BASE || 'http://localhost:7100/';
const LOCAL = !process.env.PROBE_BASE;
const CDP = 'http://127.0.0.1:9337';

const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
];
const BROWSER = EDGE_CANDIDATES.find((p) => existsSync(p));
if (!BROWSER) { console.error('No Edge/Chrome found.'); process.exit(1); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(child) {
  if (!child || !child.pid) return;
  try {
    if (process.platform === 'win32') spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' });
    else process.kill(-child.pid, 'SIGKILL');
  } catch {}
}
function cleanup() { for (const c of children.splice(0)) killTree(c); }
process.on('exit', cleanup);
process.on('SIGINT', () => process.exit(130));
process.on('SIGTERM', () => process.exit(143));

async function serverUp() {
  try { const r = await fetch(BASE, { signal: AbortSignal.timeout(1500) }); return r.ok; } catch { return false; }
}

async function main() {
  if (LOCAL && !(await serverUp())) {
    const vite = spawn(process.execPath, [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
    children.push(vite);
    let up = false;
    for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = await serverUp(); }
    if (!up) throw new Error('Vite dev server did not start');
  }

  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9337',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'probe-demo-scroll-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);

  let devtools = false;
  for (let i = 0; i < 60 && !devtools; i++) {
    try { const r = await fetch(CDP + '/json/version'); devtools = r.ok; } catch {}
    if (!devtools) await sleep(250);
  }
  if (!devtools) throw new Error('CDP endpoint did not come up');

  let page;
  try { page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json(); }
  catch { page = (await (await fetch(CDP + '/json/list')).json()).find((t) => t.type === 'page'); }
  if (!page) throw new Error('no CDP page target');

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
  const send = (method, params = {}) => new Promise((res) => { const id = ++msgId; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (r.result?.exceptionDetails) return { __error: r.result.exceptionDetails.text };
    return r.result?.result?.value;
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await sleep(6000);

  await evalJs('window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"manufacturing-copilot"}));');
  await sleep(2500);

  // activate the live demo (retry — the detail view mounts asynchronously)
  let played = false;
  for (let i = 0; i < 20 && !played; i++) {
    played = await evalJs(`(() => { const b = document.querySelector('[data-demo-play]'); if (b) { b.click(); return true; } return false; })()`);
    if (!played) await sleep(500);
  }
  if (!played) throw new Error('play button not found');
  await sleep(2000);

  const snapshot = await evalJs(`(() => {
    const facade = document.getElementById('project-demo');
    const poster = facade?.firstElementChild;
    const demo = facade ? [...facade.children].find((c) => c !== poster) : null;
    const wb = document.querySelector('.copilot-wb');
    const chat = document.querySelector('.copilot-agent-scroll');
    const docTop = (el) => el ? el.getBoundingClientRect().top + window.scrollY : null;
    return {
      scrollY: window.scrollY,
      facadeTransform: facade ? getComputedStyle(facade).transform : null,
      posterTransform: poster ? getComputedStyle(poster).transform : null,
      posterOpacity: poster ? getComputedStyle(poster).opacity : null,
      facadeDocTop: docTop(facade),
      wbScrollable: wb ? wb.scrollHeight > wb.clientHeight + 4 : null,
      wbScrollTop: wb?.scrollTop ?? null,
      chatScrollable: chat ? chat.scrollHeight > chat.clientHeight + 4 : null,
      chatScrollTop: chat?.scrollTop ?? null,
    };
  })()`);
  console.log('A) after activation, before page scroll:', JSON.stringify(snapshot, null, 1));

  // native page scroll — does the facade's document position stay constant?
  await evalJs('window.scrollTo({ top: 600, behavior: "instant" }); window.dispatchEvent(new Event("scroll"));');
  await sleep(800);
  const after = await evalJs(`(() => {
    const facade = document.getElementById('project-demo');
    return { scrollY: window.scrollY, facadeDocTop: facade.getBoundingClientRect().top + window.scrollY,
      facadeTransform: getComputedStyle(facade).transform };
  })()`);
  console.log('B) after native scrollTo(600):', JSON.stringify(after, null, 1));

  // simulated wheel over the demo center — who consumes the delta?
  const geo = await evalJs(`(() => { const f = document.getElementById('project-demo').getBoundingClientRect();
    return { x: f.left + f.width * 0.3, y: f.top + f.height * 0.5 }; })()`);
  const before = await evalJs(`(() => ({ y: window.scrollY,
    wb: document.querySelector('.copilot-wb')?.scrollTop ?? -1,
    chat: document.querySelector('.copilot-agent-scroll')?.scrollTop ?? -1 }))()`);
  for (let i = 0; i < 6; i++) {
    await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: geo.x, y: geo.y, deltaX: 0, deltaY: 240 });
    await sleep(120);
  }
  await sleep(800);
  const afterWheel = await evalJs(`(() => ({ y: window.scrollY,
    wb: document.querySelector('.copilot-wb')?.scrollTop ?? -1,
    chat: document.querySelector('.copilot-agent-scroll')?.scrollTop ?? -1 }))()`);
  console.log('C) wheel over demo (x=' + Math.round(geo.x) + ', y=' + Math.round(geo.y) + '): before=' + JSON.stringify(before) + ' after=' + JSON.stringify(afterWheel));
  console.log(afterWheel.y > before.y ? 'PASS — empty panes no longer trap the wheel: page scrolled'
    : 'FAIL — wheel still swallowed over the demo');

  /* D) with a live conversation (workbench overflowed), the inner pane must
        scroll first, then hand the gesture back to the page at its limit.
        Re-assert the scroll position until it HOLDS ACROSS A SLEEP: Lenis
        keeps animating toward its own virtual target and pulls raw scrollTo
        jumps back over the next frames (no __lenis hook in prod). */
  let positioned = false;
  for (let i = 0; i < 16 && !positioned; i++) {
    await evalJs(`(() => {
      const f = document.getElementById('project-demo');
      const y = f.getBoundingClientRect().top + window.scrollY - 100;
      const lenis = window.__lenis?.current;
      if (lenis) { lenis.scrollTo(y, { immediate: true, force: true }); return; }
      window.scrollTo({ top: y, behavior: 'instant' });
      window.dispatchEvent(new Event('scroll'));
    })()`);
    await sleep(500);
    positioned = await evalJs(`Math.abs(document.getElementById('project-demo').getBoundingClientRect().top - 100) < 6`);
  }
  console.log('D) facade positioned after re-assert:', positioned);
  const solveClicked = await evalJs(`(() => {
    const b = [...document.querySelectorAll('.copilot-wb button')].find((x) => x.textContent.includes('去解決'));
    if (b) { b.click(); return true; } return false;
  })()`);
  if (!solveClicked) throw new Error('去解決 button not found');
  await sleep(9000); // thinking pipeline (~2.5s) + typing + workbench artifacts

  const wbGeo = await evalJs(`(() => { const w = document.querySelector('.copilot-wb').getBoundingClientRect();
    return { x: w.left + w.width * 0.5, y: w.top + w.height * 0.5 }; })()`);
  const dBefore = await evalJs(`(() => ({ y: window.scrollY,
    wb: document.querySelector('.copilot-wb')?.scrollTop ?? -1,
    wbMax: (() => { const w = document.querySelector('.copilot-wb'); return w ? w.scrollHeight - w.clientHeight : -1; })() }))()`);
  console.log('D) workbench after solve: ' + JSON.stringify(dBefore) + ' wheel at x=' + Math.round(wbGeo.x) + ', y=' + Math.round(wbGeo.y));
  if (dBefore.wbMax <= 4) { console.log('note: workbench did not overflow — inner-first phase not testable, checking handoff only'); }

  for (let i = 0; i < 14; i++) {
    await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: wbGeo.x, y: wbGeo.y, deltaX: 0, deltaY: 240 });
    await sleep(140);
  }
  await sleep(1000);
  const dAfter = await evalJs(`(() => ({ y: window.scrollY,
    wb: document.querySelector('.copilot-wb')?.scrollTop ?? -1 }))()`);
  console.log('D) after sustained wheel over workbench: ' + JSON.stringify(dAfter));
  const innerFirst = dBefore.wbMax <= 4 || dAfter.wb > dBefore.wb;
  const handedBack = dAfter.y > dBefore.y;
  console.log((innerFirst ? 'PASS — inner pane scrolled first' : 'FAIL — inner pane never scrolled') + '; ' +
    (handedBack ? 'PASS — page took over at the pane limit' : 'FAIL — page never received the gesture'));

  console.log('probe complete');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => process.exit(0));
