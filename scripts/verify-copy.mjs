/**
 * Copy-layout check for the new hero + philosophy copy.
 *
 * Boots a temporary Vite dev server on :7100 (strictPort), drives headless
 * Edge via CDP, captures hero + #philosophy at desktop (1440) and mobile
 * (390) widths into validation-shots/copy-*.png, then tears everything down.
 *
 * Usage: node scripts/verify-copy.mjs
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

const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => existsSync(p));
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
      '--remote-debugging-port=9333',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'verify-copy-profile')}`,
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

  /* locale state persists in the browser profile's localStorage across runs —
     force zh for the Chinese captures, and remove this init script before
     installing the English one below */
  const zhInit = await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `try { localStorage.removeItem('site-lang'); } catch {}`,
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
  /* wait until the app has mounted (h1 present) AND the Loader curtain
     (.loader-pct) has unmounted. Checking body text for "%" misfires on
     page content like the recruiting "94%" match cards. */
  const waitLoaded = async () => {
    const t0 = Date.now();
    while (Date.now() - t0 < 45000) {
      const ready = await evalJs(`(() => {
        const h1 = document.querySelector('h1');
        const loader = document.querySelector('.loader-pct');
        return Boolean(h1 && h1.innerText.trim().length > 0) && !loader;
      })()`);
      if (ready) break;
      await sleep(400);
    }
    await sleep(2000);
  };
  /* Lenis smooth-scroll: re-assert instant scrolls until position holds */
  const scrollToEl = async (selector, offset) => {
    for (let i = 0; i < 5; i++) {
      await evalJs(`(() => {
        const el = document.querySelector('${selector}');
        if (!el) return false;
        const y = el.getBoundingClientRect().top + window.scrollY - ${offset};
        window.scrollTo({ top: y, behavior: 'instant' });
        window.dispatchEvent(new Event('scroll'));
        return true;
      })()`);
      await sleep(600);
    }
  };

  /* --- desktop 1440 --- */
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await waitLoaded(); // vite transform + fonts + hero intro animation
  await shot('copy-1-hero-desktop.png');

  await scrollToEl('#philosophy', 40);
  await sleep(1500); // section entrance animations
  await shot('copy-2-philosophy-desktop.png');

  /* --- mobile 390 --- */
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await waitLoaded();
  await shot('copy-3-hero-mobile.png');

  await scrollToEl('#philosophy', 24);
  await sleep(1500);
  await shot('copy-4-philosophy-mobile.png');

  /* --- report the rendered copy so the check is text-verifiable too --- */
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await waitLoaded();
  const heroText = await evalJs(`document.querySelector('h1, [class*="hero" i]')?.innerText?.slice(0, 200) ?? null`);
  const philText = await evalJs(`document.getElementById('philosophy')?.innerText?.slice(0, 400) ?? null`);
  console.log('hero text:', JSON.stringify(heroText));
  console.log('philosophy text:', JSON.stringify(philText));

  /* --- English locale: localStorage 'site-lang' = 'en' before page scripts run --- */
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: zhInit.result.identifier });
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `try { localStorage.setItem('site-lang', 'en'); } catch {}`,
  });

  /* --- EN desktop 1440 --- */
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await waitLoaded();
  await shot('copy-5-hero-en-desktop.png');

  /* --- EN mobile 390 --- */
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await waitLoaded();
  await shot('copy-6-hero-en-mobile.png');

  const enHeroText = await evalJs(`document.querySelector('h1')?.innerText?.slice(0, 300) ?? null`);
  console.log('en hero text:', JSON.stringify(enHeroText));

  ws.close();
  console.log('copy verification complete');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
