/**
 * Mobile-adaptation diagnostic capture: boots a temporary Vite dev server on
 * :7100, drives headless Edge via CDP at a phone viewport (390×844), and
 * screenshots the three scroll showcases mid-story plus each detail-page
 * live demo (poster → playing). Everything is torn down on exit.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9344';
const OUT = join(ROOT, 'validation-shots', 'mobile');
mkdirSync(OUT, { recursive: true });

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
  try { spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' }); } catch {}
}
function cleanup() { for (const c of children.splice(0)) killTree(c); }
process.on('exit', cleanup);
process.on('SIGINT', () => process.exit(130));
process.on('SIGTERM', () => process.exit(143));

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
    '--headless=new', '--remote-debugging-port=9344',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'mobile-dx-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=390,844', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);

  let devtools = false;
  for (let i = 0; i < 60 && !devtools; i++) {
    try { const r = await fetch(CDP + '/json/version'); devtools = r.ok; } catch {}
    if (!devtools) await sleep(250);
  }
  if (!devtools) throw new Error('CDP endpoint did not come up');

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
    if (r.result?.exceptionDetails) console.log('EVAL ERR:', JSON.stringify(r.result.exceptionDetails).slice(0, 300));
    return r.result?.result?.value;
  };
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 74 });
    writeFileSync(join(OUT, name + '.jpg'), Buffer.from(r.result.data, 'base64'));
    console.log('shot:', name);
  };
  /* Lenis-aware instant scroll (dev hook exposed by App.tsx) */
  const scrollToY = async (y) => {
    await evaluate(`(() => {
      const L = window.__lenis && window.__lenis.current;
      if (L) { L.scrollTo(${y}, { immediate: true, force: true }); }
      else { window.scrollTo({ top: ${y}, behavior: 'instant' }); }
      return true; })()`);
  };
  const scrollToSelectorAt = async (sel, frac) => {
    await evaluate(`(() => {
      const el = document.querySelector('${sel}');
      if (!el) return false;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const y = top + (el.offsetHeight - window.innerHeight) * ${frac};
      const L = window.__lenis && window.__lenis.current;
      if (L) { L.scrollTo(y, { immediate: true, force: true }); }
      else { window.scrollTo({ top: y, behavior: 'instant' }); }
      return true; })()`);
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Page.navigate', { url: BASE });
  await sleep(5000);

  // ---------- homepage: three scroll showcases mid-story ----------
  await shot('h0-hero');
  // copilot showcase track — first tall pinned section inside #live-demos
  await evaluate(`(() => { const el = document.getElementById('live-demos'); if (el) { const L = window.__lenis && window.__lenis.current; const y = el.getBoundingClientRect().top + window.scrollY; if (L) L.scrollTo(y, {immediate:true,force:true}); else window.scrollTo({top:y,behavior:'instant'}); } return true; })()`);
  await sleep(1600);
  await shot('h1-demos-enter');

  const tracks = await evaluate(`Array.from(document.querySelectorAll('#live-demos > div')).map((d) => d.style.height).join(',')`);
  console.log('showcase track heights:', tracks);

  // showcase tracks are the direct children of #live-demos with vh heights
  const nTracks = await evaluate(`document.querySelectorAll('#live-demos > div').length`);
  for (let i = 0; i < nTracks; i++) {
    const isTrack = await evaluate(`(() => { const d = document.querySelectorAll('#live-demos > div')[${i}]; return d && d.style.height.includes('vh'); })()`);
    if (!isTrack) continue;
    for (const frac of [0.35, 0.7]) {
      await evaluate(`(() => {
        const d = document.querySelectorAll('#live-demos > div')[${i}];
        const top = d.getBoundingClientRect().top + window.scrollY;
        const y = top + (d.offsetHeight - window.innerHeight) * ${frac};
        const L = window.__lenis && window.__lenis.current;
        if (L) { L.scrollTo(y, { immediate: true, force: true }); }
        else { window.scrollTo({ top: y, behavior: 'instant' }); }
        return true; })()`);
      await sleep(1800);
      await shot(`h-track${i}-p${Math.round(frac * 100)}`);
    }
  }

  // archive list
  await evaluate(`(() => { const el = document.getElementById('mediums'); if (!el) return false; const L = window.__lenis && window.__lenis.current; const y = el.getBoundingClientRect().top + window.scrollY - window.innerHeight; if (L) L.scrollTo(y, {immediate:true,force:true}); else window.scrollTo({top:y,behavior:'instant'}); return true; })()`);
  await sleep(1500);
  await shot('h9-archive');

  // ---------- detail pages: poster → live demo ----------
  for (const pid of ['manufacturing-copilot', 'briefing-agent', 'recruiting-platform']) {
    await scrollToY(0);
    await evaluate(`window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: '${pid}' }))`);
    await sleep(2600);
    await shot(`d-${pid}-hero`);
    // scroll to the demo facade
    await evaluate(`(() => { const el = document.getElementById('project-demo'); if (!el) return false; const y = el.getBoundingClientRect().top + window.scrollY - 24; const L = window.__lenis && window.__lenis.current; if (L) L.scrollTo(y, {immediate:true,force:true}); else window.scrollTo({top:y,behavior:'instant'}); return true; })()`);
    await sleep(1200);
    await shot(`d-${pid}-poster`);
    // activate the live demo
    await evaluate(`(() => { const b = document.querySelector('[data-demo-play]'); if (b) b.click(); return !!b; })()`);
    await sleep(2000);
    await shot(`d-${pid}-live-top`);
    // scroll inside the page a bit to see lower half of the demo
    await evaluate(`window.scrollBy({ top: Math.round(window.innerHeight * 0.75), behavior: 'instant' })`);
    await sleep(900);
    await shot(`d-${pid}-live-mid`);
    // interact: for recruiting, open a candidate profile drawer
    if (pid === 'recruiting-platform') {
      await evaluate(`(() => { const btns = Array.from(document.querySelectorAll('button')); const v = btns.find((b) => b.textContent && b.textContent.trim().startsWith('View Profile')); if (v) v.click(); return !!v; })()`);
      await sleep(1200);
      await shot(`d-${pid}-drawer`);
    }
    if (pid === 'briefing-agent') {
      // answer the first question's first option to fill the brief
      await evaluate(`(() => { const btns = Array.from(document.querySelectorAll('.brix-agent-scroll button')); if (btns[0]) btns[0].click(); return true; })()`);
      await sleep(900);
      await shot(`d-${pid}-answered`);
    }
  }

  ws.close();
  console.log('done');
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
