import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const index = await readFile(path.join(dist, 'index.html'), 'utf8');
const entryMatch = index.match(/src="\/assets\/(index-[^"]+\.js)"/);
if (!entryMatch) throw new Error('Could not identify the production entry chunk.');

const entry = await readFile(path.join(dist, 'assets', entryMatch[1]));
const entryGzip = gzipSync(entry).byteLength;
if (entryGzip > 250 * 1024) throw new Error(`Entry JS exceeds 250KB gzip: ${(entryGzip / 1024).toFixed(1)}KB.`);

const fontRoot = path.join(dist, 'fonts');
const fonts = await readdir(fontRoot);
if (fonts.some((font) => font.endsWith('.woff'))) throw new Error('Production output still includes a WOFF font.');
const fontBytes = (await Promise.all(fonts.filter((font) => font.endsWith('.woff2')).map(async (font) => (await stat(path.join(fontRoot, font))).size)))
  .reduce((total, size) => total + size, 0);
if (fontBytes > 3 * 1024 * 1024) throw new Error(`Font payload exceeds 3MB: ${(fontBytes / 1024 / 1024).toFixed(2)}MB.`);

const assets = await readdir(path.join(dist, 'assets'));
// Every live demo must stay out of the entry chunk. Names follow the lazy()
// imports in ImmersiveGallery.tsx and ProjectDetail.tsx.
for (const demo of ['CopilotShowcase', 'CopilotDashboard', 'BriefingInteractive', 'BriefingBoard', 'KoraInteractive', 'KoraBoard']) {
  if (!assets.some((asset) => asset.startsWith(demo) && asset.endsWith('.js'))) {
    throw new Error(`Missing independently split live-demo chunk: ${demo}.`);
  }
}

console.log(`Performance budget passed: entry ${(entryGzip / 1024).toFixed(1)}KB gzip; fonts ${(fontBytes / 1024 / 1024).toFixed(2)}MB WOFF2.`);
