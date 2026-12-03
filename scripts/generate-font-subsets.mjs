import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = path.join(root, 'src');
const outputRoot = path.join(root, 'public', 'fonts');
const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'hualinfeng-fonts-'));

async function filesIn(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const candidate = path.join(directory, entry.name);
    if (entry.isDirectory()) return filesIn(candidate);
    return /\.(?:ts|tsx|json|css)$/.test(entry.name) ? [candidate] : [];
  }));
  return nested.flat();
}

try {
  await mkdir(outputRoot, { recursive: true });
  const sourceFiles = [...await filesIn(sourceRoot), path.join(root, 'index.html')];
  const copy = (await Promise.all(sourceFiles.map((file) => readFile(file, 'utf8')))).join('\n');
  const characters = [...new Set(Array.from(copy).filter((character) => character.codePointAt(0) > 0x7f))].sort().join('');
  const charsetFile = path.join(tempRoot, 'characters.txt');
  await writeFile(charsetFile, characters);

  // Chat messages and future content cannot be safely predicted at build
  // time, so ship the complete Simplified Chinese family at the two weights
  // used by the interface instead of a static-copy subset.
  await rm(path.join(outputRoot, 'noto-sans-sc-subset.woff2'), { force: true });
  // Headings use a medium weight. Only published copy is ever set in it, so a
  // subset of the characters in the source is enough.
  await execFileAsync('pyftsubset', [
    path.join(root, 'node_modules/@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-500-normal.woff2'),
    `--output-file=${path.join(outputRoot, 'noto-sans-sc-500-subset.woff2')}`,
    '--flavor=woff2',
    `--text-file=${charsetFile}`,
    '--unicodes=U+0020-007E',
  ]);
  // The serif is the page's second voice (the Sympo title, the coda). Only
  // published copy is set in it, so the same source-character subset serves;
  // Latin in those lines comes from Cormorant Garamond, a committed asset.
  await execFileAsync('pyftsubset', [
    path.join(root, 'node_modules/@fontsource/noto-serif-sc/files/noto-serif-sc-chinese-simplified-400-normal.woff2'),
    `--output-file=${path.join(outputRoot, 'noto-serif-sc-400-subset.woff2')}`,
    '--flavor=woff2',
    `--text-file=${charsetFile}`,
    '--unicodes=U+0020-007E',
  ]);

  const webFaces = [
    ['@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-400-normal.woff2', 'noto-sans-sc-400.woff2'],
    ['@fontsource-variable/geist/files/geist-latin-wght-normal.woff2', 'geist-latin-wght.woff2'],
    ['@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2', 'geist-mono-latin-wght.woff2'],
  ];
  await Promise.all(webFaces.map(([source, destination]) => cp(
    path.join(root, 'node_modules', source),
    path.join(outputRoot, destination),
  )));
  console.log(`Generated the heading subset and copied the body faces to ${outputRoot}.`);
} finally {
  await rm(tempRoot, { recursive: true, force: true });
}
