import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { publicAsset } from '../lib/publicAsset';

export interface PreviewProject {
  id: string;
  title: string;
  image: string;
}

interface Props {
  /** The hovered archive project, or null when nothing is hovered. */
  project: PreviewProject | null;
}

const CARD_W = 300;
const CARD_H = (CARD_W / 16) * 10;
const EXIT_MS = 320;

/**
 * Floating hover preview — hovering an archive row summons the project
 * cover, which trails the cursor with inertia and a whisper of velocity
 * tilt. Enters with a clip-path wipe from the left, flips direction on the
 * way out, and re-wipes in place when jumping between rows.
 *
 * Desktop (fine pointer) only; never mounted under reduced motion.
 */
export default function FloatingPreview({ project }: Props) {
  const reduced = usePrefersReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [shown, setShown] = useState<PreviewProject | null>(null);
  const [leaving, setLeaving] = useState(false);
  const posRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced) return;
    const mq = window.matchMedia('(pointer: fine)');
    const update = () => setEnabled(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [reduced]);

  /* Show on hover; on leave, keep the card alive just long enough for the
   * exit wipe before unmounting it. State is adjusted during render when the
   * hovered project changes; the exit timer lives in its own effect. */
  const [lastId, setLastId] = useState<string | null>(null);
  if ((project?.id ?? null) !== lastId) {
    setLastId(project?.id ?? null);
    if (project) {
      setShown(project);
      setLeaving(false);
    } else if (shown) {
      setLeaving(true);
    }
  }
  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => {
      setShown(null);
      setLeaving(false);
    }, EXIT_MS);
    return () => clearTimeout(t);
  }, [leaving]);

  /* Inertia follow: the card chases the cursor and leans into its
   * horizontal velocity. Writes straight to the DOM — no re-renders. */
  useEffect(() => {
    if (!enabled) return;
    const el = posRef.current;
    if (!el) return;

    let tx = -999;
    let ty = -999;
    let x = -999;
    let y = -999;
    let vx = 0;
    let rot = 0;
    let raf = 0;

    const onMove = (e: MouseEvent) => {
      if (tx > -900) vx += e.clientX - tx;
      tx = e.clientX;
      ty = e.clientY;
    };

    const tick = () => {
      raf = requestAnimationFrame(tick);
      vx *= 0.78;
      rot += (Math.max(-5, Math.min(5, vx * 0.16)) - rot) * 0.12;
      if (tx < -900) return;
      if (x < -900) {
        x = tx;
        y = ty;
      }
      x += (tx - x) * 0.13;
      y += (ty - y) * 0.13;
      /* flip to the cursor's left when the card would overflow the right edge */
      const left = x + 40 + CARD_W > window.innerWidth - 12 ? x - 40 - CARD_W : x + 40;
      const top = Math.max(12, Math.min(window.innerHeight - CARD_H - 12, y - CARD_H / 2));
      el.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
    };
    raf = requestAnimationFrame(tick);

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMove);
    };
  }, [enabled]);

  if (!enabled) return null;

  /* The wrapper always renders once enabled, so the follow loop has a node
   * to drive from the start; only the card itself comes and goes. */
  return (
    <div ref={posRef} className="fp-pos" aria-hidden>
      {shown && (
        <div
          key={`${shown.id}-${leaving ? 'out' : 'in'}`}
          className={`fp-card ${leaving ? 'fp-wipe-out' : 'fp-wipe-in'}`}
        >
          <img src={publicAsset(shown.image)} alt="" loading="eager" draggable={false} />
          <div className="fp-caption font-sans-body">{shown.title}</div>
        </div>
      )}
    </div>
  );
}
