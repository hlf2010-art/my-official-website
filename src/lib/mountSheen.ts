/* The vellum mounts catch the lamp where the pointer is. One listener for
 * the whole page: it writes --mx / --my on whichever mount is under a mouse
 * pointer, and does nothing for touch, reduced motion or a mount marked
 * data-sheen="off". */
export function installMountSheen(): () => void {
  if (typeof window === 'undefined') return () => {};
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return () => {};
  let raf = 0;
  let last: PointerEvent | null = null;
  const apply = () => {
    raf = 0;
    const e = last;
    if (!e) return;
    const el = (e.target as Element | null)?.closest?.('.mount') as HTMLElement | null;
    if (!el || el.dataset.sheen === 'off') return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    last = e;
    if (!raf) raf = requestAnimationFrame(apply);
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', onMove);
  };
}
