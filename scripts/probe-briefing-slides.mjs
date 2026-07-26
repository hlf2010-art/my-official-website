/**
 * Probe: measure the DeckBuddy (briefing-agent) poster geometry on the
 * ProjectDetail facade — MiniSlide boxes, decision panel, export bar, and
 * whether anything is clipped by the board frame.
 * Boots/reuses a Vite dev server on :7100, drives headless Edge via CDP.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9334';
const OUT = join(ROOT, 'validation-shots');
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
  try {
    if (process.platform === 'win32') spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' });
    else process.kill(-child.pid, 'SIGKILL');
  } catch {}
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
    console.log('vite dev server up on :7100');
  }

  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9334',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'probe-briefing-profile')}`,
    '--disable-gpu', '--no-first-run', '--window-size=1440,900', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);

  let devtools = false;
  for (let i = 0; i < 60 && !devtools; i++) {
    try { devtools = (await fetch(CDP + '/json/version')).ok; } catch {}
    if (!devtools) await sleep(250);
  }
  if (!devtools) throw new Error('CDP endpoint did not come up');

  let page;
  try {
    page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
  } catch {
    page = (await (await fetch(CDP + '/json/list')).json()).find((t) => t.type === 'page');
  }

  const ws = await new Promise((res, rej) => {
    const s = new WebSocket(page.webSocketDebuggerUrl);
    s.onopen = () => res(s); s.onerror = rej;
  });
  let msgId = 0; const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise((res) => {
    const id = ++msgId; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async (expression) =>
    (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.result?.value;

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  await send('Page.navigate', { url: BASE });
  await sleep(6000);
  await evalJs('window.scrollTo(0, 0);');
  await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"briefing-agent"}));`);
  await sleep(3000);

  const metrics = await evalJs(`(() => {
    const frame = document.getElementById('project-demo');
    if (!frame) return { error: 'no #project-demo' };
    const fr = frame.getBoundingClientRect();
    /* the poster is the first relative child; slides carry an inline aspect-ratio */
    const slides = [...frame.querySelectorAll('[style*="aspect-ratio"]')].map((el) => {
      const r = el.getBoundingClientRect();
      return { ar: el.style.aspectRatio, w: Math.round(r.width), h: Math.round(r.height),
               top: Math.round(r.top - fr.top), bottom: Math.round(r.bottom - fr.top) };
    });
    /* export bar = last rounded row inside the poster containing 导出 */
    const rows = [...frame.querySelectorAll('span')].filter((s) => s.textContent.includes('导出'));
    const exportEl = rows.length ? rows[rows.length - 1].closest('div[style*="border-radius: 12px"], div[style*="border-radius:12px"]') : null;
    const er = exportEl ? exportEl.getBoundingClientRect() : null;
    return {
      frame: { w: Math.round(fr.width), h: Math.round(fr.height) },
      slides,
      exportBar: er ? { bottom: Math.round(er.bottom - fr.top), clipped: er.bottom > fr.bottom + 1 } : null,
      slideCount: slides.length,
    };
  })()`);
  console.log(JSON.stringify(metrics, null, 2));

  /* crop the facade for a quick eyeball */
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, 'probe-briefing-facade.png'), Buffer.from(shot.result.data, 'base64'));
  console.log('saved validation-shots/probe-briefing-facade.png');

  /* ---- back home, scroll to the briefing showcase finale (pinned board, p≈1) ---- */
  await send('Page.navigate', { url: BASE });
  await sleep(6000);
  const finale = await evalJs(`(() => {
    const tracks = [...document.querySelectorAll('div')].filter((d) => /560vh/.test(d.style.height));
    if (!tracks.length) return { error: 'no 560vh track' };
    const t = tracks[tracks.length - 1].getBoundingClientRect();
    return { top: t.top + window.scrollY, height: t.height, viewH: window.innerHeight };
  })()`);
  if (!finale.error) {
    const y = Math.round(finale.top + finale.height - finale.viewH - 2);
    for (let i = 0; i < 10; i++) {
      await evalJs(`window.scrollTo({ top: ${y}, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
      await sleep(400);
    }
    await sleep(1200);
    const sm = await evalJs(`(() => {
      /* find the briefing board: the frame containing DeckBuddy window bar */
      const boards = [...document.querySelectorAll('div')].filter((d) =>
        d.textContent.includes('高管叙事工作台') && d.style.borderRadius === '18px');
      const board = boards[boards.length - 1];
      if (!board) return { error: 'no board' };
      const br = board.getBoundingClientRect();
      const slides = [...board.querySelectorAll('[style*="aspect-ratio"]')].map((el) => {
        const r = el.getBoundingClientRect();
        return { ar: el.style.aspectRatio, w: Math.round(r.width), h: Math.round(r.height),
                 bottomVsBoard: Math.round(r.bottom - br.bottom) };
      });
      const rows = [...board.querySelectorAll('span')].filter((s) => s.textContent.includes('导出 PPTX'));
      const exp = rows.length ? rows[rows.length - 1].getBoundingClientRect() : null;
      return {
        board: { w: Math.round(br.width), h: Math.round(br.height),
                 topInView: Math.round(br.top), bottomInView: Math.round(br.bottom), viewH: window.innerHeight },
        slides,
        exportBtnBottomVsBoard: exp ? Math.round(exp.bottom - br.bottom) : null,
        exportBtnBottomVsView: exp ? Math.round(exp.bottom - window.innerHeight) : null,
      };
    })()`);
    console.log('SHOWCASE FINALE:', JSON.stringify(sm, null, 2));
    const shot2 = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, 'probe-briefing-showcase.png'), Buffer.from(shot2.result.data, 'base64'));
    console.log('saved validation-shots/probe-briefing-showcase.png');
  } else {
    console.log('showcase probe skipped:', finale.error);
  }

  /* ---- mobile pass: same finale measurement on a 390px viewport ---- */
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(6000);
  const mFinale = await evalJs(`(() => {
    const tracks = [...document.querySelectorAll('div')].filter((d) => /560vh/.test(d.style.height));
    if (!tracks.length) return { error: 'no 560vh track' };
    const t = tracks[tracks.length - 1].getBoundingClientRect();
    return { top: t.top + window.scrollY, height: t.height, viewH: window.innerHeight };
  })()`);
  if (!mFinale.error) {
    const y = Math.round(mFinale.top + mFinale.height - mFinale.viewH - 2);
    for (let i = 0; i < 10; i++) {
      await evalJs(`window.scrollTo({ top: ${y}, behavior: 'instant' }); window.dispatchEvent(new Event('scroll'));`);
      await sleep(400);
    }
    await sleep(1200);
    const mm = await evalJs(`(() => {
      const boards = [...document.querySelectorAll('div')].filter((d) =>
        d.textContent.includes('高管叙事工作台') && d.style.borderRadius === '18px');
      const board = boards[boards.length - 1];
      if (!board) return { error: 'no board' };
      const br = board.getBoundingClientRect();
      const slides = [...board.querySelectorAll('[style*="aspect-ratio"]')].map((el) => {
        const r = el.getBoundingClientRect();
        return { ar: el.style.aspectRatio, w: Math.round(r.width), h: Math.round(r.height),
                 bottomVsBoard: Math.round(r.bottom - br.bottom) };
      });
      const rows = [...board.querySelectorAll('span')].filter((s) => s.textContent.includes('导出 PPTX'));
      const exp = rows.length ? rows[rows.length - 1].getBoundingClientRect() : null;
      return {
        board: { w: Math.round(br.width), h: Math.round(br.height),
                 topInView: Math.round(br.top), bottomInView: Math.round(br.bottom), viewH: window.innerHeight },
        slides,
        exportBtnBottomVsBoard: exp ? Math.round(exp.bottom - br.bottom) : null,
        exportBtnBottomVsView: exp ? Math.round(exp.bottom - window.innerHeight) : null,
      };
    })()`);
    console.log('MOBILE FINALE:', JSON.stringify(mm, null, 2));
    const shot3 = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, 'probe-briefing-mobile.png'), Buffer.from(shot3.result.data, 'base64'));
    console.log('saved validation-shots/probe-briefing-mobile.png');
  } else {
    console.log('mobile probe skipped:', mFinale.error);
  }

  ws.close();
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
