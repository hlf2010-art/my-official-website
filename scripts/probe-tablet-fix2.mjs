/** Round-2 targeted probes:
 *  A. BriefingInteractive window bar full geometry at 390 and 768 — the
 *     round-1 numbers (persona zone past the viewport) don't add up; dump the
 *     bar, its children, the demo root, and ancestors to find the truth.
 *  B. CaseFigure overflow at 768 — a recruiting-platform article figure looked clipped
 *     by the viewport's right edge; measure every figure wrapper + svg.
 *  Everything torn down on exit. */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9444';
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
  if (!up) throw new Error('Vite dev server did not start');
}

async function main() {
  await ensureServer();
  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9444',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'tablet-fix2-profile')}`,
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
    /* after the expand reflow, re-pin the scroll so the window bar is in view */
    await evaluate(`(() => { const el = document.getElementById('project-demo');
      const y = el ? el.getBoundingClientRect().top + window.scrollY - 10 : 0;
      window.scrollTo({ top: y, behavior: 'instant' }); return true; })()`);
    await sleep(700);
  };

  await send('Page.enable');
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });

  const BAR_DUMP = `(() => {
    const pill = Array.from(document.querySelectorAll('button')).find((b) => b.textContent && b.textContent.includes('收起演示'));
    const consults = Array.from(document.querySelectorAll('button')).filter((b) => b.textContent && b.textContent.trim() === 'Consultant');
    const bar = pill ? pill.parentElement.querySelector('div') : null;
    const demo = document.querySelector('#project-demo');
    const r = (el) => { if (!el) return null; const x = el.getBoundingClientRect();
      return { l: Math.round(x.left), r: Math.round(x.right), w: Math.round(x.width), t: Math.round(x.top) }; };
    /* the window bar = the persona button's 4th ancestor (button → pillgroup → zone → bar) */
    const c = consults[0];
    const chain = [];
    let n = c;
    for (let i = 0; i < 6 && n; i++) { chain.push({ i, tag: n.tagName, cls: typeof n.className === 'string' ? n.className.slice(0, 40) : '', rect: r(n) }); n = n.parentElement; }
    const demoRoot = demo ? demo.querySelector(':scope > div') : null;
    return {
      vw: window.innerWidth,
      doc: { scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth },
      consultCount: consults.length,
      consultRects: consults.map(r),
      pill: r(pill),
      demo: r(demo), demoRoot: r(demoRoot),
      chain,
    };
  })()`;

  for (const [w, h, tag] of [[390, 844, '390'], [768, 1024, '768']]) {
    await ensureServer();
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
    await openDetail('briefing-agent');
    console.log(`bar-dump @${tag}:`, JSON.stringify(await evaluate(BAR_DUMP)));
    await shot(`fix2-brix-bar-${tag}`);
  }

  /* ---- B: figure overflow at 768 portrait, recruiting-platform article ---- */
  await ensureServer();
  await send('Emulation.setDeviceMetricsOverride', { width: 768, height: 1024, deviceScaleFactor: 2, mobile: true });
  await openDetail('recruiting-platform');
  const figs = await evaluate(`(() => {
    const vw = window.innerWidth;
    const r = (el) => { const x = el.getBoundingClientRect();
      return { l: Math.round(x.left), r: Math.round(x.right), w: Math.round(x.width) }; };
    const out = [];
    /* CaseFigure wrappers: bordered boxes containing an svg inside project sections */
    document.querySelectorAll('[id^="pd-sec-"]').forEach((sec) => {
      const fig = sec.querySelector('svg') ? sec.querySelector('svg').closest('div') : null;
      const svg = sec.querySelector('svg');
      if (svg) out.push({ sec: sec.id, figWrap: r(fig), svg: r(svg),
        svgW: svg.getAttribute('width'), svgVB: svg.getAttribute('viewBox'),
        svgOver: r(svg).r > vw, secRect: r(sec) });
    });
    return { vw, doc: { scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }, figs: out };
  })()`);
  console.log('fig-dump @768:', JSON.stringify(figs, null, 1));

  ws.close();
  console.log('done');
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
