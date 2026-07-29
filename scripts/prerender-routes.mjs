import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const manifest = JSON.parse(await readFile(path.join(root, 'src/content/route-manifest.json'), 'utf8'));
const template = await readFile(path.join(dist, 'index.html'), 'utf8');
const siteUrl = manifest.siteUrl.replace(/\/$/, '');

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function relatedRoutes(route) {
  return manifest.routes.filter(
    (entry) => entry.kind === route.kind && (entry.projectId || null) === (route.projectId || null)
  );
}

function jsonLdFor(route) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': route.kind === 'work' ? 'CreativeWork' : route.kind === 'about' ? 'Person' : 'WebSite',
    name: route.title,
    description: route.description,
    url: `${siteUrl}${route.path}`,
  });
}

function renderRoute(route) {
  const canonical = `${siteUrl}${route.path}`;
  const alternates = relatedRoutes(route)
    .map((entry) => `<link rel="alternate" hreflang="${entry.locale === 'zh' ? 'zh-CN' : 'en'}" href="${siteUrl}${entry.path}" data-route-alternate="true" />`)
    .join('\n    ');
  return template
    .replace(/<html lang="[^"]+">/, `<html lang="${route.locale === 'zh' ? 'zh-CN' : 'en'}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(route.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${escapeHtml(route.description)}" />`)
    .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${escapeHtml(route.title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${escapeHtml(route.description)}" />`)
    .replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${canonical}" />`)
    .replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${canonical}" />`)
    .replace(/<!-- route-alternates -->/, alternates)
    .replace(/<script id="route-jsonld" type="application\/ld\+json">[^<]*<\/script>/, `<script id="route-jsonld" type="application/ld+json">${jsonLdFor(route)}</script>`);
}

for (const route of manifest.routes) {
  const destination = path.join(dist, route.path.replace(/^\//, ''), 'index.html');
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, renderRoute(route));
}

const zhHome = manifest.routes.find((route) => route.path === '/zh');
if (zhHome) await writeFile(path.join(dist, 'index.html'), renderRoute(zhHome));

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${manifest.routes
  .map((route) => `  <url><loc>${siteUrl}${route.path}</loc></url>`)
  .join('\n')}\n</urlset>\n`;
await writeFile(path.join(dist, 'sitemap.xml'), sitemap);
