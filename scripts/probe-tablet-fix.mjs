/** Diagnostic probe for tablet-band defects found in validation shots:
 *  A. collapse pill ("收起演示") vs BriefingInteractive persona toggle — measure
 *     the geometry at 1440 / 768 / 390 to see exactly where they overlap.
 *  B. RecruitingInteractive profile drawer at 768 portrait (capture missed it).
 *  C. recruiting-platform article horizontal overflow at 768 (a figure looked clipped
 *     by the viewport's right edge).
 *  Everything is torn down on exit. */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9433';
const OUT = join(ROOT, 'validation-shots', 'tablet');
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
  if (!up) throw new Error('Vite dev server did not start');
}

const MEASURE_BRIX = `(() => {
  const pill = Array.from(document.querySelectorAll('button')).find((b) => b.textContent && b.textContent.includes('收起演示'));
  const consult = Array.from(document.querySelectorAll('button')).find((b) => b.textContent && b.textContent.trim() === 'Consultant');
  const zone = consult ? consult.parentElement.parentElement : null;
  const r = (el) => { if (!el) return null; const x = el.getBoundingClientRect();
    return { l: Math.round(x.left), r: Math.round(x.right), t: Math.round(x.top), b: Math.round(x.bottom), w: Math.round(x.width) }; };
  const pillR = r(pill), zoneR = r(zone);
  return { vw: window.innerWidth, pill: pillR, personaZone: zoneR, consultBtn: r(consult),
    overlapPx: pillR && zoneR ? Math.max(0, Math.min(pillR.r, zoneR.r) - Math.max(pillR.l, zoneR.l)) : null };
})()`;

const OVERFLOW_PROBE = `(() => {
  const vw = window.innerWidth;
  const doc = document.documentElement;
  const bad = [];
  document.querySelectorAll('article *, main *, [data-article] *').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width > 8 && r.right > vw + 2 && r.left < vw - 2) {
      bad.push({ tag: el.tagName.toLowerCase(),
        cls: typeof el.className === 'string' ? el.className.slice(0, 50) : '',
        overBy: Math.round(r.right - vw), w: Math.round(r.width) });
    }
  });
  return { vw, scrollW: doc.scrollWidth, clientW: doc.clientWidth,
    hOverflow: doc.scrollWidth > doc.clientWidth + 1, badCount: bad.length, bad: bad.slice(0, 10) };
})()`;

async function main() {
  await ensureServer();
  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9433',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'tablet-fix-profile')}`,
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
    console.log('shot:', name);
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
    await evaluate(`(() => { const el = document.getElementById('project-demo');
      const y = el ? el.getBoundingClientRect().top + window.scrollY - 20 : 0;
      window.scrollTo({ top: y, behavior: 'instant' }); return true; })()`);
    await sleep(900);
    await evaluate(`(() => { const b = document.querySelector('[data-demo-play]'); if (b) b.click(); return !!b; })()`);
    await sleep(2400);
  };

  await send('Page.enable');
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });

  /* ---- A: collapse pill vs persona toggle, three widths ---- */
  for (const [w, h, dsf, tag] of [[1440, 900, 1, '1440'], [768, 1024, 2, '768'], [390, 844, 2, '390']]) {
    await ensureServer();
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dsf, mobile: w < 500 });
    await openDetail('briefing-agent');
    const m = await evaluate(MEASURE_BRIX);
    console.log(`brix-pill @${tag}:`, JSON.stringify(m));
    await shot(`fix-brix-${tag}`);
  }

  /* ---- B: recruiting profile drawer at 768 portrait ---- */
  await ensureServer();
  await send('Emulation.setDeviceMetricsOverride', { width: 768, height: 1024, deviceScaleFactor: 2, mobile: true });
  await openDetail('recruiting-platform');
  const clicked = await evaluate(`(() => {
    const b = Array.from(document.querySelectorAll('button')).find((x) => x.textContent && x.textContent.trim().startsWith('View Profile'));
    if (b) b.click(); return !!b; })()`);
  await sleep(1300);
  const drawer = await evaluate(`(() => {
    const d = document.querySelector('.recruit-drawer');
    const wb = document.querySelector('.recruit-wb');
    const r = (el) => { if (!el) return null; const x = el.getBoundingClientRect();
      return { l: Math.round(x.left), r: Math.round(x.right), w: Math.round(x.width), t: Math.round(x.top) }; };
    return { vw: window.innerWidth, drawer: r(d), wb: r(wb) }; })()`);
  console.log('recruit-drawer @768:', JSON.stringify({ clicked, ...drawer }));
  await shot('fix-recruit-drawer-768');

  /* ---- C: article horizontal overflow at 768, sampled while scrolling ---- */
  await evaluate(`window.scrollTo({ top: 0, behavior: 'instant' })`);
  await sleep(400);
  const docH = await evaluate(`document.documentElement.scrollHeight`);
  for (let y = 0; y <= docH; y += 700) {
    await evaluate(`window.scrollTo({ top: ${y}, behavior: 'instant' })`);
    await sleep(260);
    const o = await evaluate(OVERFLOW_PROBE);
    if (o.hOverflow || o.badCount > 0) console.log(`overflow @y=${y}:`, JSON.stringify(o));
  }
  console.log('overflow scan done (silent = clean)');

  ws.close();
  console.log('done');
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
