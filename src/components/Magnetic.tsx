import { useEffect, useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import gsap from 'gsap';
import { DUR, EASE } from '../lib/motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface Props {
  /** Max pull distance in px at zero cursor distance. */
  strength?: number;
  /** Activation radius in px from the element center. */
  radius?: number;
  style?: CSSProperties;
  children: ReactNode;
}

/**
 * Magnetic hover — the element leans toward the cursor inside `radius`,
 * then springs back with a soft elastic settle. Fine pointers only;
 * completely inert under prefers-reduced-motion.
 */
export default function Magnetic({ strength = 10, radius = 90, style, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    if (typeof window.matchMedia !== 'function') return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const xTo = gsap.quickTo(el, 'x', { duration: DUR.move, ease: EASE.arrive });
    const yTo = gsap.quickTo(el, 'y', { duration: DUR.move, ease: EASE.arrive });
    let inside = false;

    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const dist = Math.hypot(dx, dy);

      if (dist < radius) {
        inside = true;
        const pull = (1 - dist / radius) * strength;
        const nx = dist > 0.001 ? dx / dist : 0;
        const ny = dist > 0.001 ? dy / dist : 0;
        xTo(nx * pull);
        yTo(ny * pull);
      } else if (inside) {
        inside = false;
        gsap.to(el, {
          x: 0,
          y: 0,
          duration: 0.8,
          ease: 'elastic.out(1, 0.35)',
          overwrite: 'auto',
        });
      }
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      gsap.killTweensOf(el);
      gsap.set(el, { x: 0, y: 0 });
    };
  }, [strength, radius, reduced]);

  return (
    <div ref={ref} style={{ display: 'inline-block', ...style }}>
      {children}
    </div>
  );
}
