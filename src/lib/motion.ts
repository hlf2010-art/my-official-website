/**
 * Motion tokens for JS-driven animation (GSAP, rAF). Mirrors the CSS custom
 * properties in index.css so a hover written in CSS and an entrance written
 * in GSAP share one curve and one rhythm.
 *
 *   CSS --ease-expo  cubic-bezier(0.22, 1, 0.36, 1)  ≈  GSAP 'expo.out'
 *   CSS --ease-inout cubic-bezier(0.65, 0, 0.35, 1)  ≈  GSAP 'power2.inOut'
 */
export const EASE = {
  arrive: 'expo.out',
  travel: 'power2.inOut',
} as const;

/** seconds */
export const DUR = {
  press: 0.12,
  hover: 0.3,
  move: 0.45,
  enter: 0.8,
  reveal: 1.1,
} as const;

/** seconds — the hero's typed decision line. The per-char step is capped so a
 * short line types at a human pace and a long one still finishes within
 * `total`; `blink` is the caret's half-period before it leaves. */
export const TYPE = {
  charMax: 0.08,
  total: 0.75,
  blink: 0.42,
} as const;

/** px — the `rise` distance by scale */
export const RISE = {
  sm: 8,
  md: 16,
  lg: 28,
} as const;
