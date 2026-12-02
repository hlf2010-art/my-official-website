#!/usr/bin/env node
/**
 * compare.cjs — lay screenshots out on one labelled sheet, so a before/after,
 * a set of viewports, or a motion filmstrip can be judged in a single look.
 * Part of the visual-art-direction skill. Renders through Playwright, so it
 * needs nothing beyond what capture.cjs already uses.
 *
 * Usage:
 *   node compare.cjs --out <sheet.png> [--scale 0.5] [--columns N] [--title "…"] label=path [label=path …]
 *
 *   --scale <n>     size of each image relative to its pixel size (default: 0.5;
 *                   dpr-2 captures at 0.5 come out at CSS size)
 *   --columns <n>   images per row (default: all in one row). Use 1 to stack a
 *                   filmstrip vertically.
 *   --title <text>  optional heading for the sheet
 *
 * Examples:
 *   node compare.cjs --out cmp.png "before=shots/r0/home-desktop.png" "after=shots/r3/home-desktop.png"
 *   node compare.cjs --out film.png --columns 1 --scale 1 "+0=f/h-00000.png" "+250=f/h-00250.png"
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

function parseArgs(argv) {
  const args = { scale: 0.5, columns: 0, items: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') args.out = argv[++i];
    else if (a === '--scale') args.scale = Number(argv[++i]);
    else if (a === '--columns') args.columns = Number(argv[++i]);
    else if (a === '--title') args.title = argv[++i];
    else if (a.includes('=')) {
      const k = a.indexOf('=');
      args.items.push({ label: a.slice(0, k), file: a.slice(k + 1) });
    } else throw new Error(`Unknown argument: ${a}`);
  }
  if (!args.out || !args.items.length) throw new Error('--out and at least one label=path are required');
  return args;
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

(async () => {
  const args = parseArgs(process.argv.slice(2));
  const cols = args.columns > 0 ? args.columns : args.items.length;
  const cells = args.items
    .map(({ label, file }) => {
      const data = fs.readFileSync(path.resolve(file)).toString('base64');
      return `<figure><figcaption>${esc(label)}</figcaption><img src="data:image/png;base64,${data}"></figure>`;
    })
    .join('');
  const html = `<!doctype html><meta charset="utf-8"><style>
    body{margin:0;background:#3a3a3a;font:13px/1.3 ui-sans-serif,system-ui,sans-serif;color:#eee}
    main{display:inline-grid;grid-template-columns:repeat(${cols},auto);gap:16px;padding:16px;align-items:start}
    h1{grid-column:1/-1;margin:0;font-size:15px;font-weight:600}
    figure{margin:0} figcaption{margin:0 0 6px} img{display:block}
  </style><main>${args.title ? `<h1>${esc(args.title)}</h1>` : ''}${cells}</main>`;

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 8000, height: 800 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate((scale) => {
    for (const img of document.images) img.style.width = `${Math.round(img.naturalWidth * scale)}px`;
  }, args.scale);
  // Size the viewport to the sheet itself, so there is no empty band.
  const box = await page.evaluate(() => {
    const r = document.querySelector('main').getBoundingClientRect();
    return { width: Math.ceil(r.width), height: Math.ceil(r.height) };
  });
  await page.setViewportSize(box);
  fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
  await page.screenshot({ path: args.out, fullPage: true });
  await browser.close();
  console.log(args.out);
})().catch((err) => {
  console.error(`compare failed: ${err.message}`);
  process.exit(1);
});
