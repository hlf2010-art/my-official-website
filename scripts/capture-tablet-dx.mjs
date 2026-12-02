/**
 * Tablet-breakpoint verification capture (768×1024 portrait + 1024×768
 * landscape): homepage scroll showcases mid-story and each detail-page live
 * demo. Mirrors the mobile scripts but targets the untested 768–1024 band.
 * Everything is torn down on exit.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync, rmSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9411';
const OUT = join(ROOT, 'validation-shots', 'tablet');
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
process.on('exit', () => { for (const c of children.splice(0)) killTree(c); });
process.on('SIGINT', () => process.exit(130));
process.on('SIGTERM', () => process.exit(143));

/* fresh profile each run — the reused mobile profiles once served a stale
   module and produced screenshots that did not match the live code */
const PROFILE = join(process.env.TEMP || ROOT, 'tablet-dx-profile');
try { rmSync(PROFILE, { recursive: true, force: true }); } catch {}

async function serverUp() {
  try { const r = await fetch(BASE, { signal: AbortSignal.timeout(1500) }); return r.ok; }
  catch { return false; }
}

/* the spawned vite process has been dying a few minutes into long runs on
   this machine — keep its stdin held open (EOF can read as an exit signal)
   and re-check liveness between passes */
async function ensureServer() {
  if (await serverUp()) return;
  console.log('server down — (re)starting vite');
  const vite = spawn(process.execPath,
    [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'],
    { cwd: ROOT, stdio: ['pipe', 'ignore', 'ignore'] });
  children.push(vite);
  let up = false;
  for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = await serverUp(); }
  if (!up) throw new Error('Vite dev server did not start');
  console.log('vite up on :7100');
}

async function main() {
  await ensureServer();

  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9411',
    `--user-data-dir=${PROFILE}`,
    '--disable-gpu', '--no-first-run', '--window-size=1024,1366', 'about:blank',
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
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });

  /* ================= pass 1: 768×1024 portrait ================= */
  await send('Emulation.setDeviceMetricsOverride', { width: 768, height: 1024, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(5200);

  const nTracks = await evaluate(`Array.from(document.querySelectorAll('#live-demos > div')).filter((d) => d.style.height.includes('vh')).length`);
  console.log('portrait vh tracks:', nTracks);
  for (let i = 0; i < nTracks; i++) {
    if (i === 3) continue; // 4th track is the short section intro pin
    for (const frac of [0.35, 0.7]) {
      await evaluate(`(() => {
        const d = Array.from(document.querySelectorAll('#live-demos > div')).filter((x) => x.style.height.includes('vh'))[${i}];
        if (!d) return false;
        const top = d.getBoundingClientRect().top + window.scrollY;
        const y = top + (d.offsetHeight - window.innerHeight) * ${frac};
        const L = window.__lenis && window.__lenis.current;
        if (L) { L.scrollTo(y, { immediate: true, force: true }); }
        else { window.scrollTo({ top: y, behavior: 'instant' }); }
        return true; })()`);
      await sleep(1800);
      await shot(`tp-track${i}-p${Math.round(frac * 100)}`);
    }
  }

  // detail pages, portrait
  for (const pid of ['recruiting-platform', 'briefing-agent', 'manufacturing-copilot']) {
    await ensureServer();
    await send('Page.navigate', { url: BASE });
    for (let i = 0; i < 40; i++) {
      const ready = await evaluate(`!!document.querySelector('#live-demos')`);
      if (ready) break;
      await sleep(500);
    }
    let opened = false;
    for (let i = 0; i < 40 && !opened; i++) {
      if (i % 4 === 0) await evaluate(`window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: '${pid}' }))`);
      await sleep(500);
      opened = await evaluate(`!!document.querySelector('#project-demo [data-demo-play]')`);
    }
    if (!opened) { console.log('WARN: detail never mounted for', pid); continue; }
    await sleep(600);
    await evaluate(`(() => { const el = document.getElementById('project-demo'); const y = el ? el.getBoundingClientRect().top + window.scrollY - 20 : 0; window.scrollTo({ top: y, behavior: 'instant' }); return true; })()`);
    await sleep(900);
    await shot(`tp-${pid}-poster`);
    await evaluate(`(() => { const b = document.querySelector('[data-demo-play]'); if (b) b.click(); return !!b; })()`);
    await sleep(2200);
    await shot(`tp-${pid}-live-1`);
    await evaluate(`window.scrollBy({ top: Math.round(window.innerHeight * 0.8), behavior: 'instant' })`);
    await sleep(800);
    await shot(`tp-${pid}-live-2`);
    await evaluate(`window.scrollBy({ top: Math.round(window.innerHeight * 0.8), behavior: 'instant' })`);
    await sleep(800);
    await shot(`tp-${pid}-live-3`);
    if (pid === 'recruiting-platform') {
      await evaluate(`(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => x.textContent && x.textContent.trim().startsWith('View Profile')); if (b) b.click(); return !!b; })()`);
      await sleep(1200);
      await shot(`tp-${pid}-drawer`);
    }
    if (pid === 'briefing-agent') {
      await evaluate(`(() => {
        const clicks = [];
        document.querySelectorAll('.brix-agent-scroll button').forEach((b) => clicks.push(b));
        clicks.forEach((b, i) => setTimeout(() => b.click(), i * 120));
        return clicks.length; })()`);
      await sleep(2500);
      await shot(`tp-${pid}-answered`);
    }
  }

  /* ================= pass 2: 1024×768 landscape ================= */
  await ensureServer();
  await send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 768, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(5200);
  for (let i = 0; i < nTracks; i++) {
    if (i === 3) continue;
    await evaluate(`(() => {
      const d = Array.from(document.querySelectorAll('#live-demos > div')).filter((x) => x.style.height.includes('vh'))[${i}];
      if (!d) return false;
      const top = d.getBoundingClientRect().top + window.scrollY;
      const y = top + (d.offsetHeight - window.innerHeight) * 0.55;
      const L = window.__lenis && window.__lenis.current;
      if (L) { L.scrollTo(y, { immediate: true, force: true }); }
      else { window.scrollTo({ top: y, behavior: 'instant' }); }
      return true; })()`);
    await sleep(1800);
    await shot(`tl-track${i}-p55`);
  }
  // one detail-page spot check in landscape
  await ensureServer();
  await send('Page.navigate', { url: BASE });
  for (let i = 0; i < 40; i++) {
    const ready = await evaluate(`!!document.querySelector('#live-demos')`);
    if (ready) break;
    await sleep(500);
  }
  let openedL = false;
  for (let i = 0; i < 40 && !openedL; i++) {
    if (i % 4 === 0) await evaluate(`window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: 'recruiting-platform' }))`);
    await sleep(500);
    openedL = await evaluate(`!!document.querySelector('#project-demo [data-demo-play]')`);
  }
  if (openedL) {
    await sleep(600);
    await evaluate(`(() => { const el = document.getElementById('project-demo'); const y = el ? el.getBoundingClientRect().top + window.scrollY - 20 : 0; window.scrollTo({ top: y, behavior: 'instant' }); return true; })()`);
    await sleep(900);
    await evaluate(`(() => { const b = document.querySelector('[data-demo-play]'); if (b) b.click(); return !!b; })()`);
    await sleep(2200);
    await shot('tl-recruiting-platform-live');
  }

  ws.close();
  console.log('done');
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
