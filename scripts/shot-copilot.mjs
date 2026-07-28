/**
 * One-off screenshot capture for the CopilotShowcase split-pane redesign.
 * Boots (or reuses) Vite on :7100, drives headless Edge via CDP, scrolls the
 * Copilot track to story-progress keyframes and saves PNGs to validation-shots/.
 *
 *   node scripts/shot-copilot.mjs
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9333';
const OUT = join(ROOT, 'validation-shots');
mkdirSync(OUT, { recursive: true });

const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
];
const BROWSER = EDGE_CANDIDATES.find((p) => existsSync(p));
if (!BROWSER) {
  console.error('No Edge/Chrome found for headless capture.');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(child) {
  if (!child || !child.pid) return;
  try {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' });
    } else {
      process.kill(-child.pid, 'SIGKILL');
    }
  } catch {}
}
function cleanup() { for (const c of children.splice(0)) killTree(c); }
process.on('exit', cleanup);
process.on('SIGINT', () => process.exit(130));
process.on('SIGTERM', () => process.exit(143));

async function serverUp() {
  try {
    const r = await fetch(BASE, { signal: AbortSignal.timeout(1500) });
    return r.ok;
  } catch {
    return false;
  }
}

async function main() {
  if (await serverUp()) {
    console.log('reusing dev server already on :7100');
  } else {
    const vite = spawn(
      process.execPath,
      [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'],
      { cwd: ROOT, stdio: 'ignore' }
    );
    children.push(vite);
    let up = false;
    for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = await serverUp(); }
    if (!up) throw new Error('Vite dev server did not start');
    console.log('vite dev server up on :7100');
  }

  const browser = spawn(
    BROWSER,
    [
      '--headless=new',
      '--remote-debugging-port=9333',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-copilot-profile')}`,
      '--disable-gpu',
      '--no-first-run',
      '--window-size=1440,900',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );
  children.push(browser);

  let devtools = false;
  for (let i = 0; i < 60 && !devtools; i++) {
    try { devtools = (await fetch(CDP + '/json/version')).ok; } catch {}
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
  if (!page) throw new Error('no CDP page target');

  const ws = await new Promise((res, rej) => {
    const s = new WebSocket(page.webSocketDebuggerUrl);
    s.onopen = () => res(s);
    s.onerror = rej;
  });
  let msgId = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) =>
    new Promise((res) => {
      const id = ++msgId;
      pending.set(id, res);
      ws.send(JSON.stringify({ id, method, params }));
    });
  await send('Page.enable');

  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved validation-shots/' + name);
  };
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    return r.result?.result?.value;
  };
  const failures = [];
  const check = (label, ok) => {
    console.log(`${ok ? 'PASS' : 'FAIL'} — ${label}`);
    if (!ok) failures.push(label);
  };

  /* one-shot DOM probe of the showcase at the current scroll position */
  const probeShowcase = () => evalJs(`(() => {
    const t = window.__copilotTrack;
    if (!t) return null;
    const chat = t.querySelector('.copilot-chat-scroll')?.textContent || '';
    const input = t.querySelector('.copilot-chat-col input')?.value ?? null;
    const row = t.querySelector('.copilot-alert-list > *');
    const btn = row ? [...row.querySelectorAll('button')].find((b) => b.textContent.includes('去解決')) : null;
    const cs = btn ? getComputedStyle(btn.parentElement) : null;
    return {
      chat, input,
      a1: row ? row.textContent : '',
      solveWrap: cs ? { maxWidth: cs.maxWidth, opacity: cs.opacity } : null,
    };
  })()`);

  const findTrack = `(() => {
    const marker = document.querySelector('.copilot-status-strip');
    if (!marker) return false;
    let el = marker;
    while (el && !/^\\d+vh$/.test(el.style?.height || '')) el = el.parentElement;
    if (el) window.__copilotTrack = el;
    return Boolean(el);
  })()`;

  const scrollToProgress = async (q) => {
    const t0 = Date.now();
    let raw = null;
    while (Date.now() - t0 < 15000) {
      await evalJs(`(() => {
        const t = window.__copilotTrack;
        const y = t.getBoundingClientRect().top + window.scrollY + ${q} * (t.offsetHeight - window.innerHeight);
        window.scrollTo({ top: y, behavior: 'instant' });
        window.dispatchEvent(new Event('scroll'));
      })()`);
      await sleep(500);
      raw = await evalJs(`(() => {
        const t = window.__copilotTrack;
        const docTop = t.getBoundingClientRect().top + window.scrollY;
        return (window.scrollY - docTop) / (t.offsetHeight - window.innerHeight);
      })()`);
      if (raw !== null && Math.abs(raw - q) < 0.002) break;
    }
    if (raw === null || Math.abs(raw - q) >= 0.002) {
      console.log(`warn: scroll progress settled at ${raw}, target ${q}`);
    }
    await sleep(1600); // gsap smoothing snaps once raw is stable
    return raw;
  };

  const awaitTrack = async (label) => {
    /* the loader curtain locks scroll while it covers the page — wait for it
       to unmount before trusting any scroll-driven state */
    for (let i = 0; i < 60; i++) {
      if (await evalJs(`!document.querySelector('.loader-root') && ${findTrack}`)) return;
      await sleep(500);
    }
    throw new Error(`CopilotShowcase track not found (${label})`);
  };

  /* ---- desktop keyframes (storyP = rawP / 0.85) ---- */
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await awaitTrack('desktop');

  const FRAMES = [
    { q: 0.813, name: 'copilot-fu-4-press.png' },   // storyP≈0.956 cursor pressing 採納建議
    { q: 0.85, name: 'copilot-fu-5-finale.png' },   // storyP=1.0 finale
  ];
  for (const f of FRAMES) {
    await scrollToProgress(f.q);
    await shot(f.name);
    const s = await probeShowcase();
    if (!s) { check(`showcase probe available at ${f.name}`, false); continue; }
    if (f.name.includes('press')) {
      /* storyP≈0.956 — pressP window: risk answer done, chips up, a1 untouched */
      check('press frame: follow-up bubble landed', s.chat.includes('降壓會不會造成短射？'));
      check('press frame: input bar cleared after send', s.input === '');
      check('press frame: risk answer fully typed', s.chat.includes('自動回滾至原參數'));
      check('press frame: action chips visible', s.chat.includes('繼續追問'));
      check('press frame: a1 not solved yet', !s.a1.includes('已處理') && s.solveWrap?.opacity === '1');
    }
    if (f.name.includes('finale')) {
      /* storyP=1 — doneP complete: a1 solved, decision recorded */
      check('finale: a1 marked 已處理', s.a1.includes('已處理'));
      check('finale: a1 去解決 collapsed away',
        s.solveWrap?.maxWidth === '0px' && s.solveWrap?.opacity === '0');
      check('finale: decision-record reply landed', s.chat.includes('已記錄您的決策'));
      check('finale: accepted actions shown', s.chat.includes('一鍵回滾'));
    }
  }

  /* ---- mobile stacking check ---- */
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(6500);
  await awaitTrack('mobile');
  await scrollToProgress(0.64);
  await shot('copilot-split-7-mobile.png');
  const stacked = await evalJs(`(() => {
    const t = window.__copilotTrack;
    const wb = t?.querySelector('.copilot-wb-col')?.getBoundingClientRect();
    const chat = t?.querySelector('.copilot-chat-col')?.getBoundingClientRect();
    if (!wb || !chat) return null;
    return Math.abs(wb.left - chat.left) < 4 && chat.top > wb.top + 40;
  })()`);
  check('mobile: agent pane stacks below the workbench', stacked === true);

  ws.close();
  if (failures.length > 0) {
    console.error(`keyframe verification FAILED: ${failures.join('; ')}`);
    process.exit(1);
  }
  console.log('copilot split capture complete');
}

main()
  .then(() => process.exit(0))
  .catch((e) => { console.error(e); process.exit(1); });
