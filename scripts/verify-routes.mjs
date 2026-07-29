import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const manifest = JSON.parse(await readFile(path.join(root, 'src/content/route-manifest.json'), 'utf8'));
const siteUrl = manifest.siteUrl.replace(/\/$/, '');

async function required(file) {
  try {
    await access(file);
  } catch {
    throw new Error(`Missing build output: ${path.relative(root, file)}`);
  }
}

for (const route of manifest.routes) {
  const file = path.join(dist, route.path.replace(/^\//, ''), 'index.html');
  await required(file);
  const html = await readFile(file, 'utf8');
  const canonical = `${siteUrl}${route.path}`;
  if (!html.includes(`<title>${route.title}</title>`)) throw new Error(`Missing title for ${route.path}`);
  if (!html.includes(`<link rel="canonical" href="${canonical}" />`)) throw new Error(`Missing canonical for ${route.path}`);
  if (!html.includes(`<meta property="og:url" content="${canonical}" />`)) throw new Error(`Missing OG URL for ${route.path}`);
}

const sitemap = await readFile(path.join(dist, 'sitemap.xml'), 'utf8');
for (const route of manifest.routes) {
  if (!sitemap.includes(`${siteUrl}${route.path}`)) throw new Error(`Missing sitemap entry for ${route.path}`);
}

console.log(`Verified ${manifest.routes.length} prerendered routes and sitemap entries.`);
