import { publicAsset } from './publicAsset';

/* Smaller copies of the large case images, written next to the original as
   name-<width>.jpg. The original is the widest entry. A phone downloads the
   800 or 1200 px copy instead of the 1600–2400 px desktop file. */
const VARIANTS: Record<string, { widths: number[]; full: number }> = {
  'images/cases/sympo-board.jpg': { widths: [800, 1200], full: 2400 },
  'images/cases/sympo-board-en.jpg': { widths: [800, 1200], full: 2400 },
  'images/cases/copilot-ui.jpg': { widths: [800], full: 1600 },
  'images/cases/deckbuddy.jpg': { widths: [800], full: 1600 },
};

export function srcSetFor(path: string): string | undefined {
  const entry = VARIANTS[path.replace(/^\//, '')];
  if (!entry) return undefined;
  return [
    ...entry.widths.map((w) => `${publicAsset(path.replace(/\.jpg$/, `-${w}.jpg`))} ${w}w`),
    `${publicAsset(path)} ${entry.full}w`,
  ].join(', ');
}
