/**
 * Supplementary checks for the ai-short-drama case:
 * 1) works-index overlay scrolled to the new personal tier
 * 2) EN locale detail hero
 * Reuses the dev server on :7100. Shots land in validation-shots/.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9445';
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
  console.error('No Edge/Chrome found.');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(child) {
  if (!child || !child.pid) return;
  try {
    spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' });
  } catch {}
}
process.on('exit', () => children.splice(0).forEach(killTree));

async function main() {
  const browser = spawn(
    BROWSER,
    [
      '--headless=new',
      '--remote-debugging-port=9445',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-asd2b-profile')}`,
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
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved validation-shots/' + name);
  };
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    return r.result?.result?.value;
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  /* 1 — works index, scrolled to the personal tier */
  await send('Page.navigate', { url: BASE });
  await sleep(6000);
  await evalJs(`window.dispatchEvent(new CustomEvent('linfeng-open-works-index'));`);
  await sleep(2400);
  await evalJs(`(() => {
    const overlay = document.querySelector('[role="dialog"]');
    if (overlay) overlay.scrollTop = overlay.scrollHeight;
  })()`);
  await sleep(1200);
  await shot('asd-10-works-index-personal.png');
  await evalJs(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));`);
  await sleep(800);

  /* 2 — EN locale hero */
  await evalJs(`(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'EN');
    if (btn) btn.click();
  })()`);
  await sleep(1600);
  await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"ai-short-drama"}));`);
  await sleep(2600);
  await shot('asd-11-en-hero.png');

  /* 3 — EN archive row */
  await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"ai-short-drama"}));`);
  await sleep(500);
  const back = await evalJs(`(() => {
    const b = [...document.querySelectorAll('button')].find((x) => /back/i.test(x.textContent));
    if (b) { b.click(); return true; }
    return false;
  })()`);
  console.log('clicked back:', back);
  await sleep(1800);
  await evalJs(`(() => {
    const rows = [...document.querySelectorAll('h3')].filter((h) => h.textContent.trim() === 'JuChuang AI');
    if (rows[0]) window.scrollTo({ top: rows[0].getBoundingClientRect().top + window.scrollY - 420, behavior: 'instant' });
    window.dispatchEvent(new Event('scroll'));
  })()`);
  await sleep(2200);
  await shot('asd-12-en-archive.png');

  ws.close();
  console.log('supplementary shots complete');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
