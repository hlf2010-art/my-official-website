import type { ReactNode } from 'react';

const LONE_HAN = /^\p{Script=Han}$/u;

/* Wraps each word in a no-wrap span so display-size Chinese breaks between
   words, never inside one (设|计 or 并|在 at the end of a line). A lone Han
   character is glued to the word after it, since the segmenter sometimes
   splits a phrase wrongly (每|个子). Falls back to the plain string where
   Intl.Segmenter is missing. */
export function keepWords(text: string): ReactNode {
  if (typeof Intl === 'undefined' || !('Segmenter' in Intl)) return text;
  const seg = new Intl.Segmenter(undefined, { granularity: 'word' });
  const words: string[] = [];
  let carry = '';
  for (const { segment } of seg.segment(text)) {
    if (LONE_HAN.test(segment)) {
      if (carry) words.push(carry);
      carry = segment;
      continue;
    }
    words.push(carry + segment);
    carry = '';
  }
  if (carry) words.push(carry);
  return words.map((w, i) =>
    /^\s+$/.test(w) ? w : (
      <span key={i} className="kw">
        {w}
      </span>
    ),
  );
}
