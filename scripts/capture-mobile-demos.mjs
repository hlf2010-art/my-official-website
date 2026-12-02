/**
 * Detail-page live demo capture (mobile 390×844): fresh navigation per
 * project, waits for #project-demo to mount, activates the demo via the
 * play button, then screenshots the stacked mobile layout top-to-bottom.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9377';
const OUT = join(ROOT, 'validation-shots', 'mobile');
mkdirSync(OUT, { recursive: true });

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
    '--headless=new', '--remote-debugging-port=9377',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'mobile-demos-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=390,844', 'about:blank',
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

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });

  for (const pid of ['recruiting-platform', 'briefing-agent', 'manufacturing-copilot']) {
    await send('Page.navigate', { url: BASE });
    for (let i = 0; i < 40; i++) {
      const ready = await evaluate(`!!document.querySelector('#live-demos')`);
      if (ready) break;
      await sleep(500);
    }
    // App's event listeners attach in a passive effect — dispatch, then
    // re-dispatch until the detail view actually mounts
    let opened = false;
    for (let i = 0; i < 40 && !opened; i++) {
      if (i % 4 === 0) await evaluate(`window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: '${pid}' }))`);
      await sleep(500);
      opened = await evaluate(`!!document.querySelector('#project-demo [data-demo-play]')`);
    }
    if (!opened) console.log('WARN: detail never mounted for', pid);
    await sleep(600);
    // scroll the demo facade into view
    await evaluate(`(() => { const el = document.getElementById('project-demo'); if (!el) return false; const y = el ? el.getBoundingClientRect().top + window.scrollY - 20 : 0; window.scrollTo({ top: y, behavior: 'instant' }); return true; })()`);
    await sleep(900);
    await shot(`x-${pid}-poster`);
    // activate live demo
    await evaluate(`(() => { const b = document.querySelector('[data-demo-play]'); if (b) b.click(); return !!b; })()`);
    await sleep(2200);
    await shot(`x-${pid}-live-1`);
    // page down through the demo (it is taller than one viewport on mobile)
    await evaluate(`window.scrollBy({ top: Math.round(window.innerHeight * 0.8), behavior: 'instant' })`);
    await sleep(800);
    await shot(`x-${pid}-live-2`);
    await evaluate(`window.scrollBy({ top: Math.round(window.innerHeight * 0.8), behavior: 'instant' })`);
    await sleep(800);
    await shot(`x-${pid}-live-3`);
    // interactions per project
    if (pid === 'recruiting-platform') {
      await evaluate(`(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => x.textContent && x.textContent.trim().startsWith('View Profile')); if (b) b.click(); return !!b; })()`);
      await sleep(1200);
      await shot(`x-${pid}-drawer`);
      // flip to seeker side
      await evaluate(`(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => x.textContent && x.textContent.trim() === 'Job Seeker'); if (b) b.click(); return !!b; })()`);
      await sleep(1400);
      await evaluate(`(() => { const el = document.getElementById('project-demo'); const y = el ? el.getBoundingClientRect().top + window.scrollY - 20 : 0; window.scrollTo({ top: y, behavior: 'instant' }); return true; })()`);
      await sleep(500);
      await shot(`x-${pid}-seeker`);
    }
    if (pid === 'briefing-agent') {
      // answer all questions in the agent pane
      await evaluate(`(() => {
        const clicks = [];
        document.querySelectorAll('.brix-agent-scroll button').forEach((b) => clicks.push(b));
        clicks.forEach((b, i) => setTimeout(() => b.click(), i * 120));
        return clicks.length; })()`);
      await sleep(2500);
      await shot(`x-${pid}-answered`);
      // start generation
      await evaluate(`(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => x.textContent && x.textContent.includes('开始')); if (b) b.click(); return !!b; })()`);
      await sleep(2500);
      await shot(`x-${pid}-outline`);
    }
    if (pid === 'manufacturing-copilot') {
      await evaluate(`(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => x.textContent && x.textContent.includes('去解決')); if (b) b.click(); return !!b; })()`);
      await sleep(1800);
      await shot(`x-${pid}-flow`);
    }
  }

  ws.close();
  console.log('done');
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
