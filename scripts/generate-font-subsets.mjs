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
  await execFileAsync('pyftsubset', [
    path.join(root, 'node_modules/@fontsource/noto-serif-sc/files/noto-serif-sc-chinese-simplified-300-normal.woff2'),
    `--output-file=${path.join(outputRoot, 'noto-serif-sc-subset.woff2')}`,
    '--flavor=woff2',
    `--text-file=${charsetFile}`,
    '--unicodes=U+0020-007E',
  ]);

  const webFaces = [
    ['noto-sans-sc/files/noto-sans-sc-chinese-simplified-300-normal.woff2', 'noto-sans-sc-300.woff2'],
    ['noto-sans-sc/files/noto-sans-sc-chinese-simplified-400-normal.woff2', 'noto-sans-sc-400.woff2'],
    ['instrument-sans/files/instrument-sans-latin-400-normal.woff2', 'instrument-sans-400.woff2'],
    ['instrument-sans/files/instrument-sans-latin-500-normal.woff2', 'instrument-sans-500.woff2'],
    ['instrument-sans/files/instrument-sans-latin-600-normal.woff2', 'instrument-sans-600.woff2'],
    ['ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2', 'ibm-plex-mono-400.woff2'],
    ['ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2', 'ibm-plex-mono-500.woff2'],
    ['cormorant-garamond/files/cormorant-garamond-latin-300-normal.woff2', 'cormorant-garamond-300.woff2'],
    ['cormorant-garamond/files/cormorant-garamond-latin-300-italic.woff2', 'cormorant-garamond-300-italic.woff2'],
    ['cormorant-garamond/files/cormorant-garamond-latin-400-normal.woff2', 'cormorant-garamond-400.woff2'],
    ['cormorant-garamond/files/cormorant-garamond-latin-400-italic.woff2', 'cormorant-garamond-400-italic.woff2'],
  ];
  await Promise.all(webFaces.map(([source, destination]) => cp(
    path.join(root, 'node_modules/@fontsource', source),
    path.join(outputRoot, destination),
  )));
  console.log(`Generated the display subset and copied complete body faces to ${outputRoot}.`);
} finally {
  await rm(tempRoot, { recursive: true, force: true });
}
