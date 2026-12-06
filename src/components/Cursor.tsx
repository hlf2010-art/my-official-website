import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useLang } from '../i18n-hooks';

type CursorState = 'default' | 'link' | 'view';

/**
 * Custom ink cursor — a tight dot plus a trailing ring. Morphs by context:
 * ring expands over links/buttons and becomes a labeled pill over elements
 * marked `data-cursor="view"`. Stays visible at all times once the user
 * moves the mouse — over text inputs the native I-beam returns (CSS
 * exclusion) while the ink keeps following alongside it.
 *
 * Desktop (fine pointer) only; not mounted at all under reduced motion.
 */
export default function Cursor() {
  const reduced = usePrefersReducedMotion();
  const { lang } = useLang();
  const [enabled, setEnabled] = useState(false);
  const [state, setState] = useState<CursorState>('default');
  const [visible, setVisible] = useState(false);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  /* Mount only on precise pointers — touch devices keep the native world. */
  useEffect(() => {
    if (reduced) return;
    const mq = window.matchMedia('(pointer: fine)');
    const update = () => setEnabled(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [reduced]);

  /* Suppress the native cursor everywhere except text-entry surfaces. */
  useEffect(() => {
    if (!enabled) return;
    document.body.classList.add('custom-cursor-on');
    return () => document.body.classList.remove('custom-cursor-on');
  }, [enabled]);

  /* Follow loop: dot tracks tightly, ring trails with a heavier lag. */
  useEffect(() => {
    if (!enabled) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    let mouseX = -100;
    let mouseY = -100;
    let dotX = -100;
    let dotY = -100;
    let ringX = -100;
    let ringY = -100;
    let raf = 0;

    /* The loop runs only while the ink is catching up with the pointer and
       sleeps once both marks have settled, so an idle page does no work. */
    const tick = () => {
      dotX += (mouseX - dotX) * 0.4;
      dotY += (mouseY - dotY) * 0.4;
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      const settled = Math.abs(mouseX - ringX) < 0.1 && Math.abs(mouseY - ringY) < 0.1;
      if (settled) {
        dotX = ringX = mouseX;
        dotY = ringY = mouseY;
      }
      dot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%)`;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      raf = settled ? 0 : requestAnimationFrame(tick);
    };

    const onMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      setVisible(true);
      if (!raf) raf = requestAnimationFrame(tick);
    };

    /* State resolution by whatever sits under the cursor. */
    const onOver = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t || typeof t.closest !== 'function') return;
      if (t.closest('[data-cursor="view"]')) {
        setState('view');
      } else if (t.closest('a, button, [role="button"], [data-cursor="link"]')) {
        setState('link');
      } else {
        setState('default');
      }
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseover', onOver, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseover', onOver);
    };
  }, [enabled]);

  if (!enabled) return null;

  const label = lang === 'en' ? 'View' : '查看';

  return (
    <>
      <div ref={ringRef} className="cc-pos" aria-hidden style={{ opacity: visible ? 1 : 0 }}>
        <div className={`cc-ring cc-${state}`}>
          <span className="cc-label font-sans-body">{label}</span>
        </div>
      </div>
      <div ref={dotRef} className="cc-pos" aria-hidden style={{ opacity: visible ? 1 : 0 }}>
        <div className={`cc-dot cc-${state}`} />
      </div>
    </>
  );
}
