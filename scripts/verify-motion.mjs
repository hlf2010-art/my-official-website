/**
 * Motion feature validation — hero entrance choreography, magnetic hover,
 * custom cursor states, and scroll-out parallax.
 *
 * Usage: node scripts/verify-motion.mjs
 *
 * Boots a temporary Vite dev server (or reuses one on :7100), drives
 * headless Edge via CDP, asserts DOM/state, and saves screenshots to
 * validation-shots/. Exits non-zero when any assertion fails.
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
const failures = [];

function check(name, cond, detail = '') {
  if (cond) {
    console.log(`  ✓ ${name}`);
  } else {
    console.log(`  ✗ ${name} ${detail}`);
    failures.push(name);
  }
}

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
  /* 1. Dev server */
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

  /* 2. Headless browser */
  const browser = spawn(
    BROWSER,
    [
      '--headless=new',
      '--remote-debugging-port=9334',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'verify-motion-profile')}`,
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
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (r.result?.exceptionDetails) {
      console.log('  JS exception:', JSON.stringify(r.result.exceptionDetails).slice(0, 300));
    }
    return r.result?.result?.value;
  };
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved validation-shots/' + name);
  };
  const moveMouse = async (x, y) => {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  /* ————— 3. Hero entrance choreography ————— */
  console.log('\n[1] Hero entrance');
  await send('Page.navigate', { url: BASE });

  /* Poll until the split spans mount (they render behind the loader), then
   * wait for the loader curtain to finish lifting — the entrance starts at
   * the reveal, so right after the curtain leaves we are mid-entrance. */
  let mounted = false;
  for (let i = 0; i < 120 && !mounted; i++) {
    mounted = await evalJs(`document.querySelectorAll('.char-mask').length > 0`);
    if (!mounted) await sleep(100);
  }
  check('wordmark split into masked chars', mounted);
  let loaderGone = false;
  for (let i = 0; i < 120 && !loaderGone; i++) {
    loaderGone = await evalJs(`document.querySelector('.loader-root') === null`);
    if (!loaderGone) await sleep(100);
  }
  check('loader curtain lifted and unmounted', loaderGone);
  await shot('motion-1-entrance-mid.png');

  const splitInfo = await evalJs(`(() => {
    const h2 = document.querySelector('#hero-section h2');
    const label = h2?.getAttribute('aria-label') ?? '';
    const expected = Array.from(label).filter((c) => c !== ' ').length;
    return {
      label,
      masks: document.querySelectorAll('.char-mask').length,
      inners: document.querySelectorAll('.char-inner').length,
      lines: document.querySelectorAll('.line-inner').length,
      expected,
    };
  })()`);
  console.log('  wordmark:', JSON.stringify(splitInfo));
  check('char count matches aria-label', splitInfo?.masks === splitInfo?.expected && splitInfo?.inners === splitInfo?.expected, `got ${splitInfo?.masks}, want ${splitInfo?.expected}`);
  check('title split into masked lines', splitInfo?.lines >= 1);

  /* mid-entrance: at least one char still displaced (or already settled if
   * the poll was slow — then this check is informational only) */
  const midState = await evalJs(`(() => {
    const el = document.querySelector('.char-inner');
    return getComputedStyle(el).transform;
  })()`);
  console.log('  mid-entrance first char transform:', midState);

  await sleep(3500); // let the full timeline settle
  const settled = await evalJs(`(() => {
    const bad = [];
    document.querySelectorAll('.char-inner, .line-inner').forEach((el) => {
      const t = getComputedStyle(el).transform;
      if (t !== 'none' && t !== 'matrix(1, 0, 0, 1, 0, 0)') bad.push(t);
    });
    const desc = document.querySelector('#hero-section h1')?.nextElementSibling;
    return { bad, descOpacity: desc ? getComputedStyle(desc).opacity : 'n/a' };
  })()`);
  check('all chars/lines settled to identity after entrance', settled?.bad?.length === 0, JSON.stringify(settled?.bad?.slice(0, 2)));
  await shot('motion-2-entrance-done.png');

  /* ————— 4. Custom cursor ————— */
  console.log('\n[2] Custom cursor');
  await moveMouse(700, 450);
  await sleep(400);
  const cursorBoot = await evalJs(`(() => ({
    bodyOn: document.body.classList.contains('custom-cursor-on'),
    layers: document.querySelectorAll('.cc-pos').length,
    ringVisible: getComputedStyle(document.querySelectorAll('.cc-pos')[0]).opacity,
  }))()`);
  check('cursor layers mounted (dot + ring)', cursorBoot?.layers === 2, `got ${cursorBoot?.layers}`);
  check('body custom-cursor-on class set', cursorBoot?.bodyOn === true);
  check('cursor visible after first move', Number(cursorBoot?.ringVisible) > 0.9, `opacity=${cursorBoot?.ringVisible}`);

  /* hover the hero CTA → link state */
  const ctaBox = await evalJs(`(() => {
    const b = document.querySelector('.cta-btn');
    const r = b.getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
  })()`);
  await moveMouse(ctaBox.x - 90, ctaBox.y); // approach from afar so mouseover fires
  await sleep(120);
  await moveMouse(ctaBox.x, ctaBox.y);
  await sleep(500);
  const linkState = await evalJs(`document.querySelector('.cc-ring')?.className ?? ''`);
  check('ring enters link state over CTA', linkState.includes('cc-link'), linkState);
  await shot('motion-3-cursor-link.png');

  /* ————— 5. Magnetic pull ————— */
  console.log('\n[3] Magnetic CTA');
  const pull = await evalJs(`(() => {
    const wrap = document.querySelector('.cta-btn').parentElement;
    return getComputedStyle(wrap).transform;
  })()`);
  check('CTA wrapper pulled toward cursor', pull !== 'none' && pull !== 'matrix(1, 0, 0, 1, 0, 0)', pull);

  await moveMouse(1250, 780); // leave the radius → spring back
  await sleep(1600);
  const released = await evalJs(`(() => {
    const wrap = document.querySelector('.cta-btn').parentElement;
    const t = getComputedStyle(wrap).transform;
    if (t === 'none') return { t, max: 0 };
    const m = t.match(/matrix\\(([^)]+)\\)/);
    const parts = m ? m[1].split(',').map(Number) : [1,0,0,1,0,0];
    return { t, max: Math.max(Math.abs(parts[4] || 0), Math.abs(parts[5] || 0)) };
  })()`);
  check('CTA springs back after cursor leaves', released.max < 1.5, released.t);

  /* ————— 6. Archive row → view pill ————— */
  console.log('\n[4] Cursor view pill on archive rows');
  const rowBox = await evalJs(`(() => {
    const row = document.querySelector('[data-cursor="view"]');
    if (!row) return null;
    row.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = row.getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
  })()`);
  check('archive rows carry data-cursor="view"', Boolean(rowBox));
  if (rowBox) {
    await sleep(800); // let Lenis settle after scrollIntoView
    const rowBox2 = await evalJs(`(() => {
      const row = document.querySelector('[data-cursor="view"]');
      const r = row.getBoundingClientRect();
      return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
    })()`);
    await moveMouse(rowBox2.x, rowBox2.y - 120);
    await sleep(150);
    await moveMouse(rowBox2.x, rowBox2.y);
    await sleep(600);
    const viewState = await evalJs(`(() => ({
      cls: document.querySelector('.cc-ring')?.className ?? '',
      label: document.querySelector('.cc-label')?.textContent ?? '',
    }))()`);
    check('ring morphs to view pill over archive row', viewState.cls.includes('cc-view'), viewState.cls);
    check('pill shows a label', viewState.label.length > 0, viewState.label);
    await shot('motion-4-cursor-view.png');
  }

  /* ————— 7. Scroll-out parallax ————— */
  console.log('\n[5] Hero scroll-out parallax');
  await send('Page.navigate', { url: BASE });
  await sleep(6500); // loader + full entrance
  /* Lenis pulls native scrolls back — re-assert until it holds */
  for (let i = 0; i < 15; i++) {
    await evalJs('window.scrollTo({ top: 420, behavior: "instant" });');
    await sleep(120);
    const y = await evalJs('window.scrollY');
    if (y > 380 && y < 460) break;
  }
  await sleep(600);
  const parallax = await evalJs(`(() => {
    const cols = document.querySelectorAll('#hero-section section > div > div');
    const left = cols[0], right = cols[1];
    if (!left || !right) return null;
    return {
      y: window.scrollY,
      leftT: getComputedStyle(left).transform,
      leftO: Number(getComputedStyle(left).opacity),
      rightT: getComputedStyle(right).transform,
      rightO: Number(getComputedStyle(right).opacity),
    };
  })()`);
  console.log('  parallax state:', JSON.stringify(parallax));
  check('scroll held inside hero', parallax && parallax.y > 300, `y=${parallax?.y}`);
  if (parallax) {
    check('left column fading', parallax.leftO < 0.95, `opacity=${parallax.leftO}`);
    check('right column fading faster than left', parallax.rightO < parallax.leftO, `${parallax.rightO} vs ${parallax.leftO}`);
  }
  await shot('motion-5-parallax.png');

  /* ————— 8. Reduced-motion degrade ————— */
  console.log('\n[6] prefers-reduced-motion degrade');
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  await send('Page.navigate', { url: BASE });
  await sleep(4500);
  const reduced = await evalJs(`(() => {
    const el = document.querySelector('.char-inner');
    const t = el ? getComputedStyle(el).transform : 'missing';
    const st = window.__stCount ?? (window.ScrollTrigger ? 'exposed' : undefined);
    return { charTransform: t, cursorLayers: document.querySelectorAll('.cc-pos').length };
  })()`);
  check('reduced motion: chars render untransformed', reduced?.charTransform === 'none' || reduced?.charTransform === 'matrix(1, 0, 0, 1, 0, 0)', reduced?.charTransform);
  check('reduced motion: custom cursor not mounted', reduced?.cursorLayers === 0, `layers=${reduced?.cursorLayers}`);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: '' }] });

  /* ————— summary ————— */
  console.log('\n————————————————————————————');
  if (failures.length) {
    console.log(`FAILED: ${failures.length} check(s): ${failures.join(' | ')}`);
    process.exit(1);
  }
  console.log('All motion checks passed.');
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
