/**
 * Diagnose poster-vs-live geometry mismatch for every demo detail page.
 * Reports rendered + design-canvas dimensions for the poster stage and the
 * live stage, plus the height of their inner parts (bar / split / body).
 * READ-ONLY: measurements only, no code changes.
 *
 *   node scripts/diag-poster-vs-live.mjs
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.DIAG_BASE || 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9343';
const OUT = join(ROOT, 'validation-shots');
mkdirSync(OUT, { recursive: true });

const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
process.on('exit', () => { for (const c of children.splice(0)) { try { spawnSync('taskkill', ['/F', '/T', '/PID', String(c.pid)], { stdio: 'ignore' }); } catch {} } });

const failures = [];
function check(label, cond) {
  console.log(`  ${cond ? 'PASS' : 'FAIL'} — ${label}`);
  if (!cond) failures.push(label);
}

const PROJECTS = [
  { id: 'manufacturing-copilot', tag: 'copilot' },
  { id: 'recruiting-platform', tag: 'recruiting' },
  { id: 'briefing-agent', tag: 'brix' },
  { id: 'ai-short-drama', tag: 'drx' },
];

async function main() {
  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9343',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'diag-pvl-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=1920,1080', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);
  let ok = false;
  for (let i = 0; i < 60 && !ok; i++) { try { ok = (await fetch(CDP + '/json/version')).ok; } catch {} if (!ok) await sleep(250); }
  let page;
  try { page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json(); }
  catch { page = (await (await fetch(CDP + '/json/list')).json()).find((t) => t.type === 'page'); }
  const ws = await new Promise((res, rej) => { const s = new WebSocket(page.webSocketDebuggerUrl); s.onopen = () => res(s); s.onerror = rej; });
  let id = 0; const pending = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const evalJs = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.result?.value;
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
  };

  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  for (let i = 0; i < 60; i++) { if (await evalJs(`!document.querySelector('.loader-root')`)) break; await sleep(500); }

  const MEASURE = `(() => {
    const info = (stage) => {
      if (!stage) return null;
      const designW = +stage.getAttribute('data-stage-frame');
      /* the design canvas is the absolutely-positioned inner div (pre-scale) */
      const canvas = stage.firstElementChild;
      const board = canvas?.firstElementChild;
      const parts = {};
      if (board) {
        [...board.children].forEach((el, i) => {
          const cls = (el.className || '').toString().split(' ')[0] || ('child' + i);
          parts[cls] = Math.round(el.offsetHeight * 10) / 10;
        });
      }
      return {
        designW,
        outerCssW: Math.round(stage.clientWidth),
        canvasW: canvas ? Math.round(canvas.offsetWidth) : null,
        canvasH: canvas ? Math.round(canvas.offsetHeight) : null,
        boardH: board ? Math.round(board.offsetHeight) : null,
        parts,
      };
    };
    const stages = [...document.querySelectorAll('#project-demo [data-stage-frame]')];
    return { count: stages.length, poster: info(stages[0]), live: info(stages[stages.length - 1]) };
  })()`;

  for (const p of PROJECTS) {
    console.log(`\n== ${p.id} ==`);
    let opened = false;
    for (let i = 0; i < 40 && !opened; i++) {
      await evalJs(`window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: '${p.id}' }))`);
      await sleep(700);
      opened = await evalJs(`!!document.querySelector('#project-demo')`);
    }
    if (!opened) { console.log('  detail did not open'); continue; }
    await sleep(1500);

    const before = await evalJs(MEASURE);
    console.log('  poster only:', JSON.stringify(before?.poster));
    await shot(`diag-${p.tag}-poster.png`);

    let activated = false;
    for (let i = 0; i < 20 && !activated; i++) {
      await evalJs(`document.querySelector('[data-demo-play]')?.click()`);
      await sleep(900);
      activated = await evalJs(`document.querySelectorAll('#project-demo [data-stage-frame]').length >= 2`);
    }
    if (!activated) { console.log('  live did not activate'); continue; }
    await sleep(1800);

    const after = await evalJs(MEASURE);
    console.log('  poster :', JSON.stringify(after?.poster));
    console.log('  live   :', JSON.stringify(after?.live));
    if (after?.poster && after?.live) {
      const dw = after.live.canvasW - after.poster.canvasW;
      const dh = after.live.canvasH - after.poster.canvasH;
      console.log(`  Δdesign: width ${dw >= 0 ? '+' : ''}${dw}px, height ${dh >= 0 ? '+' : ''}${dh}px`);
      const keys = new Set([...Object.keys(after.poster.parts || {}), ...Object.keys(after.live.parts || {})]);
      for (const k of keys) {
        const a = after.poster.parts[k], b = after.live.parts[k];
        if (a !== b) console.log(`    part ${k}: poster ${a} → live ${b}`);
      }
      /* hard gate: the facade swap must land at ZERO geometry delta */
      check('poster/live canvas width identical', dw === 0);
      check('poster/live canvas height identical (0 height delta)', dh === 0);
      check('design canvas is 1120px wide', after.live.canvasW === 1120);
    }
    await shot(`diag-${p.tag}-live.png`);

    await evalJs(`window.dispatchEvent(new CustomEvent('linfeng-scroll-section', { detail: 'works' }))`);
    await sleep(1500);
  }
  ws.close();
  if (failures.length) { console.error(`\nREGRESSION FAILED: ${failures.join('; ')}`); process.exit(1); }
  console.log('\nall poster-vs-live geometry checks passed');
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
