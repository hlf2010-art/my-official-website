/**
 * Captures the public Sympo demo into the static board the home page plays
 * on scroll: public/embeds/sympo/board.{zh,en}.html, plus its media and font
 * subsets.
 *
 * The demo replays a real recorded run. This script plays it once per
 * language in headless Chromium (1440 × 900, dark), keeps the DOM at each
 * step, and writes one script-free document that holds every element the
 * walkthrough needs. The CSS is the demo's own, reduced to the rules that
 * match that document. src/components/sympo/sympoWalkthrough.ts then moves
 * between the steps from scroll position.
 *
 * Edits made here, still to be made in the product (Vellum) itself:
 *   - stage headers keep the stage name only, no subtitle;
 *   - the decision panel header has no subtitle, and the title shares one
 *     line box with the icon buttons;
 *   - the decision panel leads with the evidence that counters the
 *     decision, one plain line on what it changes, and the two choices;
 *     the chosen option, its reason and the alternatives follow, one line
 *     each. The empty "reopen if" field and the question line are dropped
 *     (copy in LANGS[].panel). The panel has no card inside it and no
 *     export buttons, only close;
 *   - no Critic line that only says it has no objection (the same line is
 *     dropped from the Strategist note).
 *
 *   node scripts/capture-sympo-embed.mjs
 *
 * Needs Playwright (local or global) and fonttools (pyftsubset) with brotli.
 */
import { createRequire } from 'node:module';
import { execFileSync, execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

const require = createRequire(import.meta.url);
function loadPlaywright() {
  try {
    return require('playwright');
  } catch {
    return require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
  }
}
const { chromium } = loadPlaywright();

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'embeds', 'sympo');
const DEMO = process.env.SYMPO_DEMO_URL ?? 'https://sympo-demo.pages.dev/';
const VIEW = { width: 1440, height: 900 };
const LANGS = [
  {
    lang: 'zh',
    locale: 'zh-CN',
    panel: {
        "alert": "内测结果与方案 B 冲突",
        "evidence": "长素材中，挑选关键瞬间比手动剪辑更慢。",
        "reading": "B 在长素材上的效率优势不成立，短素材不受影响。",
        "reopen": "重新选择",
        "hold": "维持 B",
        "current": "当前方案",
        "why": "AI 只完成剪辑师会保留的剪辑，关键瞬间由人判断。",
        "meta": "15:12 选定，依据操作日志、剪辑师观察与用户评论。",
        "asideLabel": "备选方案",
        "aside": {
            "A": "效率高，但关键瞬间由 AI 决定。",
            "C": "保留控制权，但不节省时间。"
        }
    },
  },
  {
    lang: 'en',
    locale: 'en-US',
    panel: {
        "alert": "Beta test conflicts with B",
        "evidence": "On long clips, picking moments takes longer than cutting by hand.",
        "reading": "B’s speed advantage does not hold on long footage. Short clips are unaffected.",
        "reopen": "Choose again",
        "hold": "Keep B",
        "current": "Current choice",
        "why": "The AI makes only the cuts editors keep. Editors choose the moments.",
        "meta": "Chosen at 3:12 PM, based on session logs, editor observation and reviews.",
        "asideLabel": "Alternatives",
        "aside": {
            "A": "Fast, but the AI chooses the moments.",
            "C": "Keeps control, saves no time."
        }
    },
  }
];

/* ---------------------------------------------------------------- capture */

/* Everything the build needs from one moment of the live demo. */
function snapshot() {
  const app = document.getElementById('app');
  const cue = document.getElementById('dmCue');
  const cards = [...document.querySelectorAll('#nodes > article.card')].map((el) => ({
    id: el.dataset.id,
    cls: el.className,
    t: el.dataset.t,
    x: parseFloat(el.style.left),
    y: parseFloat(el.style.top),
    w: el.offsetWidth,
    h: el.offsetHeight,
  }));
  const bays = [...document.querySelectorAll('#bays .bay')].map((el) => ({
    x: parseFloat(el.style.left),
    w: parseFloat(el.style.width),
  }));
  const map = document.getElementById('mapCanvas');
  return {
    html: [...document.documentElement.attributes].map((a) => [a.name, a.value]),
    body: document.body.className,
    app: app.outerHTML,
    cue: cue && !cue.hidden ? cue.outerHTML : null,
    world: document.getElementById('world').getAttribute('style'),
    cards,
    bays,
    mapImage: map ? map.toDataURL('image/png') : null,
    busy: document.querySelector('.hub-mk.busy')?.outerHTML ?? null,
  };
}

async function capture(browser, { lang, locale }) {
  const context = await browser.newContext({
    viewport: VIEW,
    deviceScaleFactor: 2,
    colorScheme: 'dark',
    locale,
    timezoneId: 'Asia/Shanghai',
  });
  const page = await context.newPage();
  /* the recorded run is dated 29 November 2026; card times follow the clock */
  await page.clock.install({ time: new Date('2026-11-29T17:12:00+08:00') });
  await page.goto(DEMO, { waitUntil: 'networkidle', timeout: 90_000 });
  await page.waitForTimeout(1500);

  const initial = await page.evaluate(snapshot);
  const cues = { intro: initial.cue };
  const busy = {};

  await page.click('#dmCue .dm-go');
  const started = Date.now();
  let review = null;
  while (Date.now() - started < 90_000) {
    await page.waitForTimeout(150);
    const s = await page.evaluate(() => ({
      busy: document.querySelector('.hub-mk.busy')?.dataset.mk ?? null,
      busyHTML: document.querySelector('.hub-mk.busy')?.outerHTML ?? null,
      cue: document.getElementById('dmCue')?.outerHTML ?? null,
      step: document.querySelector('#dmCue .dm-go')?.dataset.dm ?? (document.querySelector('#dmCue.wait') ? 'wait' : ''),
    }));
    if (s.busy && !busy[s.busy]) busy[s.busy] = s.busyHTML;
    if (s.step === 'wait' && !cues.wait) cues.wait = s.cue;
    if (s.step === 'dec') {
      cues.note = s.cue;
      await page.waitForTimeout(900);
      review = await page.evaluate(snapshot);
      break;
    }
  }
  if (!review) throw new Error(`[${lang}] the replay never reached its last step`);

  /* Live previews (prototype pages in iframes) become still images: bring
     each into view, photograph it, and remember which card it belongs to.
     Done before the decision panel opens, which would cover them. */
  const frames = [];
  const count = await page.locator('#nodes article.card iframe').count();
  for (let i = 0; i < count; i++) {
    const frame = page.locator('#nodes article.card iframe').nth(i);
    const owner = await frame.evaluate((el) => {
      const card = el.closest('article.card');
      const world = document.getElementById('world');
      world.dataset.keep = world.getAttribute('style');
      world.style.transform = `translate3d(${80 - parseFloat(card.style.left)}px, ${120 - parseFloat(card.style.top)}px, 0) scale(1)`;
      return card.dataset.id;
    });
    await page.waitForTimeout(250);
    const shot = await frame.screenshot({ type: 'jpeg', quality: 86 });
    frames.push({ card: owner, src: `data:image/jpeg;base64,${shot.toString('base64')}` });
    await frame.evaluate(() => {
      const world = document.getElementById('world');
      world.setAttribute('style', world.dataset.keep);
      delete world.dataset.keep;
    });
  }

  await page.click('#dmCue .dm-go');
  await page.waitForTimeout(1600);
  const decision = await page.evaluate(snapshot);

  /* the demo's CSS as written, including styles its script injects at runtime */
  const css = await page.evaluate(() => [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n'));

  await context.close();
  return { initial, review, decision, cues, busy, css, frames };
}

/* ------------------------------------------------------------------ build */

/* Runs in a blank page that carries the demo's CSS: assembles the embed DOM
   from the captured steps, marks what the walkthrough animates, applies the
   design edits listed at the top of this file, and returns the markup. */
function assemble({ initial, review, decision, cues, busy, frames, panel: copy }) {
  const parse = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html;
    return t.content.firstElementChild;
  };
  const mark = (el, name) => el && el.setAttribute('data-sx', name);
  const SVG = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs) => {
    const el = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    return el;
  };

  for (const [k, v] of review.html) if (k !== 'style') document.documentElement.setAttribute(k, v);
  document.documentElement.setAttribute('style', review.html.find(([k]) => k === 'style')?.[1] ?? '');
  document.documentElement.setAttribute('data-theme', 'dark');
  document.body.className = decision.body;

  const app = parse(decision.app);
  document.body.replaceChildren(app);

  /* the decision panel stays in the DOM; the walkthrough slides it in */
  app.classList.remove('dv-on');
  const panel = app.querySelector('#decPanel');
  panel.classList.remove('dv-enter', 'dv-closing');
  mark(panel, 'decision');

  /* the Strategist note from the review step replaces the empty one */
  const pop = parse(review.app).querySelector('#advPop');
  app.querySelector('#advPop').replaceWith(pop);
  pop.removeAttribute('hidden');
  mark(pop, 'note');

  const world = app.querySelector('#world');
  world.className = '';
  mark(world, 'world');
  mark(app.querySelector('#dots'), 'dots');

  /* the evidence that arrives during the replay */
  const before = new Set(initial.cards.map((c) => c.t));
  const added = decision.cards.find((c) => !before.has(c.t));
  const newCard = app.querySelector(`article[data-id="${added.id}"]`);
  mark(newCard, 'new-card');
  const tags = [...app.querySelectorAll('.rel-tag')];
  const newTag = tags.find((t) => (t.getAttribute('title') ?? '').startsWith(added.t));
  mark(newTag, 'new-tag');
  const edge = newTag.dataset.reltag;
  const hit = app.querySelector(`#wires path.w-hit[data-edge="${edge}"]`);
  const wire = [...app.querySelectorAll('#wires path.w')].find((p) => p.getAttribute('d') === hit.getAttribute('d'));
  mark(wire, 'new-wire');
  mark(wire.nextElementSibling?.classList.contains('w-root') ? wire.nextElementSibling : null, 'new-root');
  app.querySelectorAll('#wires path.w-hit').forEach((p) => p.remove());
  /* the counter wire from the sticky note to A dims while B is reviewed */
  app.querySelectorAll('#wires path.faded').forEach((p) => {
    p.classList.remove('faded');
    mark(p, p.classList.contains('w-root') ? 'dim-root' : 'dim-wire');
  });

  /* B: the counter count in its footer and the note pin on its corner */
  const b = app.querySelector('article.card.direction.adopted');
  mark(b, 'b-card');
  const ctr = [...b.querySelectorAll('.ev-ctr')].find((e) => (e.getAttribute('title') ?? '').includes(added.t));
  mark(ctr, 'b-ctr');
  if (ctr?.previousElementSibling?.classList.contains('foot-sep')) mark(ctr.previousElementSibling, 'b-ctr-sep');
  mark(b.querySelector('.adv-pin'), 'b-pin');

  /* top bar: the decision dot turns from "new evidence" to "countered" */
  mark(app.querySelector('.dec-btn .dec-dot'), 'dec-dot');
  mark(app.querySelector('.dec-btn'), 'dec-btn');
  mark(app.querySelector('#topUndoBtn'), 'undo');

  /* crew: every seat carries the progress ring; the walkthrough lights one */
  const ringOf = (html) => (html ? parse(html).querySelector('svg.ring, .ring') : null);
  const ringTemplate = ringOf(Object.values(busy)[0]);
  app.querySelectorAll('#crewSetBtn').forEach((h) => {
    h.classList.remove('busy');
    mark(h, 'crew');
  });
  app.querySelectorAll('.hub-mk').forEach((mk) => {
    mk.classList.remove('rg', 'busy', 'ready');
    mk.querySelector('.ring')?.remove();
    if (ringTemplate) mk.appendChild(ringTemplate.cloneNode(true));
    mark(mk, `seat-${mk.dataset.mk}`);
  });

  /* live previews become the stills photographed in the demo */
  for (const f of frames) {
    const frame = app.querySelector(`article[data-id="${f.card}"] iframe`);
    if (!frame) continue;
    const img = document.createElement('img');
    img.className = `${frame.className} sx-frame`.trim();
    if (frame.getAttribute('style')) img.setAttribute('style', frame.getAttribute('style'));
    img.alt = '';
    img.src = f.src;
    frame.replaceWith(img);
  }
  app.querySelectorAll('audio, video').forEach((m) => {
    m.removeAttribute('src');
    m.removeAttribute('preload');
  });

  /* The minimap is a canvas in the demo. Redraw it as SVG with the demo's
     own drawMap() rules so the viewport frame can follow the camera. */
  const canvas = app.querySelector('#mapCanvas');
  if (canvas) {
    const W = 230, H = 102;
    const bays = decision.bays;
    const zoneX = (k) => (k < bays.length ? bays[k].x : bays[bays.length - 1].x + bays[bays.length - 1].w);
    const ys = decision.cards.flatMap((c) => [c.y, c.y + c.h]);
    const x0 = -60, x1 = zoneX(4) + 60;
    const top = Math.min(-120, ...ys) - 70, bottom = Math.max(1060, ...ys) + 90;
    const span = Math.max(bottom - top, (x1 - x0) * (H / W)), mid = (top + bottom) / 2;
    const y0 = mid - span / 2, y1 = mid + span / 2;
    const mx = (x) => ((x - x0) * W) / (x1 - x0), my = (y) => ((y - y0) * H) / (y1 - y0);
    const svg = svgEl('svg', { id: 'mapCanvas', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    svg.dataset.world = [x0, y0, x1, y1].map((n) => n.toFixed(2)).join(' ');
    svg.dataset.zones = [0, 1, 2, 3, 4].map(zoneX).join(' ');
    svg.append(svgEl('rect', { 'data-sx': 'map-zone', x: 0, y: 0, width: 0, height: H, fill: 'rgba(255,255,255,.035)' }));
    for (let q = 1; q < 4; q++) svg.append(svgEl('rect', { x: Math.round(mx(zoneX(q))), y: 6, width: 1, height: H - 12, style: 'fill:var(--hair)' }));
    const edges = svgEl('g', { style: 'stroke:var(--hair-2)', 'stroke-width': 0.9, opacity: 0.65 });
    for (const p of app.querySelectorAll('#wires path.w')) {
      const nums = (p.getAttribute('d') ?? '').match(/-?\d+(?:\.\d+)?/g)?.map(Number);
      if (!nums || nums.length < 4) continue;
      const line = svgEl('line', { x1: mx(nums[0]).toFixed(2), y1: my(nums[1]).toFixed(2), x2: mx(nums.at(-2)).toFixed(2), y2: my(nums.at(-1)).toFixed(2) });
      if (p.dataset.sx === 'new-wire') line.setAttribute('data-sx', 'map-new');
      edges.append(line);
    }
    svg.append(edges);
    for (const c of decision.cards) {
      const kind = c.cls.split(/\s+/)[1];
      const lin = c.cls.match(/\bpg-([A-D])\b/)?.[1];
      const tinted = lin && ['direction', 'proof', 'print'].includes(kind);
      const passed = kind === 'direction' && /\bpassed\b/.test(c.cls);
      const idea = kind === 'idea';
      const w = Math.max(3, (c.w * W) / (x1 - x0)), h = Math.max(2.5, (c.h * H) / (y1 - y0));
      const x = mx(c.x), y = my(c.y);
      const g = svgEl('g', {});
      if (c.id === added.id) g.setAttribute('data-sx', 'map-new');
      g.append(svgEl('rect', {
        x: x.toFixed(2), y: y.toFixed(2), width: w.toFixed(2), height: h.toFixed(2), rx: 2,
        style: `fill:var(${tinted ? `--${lin}` : idea ? '--label-2' : '--label-3'})`,
        'fill-opacity': passed ? 0.28 : tinted ? 0.88 : idea ? 0.75 : 0.38,
      }));
      if (['image', 'frame', 'recording'].includes(kind)) {
        g.append(svgEl('rect', { x: (x + 0.5).toFixed(2), y: (y + 0.5).toFixed(2), width: Math.max(1, w - 1).toFixed(2), height: Math.min(h * 0.5, 5).toFixed(2), rx: 1.5, fill: 'rgba(255,255,255,.16)' }));
      }
      if (!tinted) g.append(svgEl('rect', { x: x.toFixed(2), y: y.toFixed(2), width: w.toFixed(2), height: h.toFixed(2), rx: 2, fill: 'none', style: 'stroke:var(--hair-2)', 'stroke-opacity': 0.6, 'stroke-width': 0.65 }));
      svg.append(g);
    }
    svg.append(svgEl('path', { 'data-sx': 'map-shade', d: '', fill: 'rgba(0,0,0,.3)', 'fill-rule': 'evenodd' }));
    svg.append(svgEl('rect', { 'data-sx': 'map-frame', x: 0, y: 0, width: 0, height: 0, rx: 5, fill: 'none', style: 'stroke:var(--label)', 'stroke-opacity': 0.68, 'stroke-width': 1.3 }));
    canvas.replaceWith(svg);
  }

  /* minimap and stage tabs */
  mark(app.querySelector('.map'), 'map');
  mark(app.querySelector('.top-tools'), 'tools');
  mark(app.querySelector('#mapZoomTxt'), 'zoom-txt');
  app.querySelectorAll('#stages button').forEach((btn) => mark(btn, `stage-${btn.dataset.bay}`));

  /* the three cues the demo shows, stacked; one is visible at a time */
  for (const [name, html] of Object.entries(cues)) {
    if (!html) continue;
    const cue = parse(html);
    cue.removeAttribute('id');
    cue.removeAttribute('hidden');
    cue.classList.remove('out');
    mark(cue, `cue-${name}`);
    document.body.appendChild(cue);
  }

  /* ---- design edits (see the header of this script) ---- */
  app.querySelectorAll('.bay-head p').forEach((p) => p.remove());
  panel.querySelector('.dv-head small')?.remove();
  /* export actions belong after the decision settles, not while it is in question */
  panel.querySelectorAll('.dv-memo, .dv-page').forEach((el) => el.remove());
  /* the decision panel, rebuilt around the one thing to act on: the evidence
     that counters the decision, what it changes, and the two choices. The
     chosen option, its reason and the alternatives follow, one line each. */
  const body = panel.querySelector('.dv-body');
  if (body) {
    const text = (sel) => panel.querySelector(sel)?.textContent?.trim() ?? '';
    const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const alts = Array.from(panel.querySelectorAll('.dv-at')).map((el) => esc(el.textContent.trim()));
    body.innerHTML =
      '<article class="dv-dec sx-dec" style="--i:0"><div class="dv-since sx-since">' +
      `<p class="sx-alert">${copy.alert}</p><p class="sx-ev">${copy.evidence}</p>` +
      `<p class="sx-reading">${copy.reading}</p>` +
      `<div class="dv-acts"><button type="button" class="dv-act">${copy.reopen}</button>` +
      `<button type="button" class="dv-act primary">${copy.hold}</button></div></div>` +
      `<div class="sx-sec"><span class="dv-k">${copy.current}</span>` +
      `<div class="dv-chose"><span class="chip pg-B">B</span><span class="dv-ct">${esc(text('.dv-chose .dv-ct'))}</span></div>` +
      `<p class="sx-why">${copy.why}</p><p class="sx-meta">${copy.meta}</p></div>` +
      `<div class="sx-sec"><span class="dv-k">${copy.asideLabel}</span>` +
      `<p class="sx-alt"><span class="chip">A</span><b>${alts[0]}</b>${copy.aside.A}</p>` +
      `<p class="sx-alt"><span class="chip">C</span><b>${alts[1]}</b>${copy.aside.C}</p></div></article>`;
  }
  /* "Critic: no strong objection" says nothing; Critic stays silent when it agrees */
  const note = pop.querySelector('.adv-note');
  if (note) {
    const critic = [...note.querySelectorAll('strong')].find((s) => /^Critic/.test(s.textContent.trim()));
    if (critic) {
      let n = critic;
      while (n && !(n.nodeType === 1 && n.classList.contains('adv-br'))) {
        const next = n.nextSibling;
        n.remove();
        n = next;
      }
      n?.remove();
    }
  }

  /* ---- strip what a still picture never uses ---- */
  document.querySelectorAll('[hidden]').forEach((el) => {
    if (!el.closest('[data-sx]') || el.matches('[data-sx]')) el.remove();
  });
  document.querySelectorAll('script, template, noscript, iframe, #cursors, #lasso, #marquee, #sketchpad, #preview, .card-resize').forEach((el) => el.remove());
  for (const el of document.querySelectorAll('*')) {
    for (const a of [...el.attributes]) {
      if (/^on/i.test(a.name) || a.name === 'title' || a.name === 'data-tip' || a.name === 'tabindex' || a.name === 'draggable') el.removeAttribute(a.name);
    }
  }
  document.querySelectorAll('textarea').forEach((t) => {
    t.textContent = t.value || t.textContent;
    t.setAttribute('readonly', '');
  });

  return {
    html: document.documentElement.outerHTML,
    added,
  };
}

/* Runs in the page: which of these selectors match the assembled document.
   State selectors (:hover, :focus…) never match a still picture. */
function matchSelectors(selectors) {
  const STATE = /:(hover|active|focus|focus-visible|focus-within|target|visited|link|autofill|placeholder-shown|user-invalid)\b/;
  const PSEUDO_EL = /::?(before|after|placeholder|selection|marker|backdrop|first-line|first-letter|file-selector-button|-webkit-[\w-]+|-moz-[\w-]+)(\([^)]*\))?/g;
  return selectors.map((sel) => {
    if (STATE.test(sel.replace(/:not\([^)]*\)/g, ''))) return false;
    let s = sel.replace(PSEUDO_EL, '').trim();
    s = s.replace(/[>+~]\s*$/, '').trim() || '*';
    try {
      return !!document.querySelector(s);
    } catch {
      return false;
    }
  });
}

/* The demo's CSS, reduced to rules whose selectors match. Dark-scheme media
   blocks are unwrapped (the embed is always dark) and light ones dropped;
   width queries stay so the phone-sized frame gets the demo's own small
   screen layout. Keyframes, font faces and reduced-motion blocks go: scroll
   drives every change, and the embed declares its own fonts. */
function pruneCss(css, matched) {
  const root = postcss.parse(css);
  root.walkComments((c) => c.remove());
  root.walkAtRules((at) => {
    if (/keyframes$|^font-face$|^import$|^charset$/i.test(at.name)) at.remove();
  });
  root.walkRules((rule) => {
    if (rule.parent?.type === 'rule') return;
    const keep = rule.selectors.filter((s) => matched.has(s));
    if (keep.length) rule.selectors = keep;
    else rule.remove();
  });
  root.walkAtRules('media', (at) => {
    const p = at.params;
    if (/prefers-color-scheme\s*:\s*light|prefers-reduced-motion/.test(p)) {
      at.remove();
      return;
    }
    if (/prefers-color-scheme\s*:\s*dark/.test(p)) {
      const rest = p.replace(/\(\s*prefers-color-scheme\s*:\s*dark\s*\)/, '').replace(/^\s*and\s+|\s+and\s*$/g, '').trim();
      if (rest) at.params = rest;
      else at.replaceWith(at.nodes);
    }
  });
  for (let pass = 0; pass < 4; pass++) {
    root.walkAtRules((at) => {
      if (at.nodes && at.nodes.length === 0) at.remove();
    });
  }
  return root.toString().replace(/\n{2,}/g, '\n');
}

function selectorsOf(css) {
  const out = new Set();
  postcss.parse(css).walkRules((rule) => {
    if (rule.parent?.type === 'rule') return;
    if (rule.parent?.type === 'atrule' && /keyframes$/i.test(rule.parent.name)) return;
    rule.selectors.forEach((s) => out.add(s));
  });
  return [...out];
}

/* ------------------------------------------------------------ media/fonts */

const mediaFiles = new Map();
async function externaliseMedia(html) {
  const re = /(["'(])data:(image\/(png|jpeg|webp|gif|svg\+xml));base64,([A-Za-z0-9+/=]+)/g;
  const jobs = [];
  const result = html.replace(re, (m, q, mime, ext, b64) => {
    if (b64.length < 6000) return m;
    const buf = Buffer.from(b64, 'base64');
    const hash = createHash('sha1').update(buf).digest('hex').slice(0, 10);
    const name = `media/${hash}.${ext === 'jpeg' ? 'jpg' : ext.replace('+xml', '')}`;
    if (!mediaFiles.has(name)) {
      mediaFiles.set(name, buf);
      jobs.push(name);
    }
    return `${q}${name}`;
  });
  return result;
}

function subsetFont(src, dest, text) {
  const dir = path.dirname(dest);
  execFileSync('pyftsubset', [src, `--text=${text}`, `--output-file=${dest}`, '--flavor=woff2', '--layout-features=*', '--no-hinting', '--desubroutinize'], { cwd: dir, stdio: 'inherit' });
}

async function download(url, file) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
}

/* -------------------------------------------------------------------- run */

const EMBED_CSS = `
html,body{margin:0;width:100%;height:100%;overflow:hidden;background:var(--canvas,#050608)}
*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent}
body{pointer-events:none;user-select:none}
[data-sx="note"]{transform-origin:var(--tail-x,50%) 0}
.hub-mk:not(.busy) .ring{opacity:0}
.sx-frame{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;object-position:top left;border-radius:inherit}
.dec-panel :is(p,.dv-rt,.dv-q),.adv-note{text-wrap:pretty}
.sx-since :is(.dv-rt,.sx-reading){text-wrap:balance;word-break:keep-all;overflow-wrap:anywhere}
.dv-head{padding-top:14px}
.dv-head .dv-t{align-self:flex-start}
.dv-head b{line-height:30px}
.dv-since.sx-since{background:var(--card-2);box-shadow:inset 0 0 0 1px var(--hair)}
.dv-since.sx-since .dv-row{align-items:flex-start}
.dv-since.sx-since .dv-rt{display:block;-webkit-line-clamp:unset;line-clamp:none;white-space:normal;overflow:visible;text-overflow:clip;line-height:1.45}
.sx-reading{margin:6px 0 0 22px;font:450 12.5px/1.45 var(--ui);color:var(--label-2)}
.sx-dec{padding:2px 10px 4px;border-radius:0;background:none;box-shadow:none}
.sx-dec .dv-since.sx-since{margin:0;padding:14px 16px 14px;border-radius:14px;background:color-mix(in srgb,var(--danger) 7%,var(--card-2));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--danger) 28%,transparent)}
.sx-alert{margin:0 0 6px;font:600 12px/1.3 var(--ui);color:var(--danger)}
.sx-ev{margin:0;font:600 15px/1.45 var(--ui);color:var(--label);text-wrap:pretty}
.sx-dec .sx-reading{margin:6px 0 0;font:450 13px/1.5 var(--ui);color:var(--label-2)}
.sx-dec .dv-acts{margin-top:14px}
.sx-sec{margin:18px 2px 0}
.sx-sec .dv-chose{align-items:center;cursor:default}
.sx-why{margin:6px 0 0 31px;font:450 13px/1.5 var(--ui);color:var(--label-2);text-wrap:pretty}
.sx-meta{margin:4px 0 0 31px;font:450 12px/1.4 var(--ui);color:var(--label-3)}
.sx-alt{display:flex;align-items:baseline;gap:8px;margin:6px 0 0;font:450 13px/1.5 var(--ui);color:var(--label-2)}
.sx-alt .chip{flex:none;align-self:center}
.sx-alt b{flex:none;font-weight:600;color:var(--label)}
#sx-cursor{position:absolute;left:0;top:0;z-index:200;width:22px;height:22px;pointer-events:none;transform-origin:3px 2px;will-change:transform;filter:drop-shadow(0 2px 4px rgba(0,0,0,.45))}
#sx-cursor svg{display:block;width:100%;height:100%}
`;

const CURSOR = '<div id="sx-cursor" data-sx="cursor" aria-hidden="true"><svg viewBox="0 0 22 22"><path d="M3 2.2v15.6l4.1-3.9 2.6 6 2.7-1.2-2.6-5.9h5.7z" fill="#fff" stroke="#0b0c0e" stroke-width="1.3" stroke-linejoin="round"/></svg></div>';

async function main() {
  /* files are overwritten in place and stale ones removed at the end:
     deleting the folder first makes a running Vite dev server forget it */
  await mkdir(path.join(OUT, 'media'), { recursive: true });
  await mkdir(path.join(OUT, 'fonts'), { recursive: true });

  const browser = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
  const docs = [];
  let text = '';
  for (const spec of LANGS) {
    console.log(`[${spec.lang}] playing the demo…`);
    const cap = await capture(browser, spec);
    const page = await browser.newPage({ viewport: VIEW });
    await page.setContent('<!doctype html><html><head><style id="demo-css"></style></head><body></body></html>');
    await page.evaluate((css) => {
      document.getElementById('demo-css').textContent = css;
    }, cap.css);
    const built = await page.evaluate(assemble, { ...cap, panel: spec.panel });

    /* match rules in each state the walkthrough passes through */
    const selectors = selectorsOf(cap.css);
    const hits = await page.evaluate(matchSelectors, selectors);
    await page.evaluate(() => {
      const q = (s) => document.querySelector(`[data-sx="${s}"]`);
      q('world').classList.add('is-zoomed-out');
      q('dec-dot')?.classList.add('ctr');
      q('crew')?.classList.add('busy');
      document.querySelectorAll('[data-sx^="seat-"]').forEach((s) => s.classList.add('rg', 'busy'));
      document.querySelectorAll('[data-sx="dim-wire"],[data-sx="dim-root"]').forEach((p) => p.classList.add('faded'));
      document.getElementById('app').classList.add('dv-on');
      document.querySelectorAll('#stages button').forEach((b) => b.classList.add('on'));
    });
    const hits2 = await page.evaluate(matchSelectors, selectors);
    const css = pruneCss(cap.css, new Set(selectors.filter((_, i) => hits[i] || hits2[i])));
    await page.close();

    const parts = built.html.split('</head>');
    let html = `<!doctype html>\n${parts[0].replace(/<style id="demo-css">[\s\S]*?<\/style>/, '')}<meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sympo</title><style>${css}</style><link rel="stylesheet" href="board.css"></head>${parts[1].replace('</body>', `${CURSOR}</body>`)}`;
    html = html.replace(/<html([^>]*)>/, '<html$1>');
    html = await externaliseMedia(html);
    docs.push({ lang: spec.lang, html });
    text += html.replace(/<[^>]+>/g, ' ');
    console.log(`[${spec.lang}] ${(html.length / 1024).toFixed(0)}KB document, CSS ${(css.length / 1024).toFixed(0)}KB`);
  }
  await browser.close();

  for (const { lang, html } of docs) await writeFile(path.join(OUT, `board.${lang}.html`), html);
  for (const [name, buf] of mediaFiles) await writeFile(path.join(OUT, name), buf);

  /* fonts: the demo's own faces (OFL), cut down to the characters used */
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'sympo-fonts-'));
  const inter = path.join(tmp, 'inter.woff2');
  const noto = path.join(tmp, 'noto-sc.woff2');
  const demoHtml = await (await fetch(DEMO)).text();
  const face = (family) => demoHtml.match(new RegExp(`font-family:${family};[^}]*?src:url\\(([^)]+)\\)`))?.[1];
  await download(new URL(face('Inter Var'), DEMO).href, inter);
  await download(new URL(face('Vellum Sans SC'), DEMO).href, noto);
  const chars = [...new Set(text + ' 0123456789:·…“”‘’—–-,.;!?()/%+−×⌘⇧↵')].join('');
  subsetFont(inter, path.join(OUT, 'fonts', 'inter.woff2'), chars);
  subsetFont(noto, path.join(OUT, 'fonts', 'noto-sans-sc.woff2'), chars.replace(/[\x00-\x7f]/g, ''));
  await rm(tmp, { recursive: true, force: true });

  await writeFile(
    path.join(OUT, 'board.css'),
    `/* Fonts for the Sympo board embed: Inter and Noto Sans SC (both OFL, subset
   by scripts/capture-sympo-embed.mjs) and the site's own Geist Mono. */
@font-face{font-family:"Inter Var";font-style:normal;font-weight:100 900;font-display:swap;src:url(fonts/inter.woff2) format("woff2")}
@font-face{font-family:"Vellum Sans SC";font-style:normal;font-weight:100 900;font-display:swap;unicode-range:U+3000-303F,U+3400-9FFF,U+FF00-FFEF;src:url(fonts/noto-sans-sc.woff2) format("woff2")}
@font-face{font-family:"Lumen Mono";font-style:normal;font-weight:100 900;font-display:swap;src:url(../../fonts/geist-mono-latin-wght.woff2) format("woff2")}
${EMBED_CSS.trim()}
`,
  );
  for (const name of await readdir(path.join(OUT, 'media'))) {
    if (!mediaFiles.has(`media/${name}`)) await rm(path.join(OUT, 'media', name));
  }
  console.log(`Wrote ${path.relative(ROOT, OUT)}: ${docs.length} documents, ${mediaFiles.size} media files.`);
}

await main();
