/**
 * Interactive check for the Copilot detail demo:
 *   1. type into the agent input and click 送出
 *   2. capture the multi-step "thinking" status mid-flight
 *   3. after the reply lands, assert the input is cleared and 送出 is disabled
 *   4. also capture the showcase bar: question typed (lit) vs after send (cleared/dim)
 *
 *   node scripts/verify-copilot.mjs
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
if (!BROWSER) { console.error('No Edge/Chrome found.'); process.exit(1); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function cleanup() {
  for (const c of children.splice(0)) {
    try { spawnSync('taskkill', ['/F', '/T', '/PID', String(c.pid)], { stdio: 'ignore' }); } catch {}
  }
}
process.on('exit', cleanup);
process.on('SIGINT', () => process.exit(130));
process.on('SIGTERM', () => process.exit(143));

async function serverUp() {
  try { return (await fetch(BASE, { signal: AbortSignal.timeout(1500) })).ok; } catch { return false; }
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

  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9333',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'shot-copilot-profile')}`,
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
  const send = (method, params = {}) => new Promise((res) => {
    const id = ++msgId; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved validation-shots/' + name);
  };
  const evalJs = async (expression) =>
    (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.result?.value;
  const waitFor = async (expr, timeoutMs = 12000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      if (await evalJs(expr)) return true;
      await sleep(300);
    }
    return false;
  };
  const failures = [];
  const check = (label, ok) => {
    console.log(`${ok ? 'PASS' : 'FAIL'} — ${label}`);
    if (!ok) failures.push(label);
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await sleep(6500);

  /* open the manufacturing-copilot detail and mount the live demo */
  await evalJs('window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"manufacturing-copilot"}));');
  const playUp = await waitFor(`(() => {
    const b = document.querySelector('[data-demo-play]');
    if (b) { b.click(); return true; }
    return false;
  })()`);
  if (!playUp) throw new Error('detail play button did not appear');
  const agentUp = await waitFor(`Boolean(document.querySelector('.copilot-agent input'))`);
  if (!agentUp) throw new Error('interactive copilot did not mount');
  await evalJs('document.querySelector(".copilot-agent")?.scrollIntoView({ block: "center" });');
  await sleep(800);

  /* send button must start inactive */
  const btnDisabledAtStart = await evalJs(`(() => {
    const b = [...document.querySelectorAll('.copilot-agent button')].find((x) => x.textContent.includes('送出'));
    return b ? b.disabled : null;
  })()`);
  check('送出 starts disabled with empty input', btnDisabledAtStart === true);

  /* type a question through the native setter so React sees it */
  await evalJs(`(() => {
    const el = document.querySelector('.copilot-agent input');
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(el, '幫我生成一版調參方案');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await sleep(400);
  const btnEnabledAfterTyping = await evalJs(`(() => {
    const b = [...document.querySelectorAll('.copilot-agent button')].find((x) => x.textContent.includes('送出'));
    return b ? !b.disabled : null;
  })()`);
  check('送出 activates once input has text', btnEnabledAfterTyping === true);

  /* click send, then catch the thinking pipeline mid-flight */
  await evalJs(`[...document.querySelectorAll('.copilot-agent button')].find((x) => x.textContent.includes('送出'))?.click();`);
  await sleep(350);
  const inputClearedImmediately = await evalJs(`document.querySelector('.copilot-agent input')?.value === ''`);
  check('input clears right after send', inputClearedImmediately === true);
  const btnResetAfterSend = await evalJs(`(() => {
    const b = [...document.querySelectorAll('.copilot-agent button')].find((x) => x.textContent.includes('送出'));
    return b ? b.disabled : null;
  })()`);
  check('送出 resets to disabled after send', btnResetAfterSend === true);

  const thinkingUp = await waitFor(`(document.body.textContent || '').includes('COPILOT · THINKING')`, 4000);
  check('thinking status component appears before the reply', thinkingUp);
  await sleep(1300); // mid-pipeline: some steps done, some pending
  await shot('copilot-interactive-1-thinking.png');

  /* wait for the actual reply bubble to finish typing */
  const replyDone = await waitFor(`(() => {
    const t = document.body.textContent || '';
    return !t.includes('COPILOT · THINKING') && t.includes('COPILOT · LOG');
  })()`, 20000);
  check('actual reply bubble follows the thinking steps', replyDone);
  await sleep(1200);
  await shot('copilot-interactive-2-replied.png');

  /* single-shot action chips: clicking one collapses the bubble's whole set */
  const chipsUp = await waitFor(`Boolean(document.querySelector('.copilot-msg-actions button'))`, 20000);
  check('reply exposes action chips', chipsUp);
  await evalJs(`(() => {
    const sets = [...document.querySelectorAll('.copilot-msg-actions')];
    const target = sets[sets.length - 1];
    if (!target) return;
    target.setAttribute('data-chip-target', '1');
    target.querySelector('button')?.click();
  })()`);
  await sleep(900);
  const chipsGone = await evalJs(`(() => {
    const el = document.querySelector('[data-chip-target]');
    return !!el && getComputedStyle(el).opacity === '0';
  })()`);
  check('clicked bubble action chips collapse away', chipsGone === true);
  await shot('copilot-interactive-3-actions-consumed.png');

  ws.close();
  if (failures.length > 0) {
    console.error(`interactive verification FAILED: ${failures.join('; ')}`);
    process.exit(1);
  }
  console.log('interactive verification complete');
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
