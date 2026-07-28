/**
 * One-off verification: the showcase simulated cursor's first click must land
 * on the FIRST alert row's 「去解決」 button (a1), not a lower row.
 * Reuses Vite on :7100, drives headless Edge via CDP, scrolls the track to
 * storyP≈0.415 (inside the first-click window) and compares the rendered
 * cursor position against every 「去解決」 button.
 *
 *   node scripts/shot-cursor-solve.mjs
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
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-cursor-solve-profile')}`,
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
  await send('Page.navigate', { url: BASE });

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
    await sleep(1600);
    return raw;
  };

  for (let i = 0; i < 60; i++) {
    if (await evalJs(`!document.querySelector('.loader-root') && ${findTrack}`)) break;
    await sleep(500);
    if (i === 59) throw new Error('CopilotShowcase track not found');
  }

  /* storyP = rawP / 0.85 → 0.415 sits mid-way through the first click window
     (cursor holds on the target p 0.40–0.43, click scale 0.405–0.43) */
  await scrollToProgress(0.415 * 0.85);

  const probe = await evalJs(`(() => {
    const t = window.__copilotTrack;
    const rows = [...t.querySelectorAll('.copilot-alert-list > *')];
    const btns = rows.map((r) =>
      [...r.querySelectorAll('button')].find((b) => b.textContent.includes('去解決')));
    const cursorSvg = t.querySelector('svg.lucide-mouse-pointer-2');
    if (!cursorSvg) return { error: 'cursor not rendered' };
    const c = cursorSvg.getBoundingClientRect();
    const tip = { x: c.left, y: c.top }; /* transformOrigin: top left — the pointer tip */
    return {
      tip,
      rows: btns.map((b, i) => {
        if (!b) return { i, missing: true };
        const r = b.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        return {
          i,
          rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
          dist: Math.hypot(tip.x - cx, tip.y - cy),
          inside: tip.x >= r.left - 4 && tip.x <= r.right + 4 && tip.y >= r.top - 4 && tip.y <= r.bottom + 4,
        };
      }),
    };
  })()`);

  if (probe?.error) {
    check('cursor rendered at click frame', false);
  } else {
    console.log('cursor tip:', JSON.stringify(probe.tip));
    probe.rows.forEach((r) => console.log(`row ${r.i}: dist=${r.dist?.toFixed(1)} inside=${r.inside}`));
    const nearest = probe.rows.reduce((m, r) => (r.dist < m.dist ? r : m), probe.rows[0]);
    check('first click lands on row 0 (a1) 去解決', probe.rows[0].inside || nearest.i === 0);
    check('first click does NOT land on row 2', !probe.rows[2]?.inside);
  }

  await shot('copilot-cursor-solve-check.png');

  await send('Page.close').catch(() => {});
  ws.close();
  if (failures.length) {
    console.error(`${failures.length} check(s) failed`);
    process.exit(1);
  }
  console.log('cursor-solve check complete');
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
