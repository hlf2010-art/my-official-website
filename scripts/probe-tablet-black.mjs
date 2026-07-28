/** Probe: why are tablet-portrait showcase tracks 1/2 black?
 *  Usage: node probe-tablet-black.mjs [width] [height] [trackIndex] [frac] [outName] */
import { spawn, spawnSync } from 'child_process';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9422';
const VW = Number(process.argv[2] || 768);
const VH = Number(process.argv[3] || 1024);
const TRACK = Number(process.argv[4] ?? 1);
const FRAC = Number(process.argv[5] ?? 0.7);
const OUTNAME = process.argv[6] || 'probe-track1-p70';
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

async function serverUp() {
  try { const r = await fetch(BASE, { signal: AbortSignal.timeout(1500) }); return r.ok; }
  catch { return false; }
}

async function main() {
  if (await serverUp()) {
    console.log('reusing dev server on :7100');
  } else {
    const vite = spawn(process.execPath,
      [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'],
      { cwd: ROOT, stdio: 'ignore' });
    children.push(vite);
    let up = false;
    for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = await serverUp(); }
    if (!up) throw new Error('Vite dev server did not start');
    console.log('vite up on :7100');
  }
  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9422',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'tablet-probe-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=1024,1366', 'about:blank',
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
  await send('Emulation.setDeviceMetricsOverride', { width: VW, height: VH, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Page.navigate', { url: BASE });
  await sleep(5200);

  const tracks = await evaluate(`Array.from(document.querySelectorAll('#live-demos > div')).filter((d) => d.style.height.includes('vh')).map((d) => ({
    h: d.style.height, offH: d.offsetHeight,
    top: Math.round(d.getBoundingClientRect().top + window.scrollY),
  }))`);
  console.log('tracks:', JSON.stringify(tracks));

  // scroll to track1 p70 exactly like the capture script
  await evaluate(`(() => {
    const d = Array.from(document.querySelectorAll('#live-demos > div')).filter((x) => x.style.height.includes('vh'))[${TRACK}];
    const top = d.getBoundingClientRect().top + window.scrollY;
    const y = top + (d.offsetHeight - window.innerHeight) * ${FRAC};
    const L = window.__lenis && window.__lenis.current;
    if (L) { L.scrollTo(y, { immediate: true, force: true }); }
    else { window.scrollTo({ top: y, behavior: 'instant' }); }
    return y; })()`);
  await sleep(1800);

  const state = await evaluate(`(() => {
    const cx = Math.round(window.innerWidth / 2), cy = Math.round(window.innerHeight / 2);
    const at = document.elementFromPoint(cx, cy);
    const chain = [];
    let n = at;
    while (n && chain.length < 6) { chain.push(n.tagName + (n.className && typeof n.className === 'string' ? '.' + n.className.split(' ').slice(0,2).join('.') : '')); n = n.parentElement; }
    const st = document.querySelectorAll('[data-stage-frame]');
    const stages = Array.from(st).map((s) => {
      const inner = s.firstElementChild;
      const board = inner && inner.firstElementChild;
      const cs = board ? getComputedStyle(board) : null;
      return {
        w: s.getAttribute('data-stage-frame'),
        rect: (() => { const r = s.getBoundingClientRect(); return { t: Math.round(r.top), h: Math.round(r.height) }; })(),
        innerTransform: inner ? inner.style.transform : null,
        boardOpacity: cs ? cs.opacity : null,
        boardTransform: cs ? cs.transform : null,
        boardH: board ? board.offsetHeight : null,
      };
    });
    return {
      scrollY: Math.round(window.scrollY), innerH: window.innerHeight,
      docH: document.documentElement.scrollHeight,
      centerChain: chain, stages,
      bodyBg: getComputedStyle(document.body).backgroundColor,
    };
  })()`);
  console.log(JSON.stringify(state, null, 2));
  /* capture what the viewport actually shows right now */
  const shotBuf = await send('Page.captureScreenshot', { format: 'jpeg', quality: 74 });
  const { writeFileSync } = await import('fs');
  writeFileSync(join(ROOT, 'validation-shots', 'tablet', OUTNAME + '.jpg'), Buffer.from(shotBuf.result.data, 'base64'));
  console.log('shot:', OUTNAME);
  ws.close();
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
