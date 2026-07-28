/** Why doesn't .brix-brand{display:none} @<=520 apply on the live detail page?
 *  Dump matchMedia + computed styles + a stylesheet scan at 390px. */
import { spawn, spawnSync } from 'child_process';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://localhost:7100/';
const CDP = 'http://127.0.0.1:9455';
const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
function killTree(child) {
  if (!child || !child.pid) return;
  try { spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' }); } catch {}
}
process.on('exit', () => { for (const c of children.splice(0)) killTree(c); });

async function serverUp() {
  try { const r = await fetch(BASE, { signal: AbortSignal.timeout(1500) }); return r.ok; }
  catch { return false; }
}

async function main() {
  if (!(await serverUp())) {
    const vite = spawn(process.execPath,
      [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '7100', '--strictPort', '--host', '127.0.0.1'],
      { cwd: ROOT, stdio: ['pipe', 'ignore', 'ignore'] });
    children.push(vite);
    let up = false;
    for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = await serverUp(); }
    if (!up) throw new Error('vite did not start');
  }
  const browser = spawn(BROWSER, [
    '--headless=new', '--remote-debugging-port=9455',
    `--user-data-dir=${join(process.env.TEMP || ROOT, 'tablet-fix3-profile')}`,
    '--disable-gpu', '--no-first-run', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);
  let devtools = false;
  for (let i = 0; i < 60 && !devtools; i++) {
    try { const r = await fetch(CDP + '/json/version'); devtools = r.ok; } catch {}
    if (!devtools) await sleep(250);
  }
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
    s.onopen = () => res(s); s.onerror = rej;
  });
  let msgId = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) =>
    new Promise((res) => { const id = ++msgId; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) console.log('[EVAL ERR]', JSON.stringify(r.result.exceptionDetails).slice(0, 400));
    return r.result?.result?.value;
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: BASE });
  for (let i = 0; i < 40; i++) {
    if (await evaluate(`!!document.querySelector('#live-demos')`)) break;
    await sleep(500);
  }
  let opened = false;
  for (let i = 0; i < 40 && !opened; i++) {
    if (i % 4 === 0) await evaluate(`window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: 'briefing-agent' }))`);
    await sleep(500);
    opened = await evaluate(`!!document.querySelector('#project-demo [data-demo-play]')`);
  }
  await evaluate(`(() => { const b = document.querySelector('[data-demo-play]'); if (b) b.click(); return !!b; })()`);
  await sleep(2200);

  const diag = await evaluate(`(() => {
    const brand = document.querySelector('.brix-brand');
    const cap = document.querySelector('.brix-persona-cap');
    /* scan every stylesheet rule mentioning brix-brand */
    const rules = [];
    for (const ss of Array.from(document.styleSheets)) {
      let rs; try { rs = ss.cssRules; } catch { continue; }
      for (const r of Array.from(rs || [])) {
        if (r.cssText && r.cssText.includes('brix-brand')) rules.push(r.cssText.slice(0, 160));
        if (r.media && r.cssRules) {
          for (const inner of Array.from(r.cssRules)) {
            if (inner.cssText && inner.cssText.includes('brix-brand')) rules.push('@media ' + r.media.mediaText + ' { ' + inner.cssText.slice(0, 120) + ' }');
          }
        }
      }
    }
    /* count style elements containing the rule text */
    const styleTags = Array.from(document.querySelectorAll('style')).filter((s) => s.textContent.includes('brix-brand')).length;
    return {
      innerWidth: window.innerWidth,
      mm520: matchMedia('(max-width: 520px)').matches,
      mm860: matchMedia('(max-width: 860px)').matches,
      brandFound: !!brand,
      brandDisplay: brand ? getComputedStyle(brand).display : null,
      brandRect: brand ? Math.round(brand.getBoundingClientRect().width) : null,
      capDisplay: cap ? getComputedStyle(cap).display : null,
      styleTagsWithRule: styleTags,
      rules,
    };
  })()`);
  console.log(JSON.stringify(diag, null, 1));
  ws.close();
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
