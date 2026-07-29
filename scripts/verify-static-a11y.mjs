import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const manifest = JSON.parse(await readFile(path.join(root, 'src/content/route-manifest.json'), 'utf8'));

for (const route of manifest.routes) {
  const html = await readFile(path.join(dist, route.path.replace(/^\//, ''), 'index.html'), 'utf8');
  if (!/<html lang="(?:zh-CN|en)">/.test(html)) throw new Error(`Missing document language on ${route.path}`);
  if (!/<main id="prerendered-content"[^>]*>/.test(html)) throw new Error(`Missing main landmark on ${route.path}`);
  if (!/<h1\b[^>]*>[^<]+<\/h1>/.test(html)) throw new Error(`Missing readable H1 on ${route.path}`);
  if (!/<section aria-label="[^"]+"/.test(html)) throw new Error(`Missing labeled content region on ${route.path}`);
}

console.log(`Verified static accessibility structure for ${manifest.routes.length} routes.`);
