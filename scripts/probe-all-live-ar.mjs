/**
 * Verify all live demos (recruiting / Briefing / Drama) render on the fixed
 * StageFrame design canvas with a stable aspect ratio, on desktop wide,
 * laptop, and mobile viewports.
 *
 *   node scripts/probe-all-live-ar.mjs
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9341';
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

const PROJECTS = [
  { id: 'recruiting-platform', split: '.recruit-split', wb: '.recruit-wb', agent: '.recruit-agent', shot: 'recruiting' },
  { id: 'briefing-agent', split: '.brix-split', wb: '.brix-wb', agent: '.brix-agent', shot: 'brix' },
  { id: 'ai-short-drama', split: '.drx-split', wb: '.drx-wb', agent: '.drx-agent', shot: 'drx' },
];

async function main() {
  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9341',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'probe-all-live-profile')}`,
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

  const failures = [];
  const check = (label, cond) => { console.log(`${cond ? 'PASS' : 'FAIL'} — ${label}`); if (!cond) failures.push(label); };

  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  for (let i = 0; i < 60; i++) { if (await evalJs(`!document.querySelector('.loader-root')`)) break; await sleep(500); }

  for (const p of PROJECTS) {
    console.log(`\n== ${p.id} ==`);
    /* open detail */
    let opened = false;
    for (let i = 0; i < 40 && !opened; i++) {
      await evalJs(`window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: '${p.id}' }))`);
      await sleep(700);
      opened = await evalJs(`!!document.querySelector('#project-demo')`);
    }
    if (!opened) { check(`${p.id}: detail opens`, false); continue; }
    await sleep(1500);

    const poster = await evalJs(`(() => {
      const s = document.querySelector('#project-demo [data-stage-frame]')?.getBoundingClientRect();
      return s ? +(s.width / s.height).toFixed(3) : null;
    })()`);

    /* activate */
    let activated = false;
    for (let i = 0; i < 20 && !activated; i++) {
      await evalJs(`document.querySelector('[data-demo-play]')?.click()`);
      await sleep(900);
      activated = await evalJs(`document.querySelectorAll('#project-demo [data-stage-frame]').length >= 2`);
    }
    if (!activated) { check(`${p.id}: live demo activates`, false); continue; }
    await evalJs(`document.querySelector('#project-demo')?.scrollIntoView({ block: 'center' })`);
    await sleep(1500);

    const live = await evalJs(`(() => {
      const f = document.querySelector('#project-demo');
      const stages = [...f.querySelectorAll('[data-stage-frame]')];
      const stage = stages[stages.length - 1];
      const split = stage?.querySelector('${p.split}');
      if (!stage || !split) return null;
      const r = f.getBoundingClientRect();
      const s = stage.getBoundingClientRect();
      return {
        stageAR: +(s.width / s.height).toFixed(3),
        clipped: r.height < s.height - 4,
        splitHeight: getComputedStyle(split).height,
      };
    })()`);
    console.log('  poster AR:', poster, ' live:', JSON.stringify(live));
    check(`${p.id}: live is stage-framed @1920`, !!live);
    check(`${p.id}: live AR ≈ 1.68 (±0.06)`, live && Math.abs(live.stageAR - 1.68) < 0.06);
    check(`${p.id}: facade does not clip`, live && live.clipped === false);
    check(`${p.id}: split fixed at 620px`, live?.splitHeight === '620px');
    await shot(`live-${p.shot}-1920.png`);

    /* laptop */
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await sleep(1200);
    const ar1280 = await evalJs(`(() => {
      const stages = [...document.querySelectorAll('#project-demo [data-stage-frame]')];
      const s = stages[stages.length - 1]?.getBoundingClientRect();
      return s ? +(s.width / s.height).toFixed(3) : null;
    })()`);
    check(`${p.id}: AR stable @1280 (${ar1280})`, ar1280 && Math.abs(ar1280 - 1.68) < 0.06);

    /* mobile stacking */
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(1800);
    const mob = await evalJs(`(() => {
      const split = document.querySelector('#project-demo ${p.split}');
      if (!split) return null;
      const wb = split.querySelector('${p.wb}')?.getBoundingClientRect();
      const ag = split.querySelector('${p.agent}')?.getBoundingClientRect();
      return { column: getComputedStyle(split).flexDirection === 'column', stacked: !!wb && !!ag && wb.top > ag.top + 40 };
    })()`);
    check(`${p.id}: mobile panes stack`, mob?.column === true && mob?.stacked === true);
    await shot(`live-${p.shot}-390.png`);

    /* restore desktop + back home */
    await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    await sleep(800);
    await evalJs(`window.dispatchEvent(new CustomEvent('linfeng-scroll-section', { detail: 'works' }))`);
    await sleep(1500);
  }

  ws.close();
  console.log('');
  if (failures.length) { console.error('FAILED: ' + failures.join('; ')); process.exit(1); }
  console.log('all live-demo checks passed');
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
