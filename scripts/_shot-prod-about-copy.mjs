/**
 * One-off production check: screenshot the About page's career/clients copy
 * on mobile (390x844 @2x) against the live site.
 */
import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.PROD_URL || 'https://hualinfeng.vercel.app/';
const CDP = 'http://127.0.0.1:9339';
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
      child.kill('SIGKILL');
    }
  } catch {}
}

async function main() {
  const browser = spawn(
    BROWSER,
    [
      '--headless=new',
      '--remote-debugging-port=9339',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'probe-prod-about-profile')}`,
      '--disable-gpu',
      '--no-first-run',
      '--window-size=390,844',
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
  let finished = false;
  ws.onclose = () => {
    if (!finished) {
      console.error('CDP websocket closed mid-run');
      process.exit(1);
    }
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
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });

  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved validation-shots/' + name);
  };
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    return r.result?.result?.value;
  };
  const scrollToText = async (text) => {
    const found = await evalJs(`(() => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node; let target = null;
      while ((node = walker.nextNode())) {
        if (node.textContent.includes(${JSON.stringify(text)})) { target = node.parentElement; break; }
      }
      if (!target) return false;
      target.scrollIntoView({ block: 'center' });
      return true;
    })()`);
    await sleep(1800);
    return found;
  };

  await send('Page.navigate', { url: BASE });
  await sleep(10000);
  await evalJs('window.dispatchEvent(new CustomEvent("linfeng-open-about"));');
  await sleep(5000);
  console.log('on about page, starting scroll capture');

  /* 1. bio paragraphs — new copy: 旅美多年 / 辗转于 */
  console.log('bio found:', await scrollToText('旅美多年的设计师'));
  await shot('prod-about-1-bio.png');

  /* 2. career — Capgemini entry with 主持公司年会 */
  console.log('career found:', await scrollToText('主持公司年会'));
  await shot('prod-about-2-career.png');

  /* 3. clients section — 部分合作客户 */
  console.log('clients found:', await scrollToText('部分合作客户'));
  await shot('prod-about-3-clients.png');

  finished = true;
  console.log('about-copy production check complete');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => {
    children.forEach(killTree);
  });
