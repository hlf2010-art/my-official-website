/**
 * Visual regression check for the top navigation bars + RecruitingShowcase keyframes.
 *
 * Usage: npm run verify:visual
 *
 * Boots a temporary Vite dev server (or reuses one already on :7100),
 * drives headless Edge via CDP, and captures:
 *   1. homepage + project-detail top bar (transparent vs scrolled/blurred)
 *   2. RecruitingShowcase scroll keyframes at p≈0.85 / 0.92 / 1.0, with DOM
 *      assertions: the Skill Map cascade must fully land (90 / 78 / 84)
 *      before the chat sheet covers the card at p≈0.9, and the finale
 *      must show the chat + match cards.
 *   3. Interactive scoring model: rejecting c4 as "Not senior enough" must
 *      re-weight c3 to 86% — on desktop (1440px) and mobile (390px stacked
 *      layout), plus a mobile horizontal-overflow guard.
 * Everything is torn down on exit. Screenshots land in validation-shots/.
 * Exits non-zero when any DOM assertion fails.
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
  /* 1. Dev server: reuse an existing one, otherwise boot a temporary Vite */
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

  /* 2. Headless browser with CDP */
  const browser = spawn(
    BROWSER,
    [
      '--headless=new',
      '--remote-debugging-port=9333',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'verify-visual-profile')}`,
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
  await sleep(6000); // vite transform + fonts + intro animations

  await shot('1-home-top.png');

  await evalJs('window.scrollTo(0, 700); window.dispatchEvent(new Event("scroll"));');
  await sleep(1000);
  await shot('2-home-scrolled.png');

  await evalJs(
    'window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"manufacturing-copilot"}));'
  );
  await sleep(3000);
  await shot('3-detail-top.png');

  await evalJs('window.scrollTo(0, 600); window.dispatchEvent(new Event("scroll"));');
  await sleep(1000);
  await shot('4-detail-scrolled.png');

  /* 3. RecruitingShowcase scroll keyframes — the Skill Map cascade must fully
        land before the chat sheet rises at p≈0.9 and covers the card */
  await send('Page.navigate', { url: BASE });
  await sleep(6000); // fresh load: vite transform + fonts + intro animations

  const trackFound = await evalJs(`(() => {
    /* locate the recruiting subtree via a stable marker, then climb to its
       vh-sized scroll track — other showcases (Copilot/Briefing) have
       their own tall tracks and must not be matched */
    const marker = document.querySelector('.recruit-radar-card');
    if (!marker) return false;
    let el = marker;
    while (el && !/^\\d+vh$/.test(el.style?.height || '')) el = el.parentElement;
    if (el) window.__recruitTrack = el;
    return Boolean(el);
  })()`);
  if (!trackFound) throw new Error('RecruitingShowcase track (vh-sized ancestor of .recruit-radar-card) not found on homepage');

  /* Lenis keeps its own scroll target and can pull the position back —
     re-assert instant scrolls until the *measured* raw progress holds at q,
     then let the gsap ticker smoothing snap to it */
  const scrollToProgress = async (q) => {
    const t0 = Date.now();
    let raw = null;
    while (Date.now() - t0 < 15000) {
      await evalJs(`(() => {
        const t = window.__recruitTrack;
        const y = t.getBoundingClientRect().top + window.scrollY + ${q} * (t.offsetHeight - window.innerHeight);
        window.scrollTo({ top: y, behavior: 'instant' });
        window.dispatchEvent(new Event('scroll'));
      })()`);
      await sleep(500);
      raw = await evalJs(`(() => {
        const t = window.__recruitTrack;
        const docTop = t.getBoundingClientRect().top + window.scrollY;
        return (window.scrollY - docTop) / (t.offsetHeight - window.innerHeight);
      })()`);
      if (raw !== null && Math.abs(raw - q) < 0.002) break;
    }
    if (raw === null || Math.abs(raw - q) >= 0.002) {
      console.log(`warn: scroll progress settled at ${raw}, target ${q}`);
    }
    await sleep(1500); // smoothing snaps within ~0.8s once raw is stable
    return raw;
  };

  const failures = [];
  const check = (label, ok) => {
    console.log(`${ok ? 'PASS' : 'FAIL'} — ${label}`);
    if (!ok) failures.push(label);
  };

  /* poll a page expression until truthy — animations, Lenis smoothing and
     React mounts all have jitter; fixed sleeps alone are flaky */
  const waitFor = async (expr, timeoutMs = 12000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      if (await evalJs(expr)) return true;
      await sleep(400);
    }
    return false;
  };

  const KEYFRAMES = [
    { q: 0.85, name: '5-recruit-p085-cascade.png', asserts: null },
    {
      q: 0.92,
      name: '6-recruit-p092-skillmap-done.png',
      asserts: async () => {
        const vals = await evalJs(`[...document.querySelectorAll('.recruit-radar-card span')]
          .map((s) => s.textContent.trim())
          .filter((t) => /^\\d+$/.test(t))`);
        check('Skill Map cascade fully landed by p=0.92 (90/78/84)',
          JSON.stringify(vals) === JSON.stringify(['90', '78', '84']));
      },
    },
    {
      q: 1.0,
      name: '7-recruit-p100-finale.png',
      asserts: async () => {
        const ok = await waitFor(`(() => {
          const t = document.body.textContent || '';
          return t.includes('Meet your') && t.includes('94%');
        })()`);
        check('finale shows chat sheet + match cards at p=1.0', ok);
      },
    },
  ];

  for (const kf of KEYFRAMES) {
    await scrollToProgress(kf.q);
    await shot(kf.name);
    if (kf.asserts) await kf.asserts();
  }

  /* 4. Interactive scoring model — rejecting c4 as "Not senior enough"
        must raise Experience's weight and lift c3 (deepest experience)
        from 85% to 86%, all derived from the dimension model */
  await evalJs(
    'window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"recruiting-platform"}));'
  );
  /* Detail demo uses a facade: poster first, live demo mounts on play */
  const playUp = await waitFor(`(() => {
    const b = document.querySelector('[data-demo-play]');
    if (b) { b.click(); return true; }
    return false;
  })()`);
  if (!playUp) throw new Error('detail play button (recruiting-platform) did not appear');
  const boardUp = await waitFor(`[...document.querySelectorAll('.recruit-grid div')]
    .some((d) => d.childElementCount === 0 && d.textContent.trim() === 'Lily Tang')`);
  if (!boardUp) throw new Error('interactive demo (recruiting-platform) did not mount');
  await evalJs('document.querySelector(".recruit-split")?.scrollIntoView({ block: "center" });');
  await sleep(1200);

  /* a candidate name can also appear as a leaf in the chat/compare panel —
     only accept the leaf whose near ancestors form a real card (has both
     'View Profile' and 'Not a Fit' buttons); the bounded climb (6 levels,
     card root is 3 above the name) can never reach a shared panel ancestor */
  const cardOf = (name) => `(() => {
    const leaves = [...document.querySelectorAll('.recruit-grid div')]
      .filter((d) => d.childElementCount === 0 && d.textContent.trim() === '${name}');
    for (const nameEl of leaves) {
      let el = nameEl;
      for (let i = 0; i < 6 && el; i++, el = el.parentElement) {
        const btns = [...el.querySelectorAll('button')].map((b) => b.textContent.trim());
        if (btns.includes('View Profile') && btns.includes('Not a Fit')) return el;
      }
    }
    return null;
  })()`;

  const rejectClicked = await evalJs(`(() => {
    const card = ${cardOf('Lily Tang')};
    if (!card) return false;
    [...card.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Not a Fit')?.click();
    return true;
  })()`);
  if (!rejectClicked) throw new Error('c4 card (Lily Tang) not found in interactive demo');
  await sleep(500);

  await evalJs(`[...document.querySelectorAll('button')]
    .find((b) => b.textContent.trim() === 'Not senior enough')?.click();`);
  await sleep(2800); // chat reply + model commit at 720ms + 650ms score tween
  await shot('8-recruit-interactive-reject.png');

  const c3Score = await evalJs(`(() => {
    const card = ${cardOf('Corey Wang')};
    if (!card) return null;
    return [...card.querySelectorAll('div')]
      .map((d) => (d.childElementCount === 0 ? d.textContent.trim() : ''))
      .find((t) => /^\\d+%$/.test(t)) ?? null;
  })()`);
  check('weighted model re-weights on reject: c3 = 86% after "Not senior enough"', c3Score === '86%');

  /* 5. Mobile viewport (390px) — same reject flow under the stacked
        .recruit-split column layout, plus a horizontal-overflow guard */
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  await sleep(6000);
  await evalJs(
    'window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"recruiting-platform"}));'
  );
  /* Detail demo uses a facade: poster first, live demo mounts on play */
  const mobilePlayUp = await waitFor(`(() => {
    const b = document.querySelector('[data-demo-play]');
    if (b) { b.click(); return true; }
    return false;
  })()`);
  if (!mobilePlayUp) throw new Error('detail play button (recruiting-platform, mobile) did not appear');
  const mobileBoardUp = await waitFor(`[...document.querySelectorAll('.recruit-grid div')]
    .some((d) => d.childElementCount === 0 && d.textContent.trim() === 'Lily Tang')`);
  if (!mobileBoardUp) throw new Error('interactive demo (recruiting-platform, mobile) did not mount');

  /* scrollIntoView gets swallowed by Lenis under mobile emulation —
     re-assert instant window scrolls against live element geometry */
  const scrollToEl = async (elExpr, offset) => {
    for (let i = 0; i < 4; i++) {
      await evalJs(`(() => {
        const el = ${elExpr};
        if (!el) return false;
        const y = el.getBoundingClientRect().top + window.scrollY - ${offset};
        window.scrollTo({ top: y, behavior: 'instant' });
        window.dispatchEvent(new Event('scroll'));
        return true;
      })()`);
      await sleep(600);
    }
  };

  await scrollToEl('document.querySelector(".recruit-wb")', 8);
  await shot('9-recruit-mobile-employer.png');

  const mobileReject = await evalJs(`(() => {
    const card = ${cardOf('Lily Tang')};
    if (!card) return false;
    [...card.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Not a Fit')?.click();
    return true;
  })()`);
  if (!mobileReject) throw new Error('c4 card (Lily Tang) not found in mobile demo');
  await sleep(500);
  await evalJs(`[...document.querySelectorAll('button')]
    .find((b) => b.textContent.trim() === 'Not senior enough')?.click();`);
  await sleep(2800);
  await scrollToEl('document.querySelector(".recruit-wb")', 8);
  await shot('10-recruit-mobile-reject.png');

  const c3Mobile = await evalJs(`(() => {
    const card = ${cardOf('Corey Wang')};
    if (!card) return null;
    return [...card.querySelectorAll('div')]
      .map((d) => (d.childElementCount === 0 ? d.textContent.trim() : ''))
      .find((t) => /^\\d+%$/.test(t)) ?? null;
  })()`);
  check('mobile: weighted model re-weights on reject (c3 = 86%)', c3Mobile === '86%');

  const overflow = await evalJs('document.scrollingElement.scrollWidth - window.innerWidth');
  check('mobile: no horizontal overflow after re-weight', typeof overflow === 'number' && overflow <= 1);

  ws.close();
  if (failures.length > 0) {
    console.error(`visual verification FAILED: ${failures.length} assertion(s): ${failures.join('; ')}`);
    process.exit(1);
  }
  console.log('visual verification complete');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
