import type { CSSProperties } from 'react';

/**
 * Liquid-glass material — three stacked layers:
 * 1. backdrop blur + heavy saturation boost (without saturate it turns muddy gray)
 * 2. inset top highlight / bottom shade — the refractive edge light of a glass slab
 * 3. faint diagonal tint gradient — ambient specular sheen
 *
 * Performance rule: backdrop-filter is expensive on mobile. Use on a few
 * floating nodes per view (cards, drawer, toast, chat input) — never on
 * dozens of list rows or inside scroll-driven choreography.
 */
export const glassLight: CSSProperties = {
  background: 'linear-gradient(135deg, rgba(255,255,255,0.68), rgba(255,255,255,0.44))',
  backdropFilter: 'blur(20px) saturate(1.8)',
  WebkitBackdropFilter: 'blur(20px) saturate(1.8)',
  border: '1px solid rgba(255,255,255,0.72)',
  boxShadow:
    'inset 0 1px 0 rgba(255,255,255,0.85), inset 0 -1px 0 rgba(30,41,59,0.05), 0 16px 40px rgba(30,41,59,0.12)',
};

export const glassDark: CSSProperties = {
  background: 'linear-gradient(135deg, rgba(30,41,59,0.85), rgba(30,41,59,0.68))',
  backdropFilter: 'blur(18px) saturate(1.6)',
  WebkitBackdropFilter: 'blur(18px) saturate(1.6)',
  border: '1px solid rgba(255,255,255,0.22)',
  boxShadow:
    'inset 0 1px 0 rgba(255,255,255,0.28), inset 0 -1px 0 rgba(0,0,0,0.32), 0 14px 34px rgba(15,23,42,0.42)',
};

/**
 * True spring curve via CSS linear() easing — ~9% overshoot, two small
 * bounces, settles clean. Zero JS cost; GPU-composited with transform.
 * Apply to transform/opacity entrances and press-release feedback.
 */
export const SPRING =
  'linear(0, 0.178, 0.335, 0.472, 0.591, 0.694, 0.782, 0.856, 0.918, 0.969, 1.01, 1.042, 1.065, 1.08, 1.088, 1.09, 1.087, 1.081, 1.072, 1.062, 1.051, 1.04, 1.03, 1.021, 1.013, 1.006, 1.001, 0.998, 0.996, 0.995, 0.995, 0.996, 0.997, 0.998, 0.999, 1)';
