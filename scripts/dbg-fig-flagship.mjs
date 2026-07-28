import { spawn, spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9338';
const OUT = join(ROOT, 'validation-shots');
mkdirSync(OUT, { recursive: true });
const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
process.on('exit', () =>
  children.splice(0).forEach((c) => {
    try {
      spawnSync('taskkill', ['/F', '/T', '/PID', String(c.pid)], { stdio: 'ignore' });
    } catch {}
  })
);
async function main() {
  const b = spawn(
    BROWSER,
    [
      '--headless=new',
      '--remote-debugging-port=9338',
      `--user-data-dir=${join(process.env.TEMP || ROOT, 'dbg-fig-profile')}`,
      '--disable-gpu',
      '--no-first-run',
      '--window-size=1440,900',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );
  children.push(b);
  let ok = false;
  for (let i = 0; i < 60 && !ok; i++) {
    try {
      ok = (await fetch(CDP + '/json/version')).ok;
    } catch {}
    if (!ok) await sleep(250);
  }
  const page = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
  const ws = await new Promise((res, rej) => {
    const s = new WebSocket(page.webSocketDebuggerUrl);
    s.onopen = () => res(s);
    s.onerror = rej;
  });
  let id = 0;
  const pend = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) {
      pend.get(m.id)(m);
      pend.delete(m.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((res) => {
      const i = ++id;
      pend.set(i, res);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const evalJs = async (e) => {
    const r = await send('Runtime.evaluate', { expression: e, returnByValue: true });
    return r.result?.result?.value;
  };
  const shot = async (name, clip) => {
    const r = await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64'));
    console.log('saved', name);
  };
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  await sleep(7000);
  await evalJs('window.dispatchEvent(new CustomEvent("linfeng-open-project",{detail:"manufacturing-copilot"}));');
  let count = 0;
  for (let k = 0; k < 24; k++) {
    await sleep(500);
    count = await evalJs(`document.querySelectorAll('.fig').length`);
    if (count > 0) break;
  }
  console.log('fig count', count);
  for (let k = 0; k < 8; k++) {
    await evalJs(
      `(() => { const el=document.querySelectorAll('.fig')[0]; if(el){ const y=el.getBoundingClientRect().top+window.scrollY-320; window.scrollTo({top:y,behavior:'instant'}); window.dispatchEvent(new Event('scroll')); } })()`
    );
    await sleep(250);
  }
  await sleep(2500);
  const info = await evalJs(`(() => {
    const el=document.querySelectorAll('.fig')[0];
    const host=el.closest('div[style*="border"]')||el.parentElement;
    const r=host.getBoundingClientRect();
    const cs=getComputedStyle(host);
    let chain=[]; let n=el;
    while(n&&chain.length<10){ const c=getComputedStyle(n); chain.push({tag:n.tagName, cls:String(n.className&&n.className.baseVal!==undefined?n.className.baseVal:n.className).slice(0,60), op:c.opacity, vis:c.visibility, disp:c.display}); n=n.parentElement; }
    return { rect:{x:r.x,y:r.y,w:r.width,h:r.height}, scrollY:window.scrollY, innerH:innerHeight, hostOpacity:cs.opacity, chain };
  })()`);
  console.log(JSON.stringify(info, null, 2));
  await shot('dbg-flagship-full.png');
  ws.close();
}
main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
