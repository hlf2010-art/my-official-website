import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyRouteHead } from '../src/lib/routeHead.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const manifest = JSON.parse(await readFile(path.join(root, 'src/content/route-manifest.json'), 'utf8'));
const content = JSON.parse(await readFile(path.join(root, 'src/content/case-at-a-glance.json'), 'utf8'));
const template = await readFile(path.join(dist, 'index.html'), 'utf8');
const siteUrl = manifest.siteUrl.replace(/\/$/, '');

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function staticPageContent(route) {
  const locale = content[route.locale];
  const localeCode = route.locale === 'zh' ? 'zh-CN' : 'en';
  const copy = route.kind === 'work' ? locale.works[route.projectId] : locale[route.kind];
  if (!copy) throw new Error(`Missing static content for ${route.path}`);
  const labels = route.locale === 'zh'
    ? { overview: '作品集', problem: '问题', action: '行动', evidence: '证据', result: '结果', resume: '下载英文简历' }
    : { overview: 'Portfolio', problem: 'Problem', action: 'Action', evidence: 'Evidence', result: 'Result', resume: 'Download English résumé' };
  const blocks = route.kind === 'work'
    ? [
      [labels.problem, copy.problem],
      [labels.action, copy.action],
      [labels.evidence, copy.evidence],
      [labels.result, copy.result],
    ]
    : [];
  return `<main id="prerendered-content" lang="${localeCode}" style="max-width:980px;margin:0 auto;padding:72px 24px 96px;color:#EDEAE3;font-family:'Geist','Noto Sans SC',sans-serif;line-height:1.7">
      ${(copy.eyebrow ?? labels.overview) ? `<p style="margin:0 0 16px;color:#C8C7BB;font-size:12px;letter-spacing:.18em;text-transform:uppercase">${escapeHtml(copy.eyebrow ?? labels.overview)}</p>` : ''}
      <h1 style="margin:0;font-family:'Geist', 'Noto Sans SC', 'PingFang SC', sans-serif;font-weight:520;letter-spacing:-0.02em;font-size:clamp(42px,7vw,82px);line-height:1.08">${escapeHtml(copy.headline ?? route.title.split('｜')[0])}</h1>
      <p style="max-width:680px;margin:28px 0 44px;font-size:20px;color:rgba(237,234,227,.82)">${escapeHtml(copy.summary ?? route.description)}</p>
      <section aria-label="${escapeHtml(route.locale === 'zh' ? '案例概要' : 'Case overview')}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;border-top:1px solid rgba(237,234,227,.25);padding-top:24px">
        ${blocks.length
          ? blocks.map(([label, value]) => `<article><h2 style="margin:0 0 8px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#C8C7BB">${escapeHtml(label)}</h2><p style="margin:0;font-size:16px">${escapeHtml(value)}</p></article>`).join('')
          : `<article><h2 style="margin:0 0 8px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#C8C7BB">${escapeHtml(labels.overview)}</h2><ul style="margin:0;padding-left:1.1em;font-size:16px">${(copy.proof ?? []).map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul></article>`}
      </section>
      <p style="margin-top:48px"><a href="/resume-linfeng-hua.pdf" style="color:#EDEAE3">${labels.resume}</a></p>
    </main>`;
}

/* A deep link to a case, About or the philosophy page otherwise waits for
   the entry chunk to run before it even requests its own view. Preload that
   view (and the shared chunks it imports) alongside the entry. */
const buildManifest = JSON.parse(await readFile(path.join(dist, '.vite/manifest.json'), 'utf8'));
const VIEW_FOR_KIND = {
  work: 'src/pages/ProjectDetail.tsx',
  about: 'src/pages/about/AboutPage.tsx',
  philosophy: 'src/pages/PhilosophyPage.tsx',
};
function preloadsFor(route) {
  const files = new Set();
  const visit = (id) => {
    const chunk = buildManifest[id];
    if (!chunk || chunk.isEntry || files.has(chunk.file)) return;
    files.add(chunk.file);
    (chunk.imports ?? []).forEach(visit);
  };
  /* English pages wait for their copy before the first render. */
  if (route.locale === 'en') visit('src/config.en.ts');
  const view = VIEW_FOR_KIND[route.kind];
  if (view) visit(view);
  return [...files];
}

function renderRoute(route) {
  const preloads = preloadsFor(route)
    .map((file) => `<link rel="modulepreload" crossorigin href="/${file}">`)
    .join('\n    ');
  return applyRouteHead(template, manifest, route)
    .replace('</head>', preloads ? `  ${preloads}\n  </head>` : '</head>')
    .replace('<div id="root"></div>', `<div id="root">${staticPageContent(route)}</div>`);
}

for (const route of manifest.routes) {
  const destination = path.join(dist, route.path.replace(/^\//, ''), 'index.html');
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, renderRoute(route));
}

const zhHome = manifest.routes.find((route) => route.path === '/zh');
if (zhHome) await writeFile(path.join(dist, 'index.html'), renderRoute(zhHome));

/* Unknown paths: Vercel serves 404.html with a 404 status. The SPA boots on
   it, sees an unmatched route and renders its own not-found view. */
await writeFile(
  path.join(dist, '404.html'),
  template
    .replace('<head>', '<head>\n    <meta name="robots" content="noindex" />')
    .replace(/<title>[^<]*<\/title>/, '<title>页面不存在｜Page not found</title>')
    /* A missing page has no canonical address, language versions or page data. */
    .replace(/\s*<link rel="canonical" href="[^"]*" \/>/, '')
    .replace(/\s*<meta property="og:url" content="[^"]*" \/>/, '')
    .replace(/\s*<!-- route-alternates -->[\s\S]*?<!-- \/route-alternates -->/, '')
    .replace(/\s*<script id="route-jsonld" type="application\/ld\+json">[^<]*<\/script>/, ''),
);

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${manifest.routes
  .map((route) => `  <url><loc>${siteUrl}${route.path}</loc></url>`)
  .join('\n')}\n</urlset>\n`;
await writeFile(path.join(dist, 'sitemap.xml'), sitemap);

/* The build manifest only served the preloads above; it is not a public file. */
await rm(path.join(dist, '.vite'), { recursive: true, force: true });
