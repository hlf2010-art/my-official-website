/**
 * Measures DeckBuddy board finale fit: scrolls the briefing showcase track to
 * storyP=1, then reports the board height, decision-zone client/scroll height,
 * and whether the export bar spills past the zone or the board's bottom edge.
 * Reuses a dev server on :7100 if one is running, else boots a temporary Vite.
 */
import { spawn, spawnSync } from 'child_process';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9333';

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
process.on('exit', () => { for (const c of children.splice(0)) killTree(c); });

async function serverUp() {
  try { return (await fetch(BASE, { signal: AbortSignal.timeout(1500) })).ok; } catch { return false; }
}

async function main() {
  if (!(await serverUp())) {
    const vite = spawn(process.execPath, [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
    children.push(vite);
    let up = false;
    for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = await serverUp(); }
    if (!up) throw new Error('Vite did not start');
  }
  const browser = spawn(BROWSER, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${join(process.env.TEMP || ROOT, 'measure-briefing-profile')}`, '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });
  children.push(browser);
  let devtools = false;
  for (let i = 0; i < 60 && !devtools; i++) { try { devtools = (await fetch(CDP + '/json/version')).ok; } catch {} if (!devtools) await sleep(250); }
  if (!devtools) throw new Error('CDP did not come up');

  let page;
  try { page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json(); }
  catch { page = (await (await fetch(CDP + '/json/list')).json()).find((t) => t.type === 'page'); }
  const ws = await new Promise((res, rej) => { const s = new WebSocket(page.webSocketDebuggerUrl); s.onopen = () => res(s); s.onerror = rej; });
  let msgId = 0; const pending = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params = {}) => new Promise((res) => { const id = ++msgId; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  const evalJs = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await sleep(6000);

  const MEASURE_AT_FINALE = `(async () => {
    try {
    const frames = [...document.querySelectorAll('#live-demos [data-stage-frame]')];
    const frame = frames[1];
    if (!frame) return { error: 'no frame' };
    /* find the briefing track: climb to the sticky container's parent track */
    let track = frame;
    while (track && !(track.style.height && track.style.height.endsWith('vh'))) track = track.parentElement;
    if (!track) return { error: 'no track' };
    const vh = window.innerHeight;
    const trackTop = track.getBoundingClientRect().top + window.scrollY;
    const scrollable = track.offsetHeight - vh;
    /* storyP hits 1 at progress 0.85; scroll a touch past to settle */
    window.scrollTo(0, trackTop + scrollable * 0.88);
    document.documentElement.scrollTop = trackTop + scrollable * 0.88;
    await new Promise((r) => setTimeout(r, 2500));
    const board = frame.firstElementChild;
    const boardRect = board.getBoundingClientRect();
    /* decision zone = last fixed-height block inside main stage column */
    const bars = [...board.querySelectorAll('div')].filter((d) => d.textContent.includes('初稿已就绪'));
    const exportBar = bars[bars.length - 1];
    const er = exportBar ? exportBar.getBoundingClientRect() : null;
    /* zone = exportBar's parent; check clipping */
    const zone = exportBar ? exportBar.parentElement : null;
    /* layout anatomy: where does the zone's height go? */
    const panel = zone ? zone.querySelector('[class]') : null;
    const opts = zone ? [...zone.querySelectorAll('.briefing-options > div')].map((d) => {
      const r = d.getBoundingClientRect();
      return { top: Math.round(r.top), h: Math.round(r.height), w: Math.round(r.width) };
    }) : null;
    const panelEl = zone ? zone.firstElementChild : null;
    const pr = panelEl ? panelEl.getBoundingClientRect() : null;
    const er2 = er;
    return {
      canvas: frame.dataset.stageFrame,
      boardW: Math.round(boardRect.width), boardH: Math.round(boardRect.height),
      boardBottom: Math.round(boardRect.bottom),
      exportBottom: er ? Math.round(er.bottom) : null,
      spillPastBoard: er ? Math.round(er.bottom - boardRect.bottom) : null,
      zoneClientH: zone ? zone.clientHeight : null,
      zoneScrollH: zone ? zone.scrollHeight : null,
      panelTop: pr ? Math.round(pr.top) : null,
      panelH: pr ? Math.round(pr.height) : null,
      optionCards: opts,
      exportH: er2 ? Math.round(er2.height) : null,
      exportVisible: er ? (er.height > 0 && er.bottom <= boardRect.bottom + 0.5) : false,
    };
    } catch (e) { return { error: String(e && e.message || e) }; }
  })()`;

  const desktop = await evalJs(MEASURE_AT_FINALE);
  console.log('desktop 1440×900:', JSON.stringify(desktop, null, 1));

  await send('Emulation.setDeviceMetricsOverride', { width: 414, height: 900, deviceScaleFactor: 1, mobile: true });
  await sleep(1200);
  const mobile = await evalJs(MEASURE_AT_FINALE);
  console.log('mobile 414×900:', JSON.stringify(mobile, null, 1));
  process.exit(0);
}
main().catch((e) => { console.error(e.message || e); process.exit(1); });
