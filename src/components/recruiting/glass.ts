import type { CSSProperties } from 'react';

/**
 * Shared motion + elevation tokens for the product demos.
 *
 * Elevation philosophy (Apple-grade): a shadow should be felt, not seen.
 * Every level stacks TWO layers —
 *   1. a tight "key" shadow that grounds the edge and gives contact,
 *   2. a wide, faint "ambient" shadow that lifts the surface off the page.
 * Single heavy shadows read as muddy; layered low-opacity ones read as light.
 */
export const SH = {
  /** resting chips, inputs, small cards */
  one: '0 1px 2px rgba(15,23,42,0.05), 0 3px 8px rgba(15,23,42,0.05)',
  /** cards, dropdowns */
  two: '0 1px 3px rgba(15,23,42,0.06), 0 8px 20px rgba(15,23,42,0.07)',
  /** drawers, floating panels */
  three: '0 2px 6px rgba(15,23,42,0.06), 0 16px 40px rgba(15,23,42,0.1)',
  /** modal-scale surfaces over a dimmed stage */
  four: '0 4px 12px rgba(15,23,42,0.12), 0 32px 80px rgba(15,23,42,0.28)',
  /** brand-tinted lift for primary actions (recruiting-platform indigo) */
  indigo: '0 1px 3px rgba(79,70,229,0.24), 0 8px 20px rgba(79,70,229,0.18)',
} as const;

/** Apple-like deceleration: fast attack, long silky settle. */
export const EASE_EXPO = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * True spring curve via CSS linear() easing — ~9% overshoot, two small
 * bounces, settles clean. Zero JS cost; GPU-composited with transform.
 * Apply to transform/opacity entrances and press-release feedback.
 */
export const SPRING =
  'linear(0, 0.178, 0.335, 0.472, 0.591, 0.694, 0.782, 0.856, 0.918, 0.969, 1.01, 1.042, 1.065, 1.08, 1.088, 1.09, 1.087, 1.081, 1.072, 1.062, 1.051, 1.04, 1.03, 1.021, 1.013, 1.006, 1.001, 0.998, 0.996, 0.995, 0.995, 0.996, 0.997, 0.998, 0.999, 1)';

/**
 * Liquid-glass material — three stacked layers:
 * 1. backdrop blur + saturation boost (without saturate it turns muddy gray;
 *    1.5 keeps it crystalline instead of milky)
 * 2. inset top highlight / hairline bottom shade — the refractive edge light
 *    of a glass slab, plus a 0.5px inner ring for a machined edge
 * 3. faint diagonal tint gradient — ambient specular sheen
 *
 * Performance rule: backdrop-filter is expensive on mobile. Use on a few
 * floating nodes per view (cards, drawer, toast, chat input) — never on
 * dozens of list rows or inside scroll-driven choreography.
 */
export const glassLight: CSSProperties = {
  background: 'linear-gradient(135deg, rgba(255,255,255,0.58), rgba(255,255,255,0.36))',
  backdropFilter: 'blur(24px) saturate(1.5)',
  WebkitBackdropFilter: 'blur(24px) saturate(1.5)',
  border: '1px solid rgba(255,255,255,0.65)',
  boxShadow:
    'inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -0.5px 0 rgba(30,41,59,0.04), 0 1px 2px rgba(30,41,59,0.04), 0 14px 36px rgba(30,41,59,0.09)',
};

export const glassDark: CSSProperties = {
  background: 'linear-gradient(135deg, rgba(30,41,59,0.82), rgba(30,41,59,0.62))',
  backdropFilter: 'blur(20px) saturate(1.4)',
  WebkitBackdropFilter: 'blur(20px) saturate(1.4)',
  border: '1px solid rgba(255,255,255,0.18)',
  boxShadow:
    'inset 0 1px 0 rgba(255,255,255,0.24), inset 0 -0.5px 0 rgba(0,0,0,0.28), 0 1px 3px rgba(15,23,42,0.3), 0 14px 34px rgba(15,23,42,0.36)',
};
