/**
 * About-page journey verification.
 *
 * Boots (or reuses) a Vite dev server on :7100, drives headless Edge/Chrome
 * via CDP, opens the standalone About page and captures the journey at key
 * scroll fractions: Nanjing 1994 → mid-Pacific roll → Raleigh 2011 →
 * mid-leg-3 → Shanghai 2018 + present, plus the bio/career sections and a
 * mobile viewport pass. Screenshots land in validation-shots/.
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
function cleanup() {
  for (const c of children.splice(0)) killTree(c);
}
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
    for (let i = 0; i < 80 && !up; i++) {
      await sleep(500);
      up = await serverUp();
    }
    if (!up) throw new Error('Vite dev server did not start');
    console.log('vite dev server up on :7100');
  }

  const browser = spawn(
    BROWSER,
    [
      '--headless=new',
      '--remote-debugging-port=9334',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'verify-about-profile')}`,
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
    try {
      const r = await fetch(CDP + '/json/version');
      devtools = r.ok;
    } catch {}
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
  /* A renderer crash closes the socket; fail loudly instead of letting the
   * event loop drain into a silent exit-0. */
  ws.onclose = () => {
    console.error('CDP websocket closed mid-run (renderer crash?)');
    process.exit(1);
  };

  let msgId = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((res) => {
      const id = ++msgId;
      pending.set(id, res);
      ws.send(JSON.stringify({ id, method, params }));
    });

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved validation-shots/' + name);
  };
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    return r.result?.result?.value;
  };

  await send('Page.navigate', { url: BASE });
  await sleep(6500);

  /* Home teaser: the itinerary strip should be live on the homepage */
  await evalJs(`(() => {
    const el = document.getElementById('experience');
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 40, behavior: 'instant' });
    window.dispatchEvent(new Event('scroll'));
  })()`);
  await sleep(1200);
  await shot('a0-home-teaser.png');

  /* Open the About page through the app's own event bridge */
  await evalJs('window.dispatchEvent(new CustomEvent("linfeng-open-about"));');
  await sleep(2500);

  /* Scroll to a journey fraction through the app's own dev hooks: exact pin
   * geometry from the live ScrollTrigger, and Lenis-aware scrolling so the
   * smooth-scroll engine does not fight the jump (it does on touch).
   * Late layout shifts (webfonts, canvas init) can move the pin mid-settle,
   * so re-issue the jump until the measured progress is stable on target. */
  const goProgress = async (p) => {
    let cur = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      await evalJs(`(() => {
        const st = window.__aboutST;
        const y = st ? st.start + ${p} * (st.end - st.start) : 40 + ${p} * 3.3 * window.innerHeight;
        const lenis = window.__lenis && window.__lenis.current;
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo({ top: y, behavior: 'instant' });
        window.dispatchEvent(new Event('scroll'));
      })()`);
      let last = -1;
      let stable = 0;
      for (let i = 0; i < 20; i++) {
        await sleep(200);
        cur = await evalJs('window.__aboutST ? +window.__aboutST.progress.toFixed(4) : null');
        if (cur !== null && last !== null && Math.abs(cur - last) < 0.002) {
          stable += 1;
          if (stable >= 2) break;
        } else {
          stable = 0;
        }
        last = cur;
      }
      if (cur === null || Math.abs(cur - p) < 0.01) break;
    }
    return cur;
  };

  const cityText = async () =>
    evalJs(`(() => {
      const el = document.querySelector('.about-city-in p');
      return el ? el.textContent.trim() : '';
    })()`);

  let ap = await goProgress(0.0);
  await shot('a1-journey-start-nanjing.png');
  console.log('p=0.00 actual=' + ap + ' city:', await cityText());

  ap = await goProgress(0.19);
  await shot('a2-journey-mid-pacific.png');
  console.log('p=0.19 actual=' + ap + ' city:', await cityText());

  ap = await goProgress(0.34);
  await shot('a3-journey-raleigh.png');
  console.log('p=0.34 actual=' + ap + ' city:', await cityText());

  ap = await goProgress(0.76);
  await shot('a4-journey-return-leg.png');
  console.log('p=0.76 actual=' + ap + ' city:', await cityText());

  ap = await goProgress(0.97);
  await shot('a5-journey-shanghai-present.png');
  console.log('p=0.97 actual=' + ap + ' city:', await cityText());

  /* Below the hero: bio + career sections */
  await evalJs(`(() => {
    const st = window.__aboutST;
    const base = st ? st.end : 40 + 3.3 * window.innerHeight;
    window.scrollTo({ top: base + window.innerHeight * 1.4, behavior: 'instant' });
    window.dispatchEvent(new Event('scroll'));
  })()`);
  await sleep(1200);
  await shot('a6-about-bio.png');

  await evalJs(`(() => {
    window.scrollTo({ top: document.body.scrollHeight - window.innerHeight * 1.6, behavior: 'instant' });
    window.dispatchEvent(new Event('scroll'));
  })()`);
  await sleep(1200);
  await shot('a7-about-career.png');

  /* Mobile pass — stacked layout, mid-journey */
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(6500);
  await evalJs('window.dispatchEvent(new CustomEvent("linfeng-open-about"));');
  await sleep(2500);
  ap = await goProgress(0.19);
  await shot('a8-mobile-mid-pacific.png');
  console.log('mobile p=0.19 actual=' + ap + ' city:', await cityText());

  /* Corridor-crop checks: cluster at origin, SF hold, finale */
  ap = await goProgress(0.0);
  await shot('a9-mobile-nanjing.png');
  console.log('mobile p=0.00 actual=' + ap + ' city:', await cityText());

  ap = await goProgress(0.61);
  await shot('a10-mobile-sanfrancisco.png');
  console.log('mobile p=0.61 actual=' + ap + ' city:', await cityText());

  ap = await goProgress(0.97);
  await shot('a11-mobile-shanghai.png');
  console.log('mobile p=0.97 actual=' + ap + ' city:', await cityText());

  ws.close();
  console.log('about verification complete');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
