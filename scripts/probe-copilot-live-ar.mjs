/**
 * Probe the manufacturing-copilot LIVE DEMO (interactive mode) on the project
 * detail page at a wide desktop viewport. Verifies the demo stage keeps a
 * standard screen aspect ratio (fixed design canvas, scaled) instead of
 * stretching to the full 90vw page width.
 *
 *   node scripts/probe-copilot-live-ar.mjs
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9337';
const OUT = join(ROOT, 'validation-shots');
mkdirSync(OUT, { recursive: true });

const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => existsSync(p));
if (!BROWSER) { console.error('no browser'); process.exit(1); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(c) {
  if (!c || !c.pid) return;
  try {
    if (process.platform === 'win32') spawnSync('taskkill', ['/F', '/T', '/PID', String(c.pid)], { stdio: 'ignore' });
    else process.kill(-c.pid, 'SIGKILL');
  } catch {}
}
process.on('exit', () => { for (const c of children.splice(0)) killTree(c); });

async function serverUp() {
  try { return (await fetch(BASE, { signal: AbortSignal.timeout(1500) })).ok; } catch { return false; }
}

async function main() {
  if (!(await serverUp())) {
    const vite = spawn(process.execPath,
      [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'],
      { cwd: ROOT, stdio: 'ignore' });
    children.push(vite);
    let up = false;
    for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = await serverUp(); }
    if (!up) throw new Error('vite did not start');
  } else console.log('reusing dev server on :7100');

  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9337',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'probe-live-ar-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=1920,1080', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);

  let ok = false;
  for (let i = 0; i < 60 && !ok; i++) {
    try { ok = (await fetch(CDP + '/json/version')).ok; } catch {}
    if (!ok) await sleep(250);
  }
  if (!ok) throw new Error('no CDP');

  let page;
  try { page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json(); }
  catch { page = (await (await fetch(CDP + '/json/list')).json()).find((t) => t.type === 'page'); }

  const ws = await new Promise((res, rej) => {
    const s = new WebSocket(page.webSocketDebuggerUrl);
    s.onopen = () => res(s); s.onerror = rej;
  });
  let id = 0; const pending = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const evalJs = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved validation-shots/' + name);
  };

  /* wide desktop — the reported problem case */
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  /* wait for the loader curtain to clear */
  for (let i = 0; i < 60; i++) {
    if (await evalJs(`!document.querySelector('.loader-root')`)) break;
    await sleep(500);
  }
  /* open the manufacturing-copilot detail page — retry the dispatch until the
     app's listeners are attached and the detail view mounts */
  let opened = false;
  for (let i = 0; i < 40 && !opened; i++) {
    await evalJs(`window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: 'manufacturing-copilot' }))`);
    await sleep(700);
    opened = await evalJs(`!!document.querySelector('#project-demo')`);
  }
  if (!opened) throw new Error('detail page did not open');
  await sleep(1200);

  /* poster geometry before activation — the stage, not the full-width facade */
  const posterAR = await evalJs(`(() => {
    const s = document.querySelector('#project-demo [data-stage-frame]')?.getBoundingClientRect();
    return s ? { w: Math.round(s.width), h: Math.round(s.height), ar: +(s.width / s.height).toFixed(3) } : null;
  })()`);
  console.log('poster stage:', JSON.stringify(posterAR));

  /* activate the live demo — retry until the live stage mounts */
  let activated = false;
  for (let i = 0; i < 20 && !activated; i++) {
    await evalJs(`document.querySelector('[data-demo-play]')?.click()`);
    await sleep(900);
    activated = await evalJs(`document.querySelectorAll('#project-demo [data-stage-frame]').length >= 2`);
  }
  if (!activated) throw new Error('live demo did not activate');
  await evalJs(`document.querySelector('#project-demo')?.scrollIntoView({ block: 'center' })`);
  await sleep(1500);

  const live = await evalJs(`(() => {
    const f = document.querySelector('#project-demo');
    const stages = [...f.querySelectorAll('[data-stage-frame]')];
    /* two stages are mounted after activation: poster (first, hidden) + live (last) */
    const stage = stages[stages.length - 1];
    const split = stage?.querySelector('.copilot-split');
    if (!f || !split) return null;
    const r = f.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    return {
      frame: { w: Math.round(r.width), h: Math.round(r.height) },
      stage: { w: Math.round(s.width), h: Math.round(s.height), ar: +(s.width / s.height).toFixed(3), designW: stage.getAttribute('data-stage-frame') },
      clipped: r.height < s.height - 4,
      splitHeight: getComputedStyle(split).height,
    };
  })()`);
  console.log('live demo:', JSON.stringify(live));
  await shot('copilot-live-1920.png');

  const failures = [];
  const check = (label, cond) => { console.log(`${cond ? 'PASS' : 'FAIL'} — ${label}`); if (!cond) failures.push(label); };
  check('live demo is stage-framed (fixed design canvas)', !!live?.stage);
  check('live stage AR ≈ 1.69 (±0.06)', live?.stage && Math.abs(live.stage.ar - 1.69) < 0.06);
  check('live AR matches poster AR (±0.08)', live?.stage && posterAR && Math.abs(live.stage.ar - posterAR.ar) < 0.08);
  check('facade does not clip the live stage', live && live.clipped === false);
  check('split height is fixed 620px on the design canvas', live?.splitHeight === '620px');

  /* narrow laptop sanity check */
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(1500);
  const live2 = await evalJs(`(() => {
    const stages = [...document.querySelectorAll('#project-demo [data-stage-frame]')];
    const s = stages[stages.length - 1]?.getBoundingClientRect();
    return s ? { w: Math.round(s.width), h: Math.round(s.height), ar: +(s.width / s.height).toFixed(3) } : null;
  })()`);
  console.log('live demo @1280:', JSON.stringify(live2));
  check('AR stable at 1280px viewport', live2 && Math.abs(live2.ar - 1.69) < 0.06);
  await shot('copilot-live-1280.png');

  /* mobile stacking sanity check */
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(2000);
  const mob = await evalJs(`(() => {
    const split = document.querySelector('#project-demo .copilot-split');
    if (!split) return null;
    const wb = split.querySelector('.copilot-wb')?.getBoundingClientRect();
    const ag = split.querySelector('.copilot-agent')?.getBoundingClientRect();
    /* design: agent pane stacks ABOVE the workbench on mobile (order 1 vs 2) */
    return { column: getComputedStyle(split).flexDirection === 'column', stacked: !!wb && !!ag && wb.top > ag.top + 40 };
  })()`);
  console.log('mobile:', JSON.stringify(mob));
  check('mobile: panes stack in column', mob?.column === true && mob?.stacked === true);
  await shot('copilot-live-390.png');

  ws.close();
  if (failures.length) { console.error('FAILED: ' + failures.join('; ')); process.exit(1); }
  console.log('all checks passed');
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
