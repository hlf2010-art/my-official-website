/**
 * Baseline capture: DeckBuddy interactive demo (BriefingInteractive) stages.
 * Boots/reuses Vite on :7100, opens briefing-agent detail, activates the live
 * demo, then walks the guided flow and screenshots each stage.
 *
 * Usage: node scripts/capture-brix.mjs
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9335';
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
  if (await serverUp()) console.log('reusing dev server on :7100');
  else {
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
    '--headless=new', '--remote-debugging-port=9335',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'capture-brix-profile')}`,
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
  try { page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json(); }
  catch { page = (await (await fetch(CDP + '/json/list')).json()).find((t) => t.type === 'page'); }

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

  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved', name);
  };

  const clickByText = (text, tag = 'button') => evalJs(`(() => {
    const els = [...document.querySelectorAll('${tag}')];
    const el = els.find((b) => b.textContent.trim().includes(${JSON.stringify(text)}));
    if (!el) return 'MISS:${text}';
    el.click();
    return 'ok';
  })()`);

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await sleep(6000);
  await evalJs(`window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"briefing-agent"}));`);
  await sleep(2500);

  /* scroll the demo facade into view and activate */
  await evalJs(`document.getElementById('project-demo')?.scrollIntoView({ block: 'center' });`);
  await sleep(800);
  await evalJs(`document.querySelector('button[data-demo-play]')?.click()`);
  await sleep(1200);
  await shot('brix-1-initial.png'); /* typing / intro beat */

  /* first question settles */
  await sleep(1200);
  await shot('brix-1b-first-question.png');

  /* answer the three consultant questions (first option each) — each answer
     now has an acknowledge beat before the next question arrives */
  await clickByText('CFO · 关注成本与回报');
  await sleep(2100);
  await shot('brix-2a-q2.png');
  await clickByText('先压毛利换份额');
  await sleep(2100);
  await clickByText('市场数据.xlsx + 访谈纪要');
  await sleep(1800);
  await shot('brix-2-answered.png');

  /* start generation, catch the narrated drafting mid-way */
  await clickByText('生成初稿');
  await sleep(1500);
  await shot('brix-3-generating.png');
  await sleep(2600);
  await shot('brix-4-decision.png');

  /* choose layout A and confirm */
  await clickByText('A · 左右分栏 · 观点 + 证据');
  await sleep(500);
  await clickByText('确认并应用');
  await sleep(1100);
  await shot('brix-5-stamped.png');

  /* export: render pass first, then the real file row */
  await clickByText('导出 PPTX');
  await sleep(900);
  await shot('brix-6-exporting.png');
  await sleep(1600);
  await shot('brix-7-file-ready.png');
  await clickByText('保存到本地');
  await sleep(900);
  await shot('brix-8-exported.png');

  /* persona: partner (fresh interview) */
  await clickByText('Partner');
  await sleep(2400);
  await shot('brix-9-partner.png');

  ws.close();
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
