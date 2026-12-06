import { useEffect, useRef, useState } from 'react';
import { useConfigs } from '../i18n-hooks';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

type Phase = 'loading' | 'lifting' | 'done';

interface Props {
  /** Fired the moment the curtain starts lifting — the hero entrance
   * choreography keys off this, so the reveal and the rise overlap. */
  onReveal: () => void;
}

const MIN_HOLD_MS = 900;
const FORCE_READY_MS = 3500;
const LIFT_MS = 1000;

/**
 * Loading curtain — a quiet black screen with a counting percentage and a
 * hairline progress bar. Progress creeps toward 90% on its own, then snaps
 * to 100 once fonts and the window load event land (or a hard timeout
 * forces it). At 100 the counter holds a beat, the curtain lifts, and the
 * hero entrance begins underneath it.
 *
 * Skipped entirely under prefers-reduced-motion, and after the first
 * reveal in a browser session: the curtain is an entrance, not a toll
 * paid on every visit back to the home page.
 */
const SEEN_KEY = 'linfeng-loader-seen';
function seenThisSession() {
  try {
    return sessionStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
}
function markSeen() {
  try {
    sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    /* storage blocked — the curtain simply plays again next time */
  }
}

export default function Loader({ onReveal }: Props) {
  const { heroConfig } = useConfigs();
  const reducedMotion = usePrefersReducedMotion();
  const [seen] = useState(seenThisSession);
  const reduced = reducedMotion || seen;
  const [phase, setPhase] = useState<Phase>('loading');
  const numRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const onRevealRef = useRef(onReveal);
  useEffect(() => {
    onRevealRef.current = onReveal;
  });

  /* Reduced motion or a repeat visit: no curtain — reveal straight away. */
  useEffect(() => {
    if (reduced) onRevealRef.current();
  }, [reduced]);

  /* Lock scroll while the curtain covers the page; release it as the
     curtain starts to lift (the Loader stays mounted after it is gone). */
  useEffect(() => {
    if (reduced || phase !== 'loading') return;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [reduced, phase]);

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    let p = 0;
    let ready = false;
    let lifting = false;
    let liftTimer = 0;
    const start = performance.now();

    const windowLoaded = new Promise<void>((res) => {
      if (document.readyState === 'complete') res();
      else window.addEventListener('load', () => res(), { once: true });
    });
    /* Do not wait for document.fonts.ready: the Han faces are ~1.6MB and
       load after first paint. The curtain only needs the window load, and
       Geist is already preloaded for the wordmark. */
    windowLoaded.then(() => {
      ready = true;
    });
    const force = setTimeout(() => {
      ready = true;
    }, FORCE_READY_MS);

    const tick = (now: number) => {
      if (lifting) return;
      raf = requestAnimationFrame(tick);
      const target = ready && now - start > MIN_HOLD_MS ? 100 : 90;
      p += (target - p) * (target === 100 ? 0.14 : 0.045);

      if (p > 99.4) {
        lifting = true;
        if (numRef.current) numRef.current.textContent = '100';
        if (barRef.current) barRef.current.style.transform = 'scaleX(1)';
        /* hold on 100 for a breath, then lift the curtain */
        liftTimer = window.setTimeout(() => {
          setPhase('lifting');
          markSeen();
          onRevealRef.current();
        }, 260);
        return;
      }
      if (numRef.current) numRef.current.textContent = String(Math.floor(p));
      if (barRef.current) barRef.current.style.transform = `scaleX(${(p / 100).toFixed(4)})`;
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(force);
      clearTimeout(liftTimer);
    };
  }, [reduced]);

  /* Unmount once the curtain has fully left the viewport. */
  useEffect(() => {
    if (phase !== 'lifting') return;
    const t = setTimeout(() => setPhase('done'), LIFT_MS);
    return () => clearTimeout(t);
  }, [phase]);

  if (reduced || phase === 'done') return null;

  return (
    <div className={`loader-root${phase === 'lifting' ? ' loader-lift' : ''}`} aria-hidden>
      <div className="loader-meta">
        <div className="loader-wordmark font-sans-body">{heroConfig.wordmarkText}</div>
        <div className="loader-count font-serif-display">
          <span ref={numRef}>0</span>
          <span className="loader-pct">%</span>
        </div>
      </div>
      <div className="loader-bar-track">
        <div ref={barRef} className="loader-bar" />
      </div>
    </div>
  );
}
