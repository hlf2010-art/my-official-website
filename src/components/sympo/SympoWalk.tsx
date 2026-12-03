import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useIsMobile } from '../../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { publicAsset } from '../../lib/publicAsset';
import { lenisStore } from '../../lib/lenis';
import type { SympoPlayer, WalkLayout } from './sympoWalkthrough';

interface Frame {
  /** the board's own viewport, in CSS px */
  vw: number;
  vh: number;
  /** the screen it is shown in, in CSS px */
  w: number;
  h: number;
}

/* Desktop shows the board as a 16:10 app window, at 1100–1440 px wide so
   its chrome stays legible when scaled to the column. Phones get the
   demo's own small-screen layout at 390 px. */
function fitFrame(layout: WalkLayout, availW: number, availH: number, pinned: boolean): Frame {
  if (layout === 'phone') {
    const w = availW;
    const h = pinned ? Math.max(420, Math.min(availH, w * 1.9)) : w * 1.5;
    const scale = w / 390;
    return { vw: 390, vh: Math.round(h / scale), w, h };
  }
  const w = pinned ? Math.min(availW, availH * 1.6) : availW;
  const h = w / 1.6;
  const vw = Math.round(Math.min(1440, Math.max(1100, w / 0.84)));
  return { vw, vh: Math.round(vw / 1.6), w, h };
}

/**
 * Sympo's real interface, played by scroll. A tall track holds a sticky
 * stage; the stage shows the board captured from the public demo, and every
 * scroll update hands the exact progress to the player, which sets that
 * frame. Nothing trails or settles after the scroll stops.
 *
 * With reduced motion the track collapses and the board shows its last
 * frame, still.
 */
export default function SympoWalk({ src, alt, label, onOpen }: { src: string; alt: string; label: string; onOpen: () => void }) {
  const reduced = usePrefersReducedMotion();
  const isPhone = useIsMobile(768);
  const layout: WalkLayout = isPhone ? 'phone' : 'desk';
  const pinned = !reduced;

  const trackRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const playerRef = useRef<SympoPlayer | null>(null);
  const progressRef = useRef(reduced ? 1 : 0);
  const [frame, setFrame] = useState<Frame>({ vw: 1440, vh: 900, w: 1152, h: 720 });
  const [loaded, setLoaded] = useState(0);
  /* The captured board is ~200KB of HTML, fonts and media. Keep those bytes
     off the first paint: the foyer is a full screen above this walk, so the
     embed loads once the visitor actually leaves that screen (or lands on
     #sympo). Intersection alone is not enough — if 100svh is short, the
     track can peek into the first viewport. */
  const [active, setActive] = useState(
    () => typeof window !== 'undefined' && window.location.hash === '#sympo',
  );

  useEffect(() => {
    if (active) return;
    const y = () => Math.max(window.scrollY, lenisStore.current?.scroll ?? 0);
    const onScroll = () => {
      if (y() < 48) return;
      setActive(true);
      window.removeEventListener('scroll', onScroll);
      lenisStore.current?.off('scroll', onScroll);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const t = window.setTimeout(() => lenisStore.current?.on('scroll', onScroll), 0);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('scroll', onScroll);
      lenisStore.current?.off('scroll', onScroll);
    };
  }, [active]);

  /* size the screen to the column and the viewport height */
  useLayoutEffect(() => {
    const pin = pinRef.current;
    const mount = mountRef.current;
    if (!pin || !mount) return;
    const fit = () => {
      const pad = parseFloat(getComputedStyle(mount).paddingLeft) || 0;
      const availW = pin.clientWidth - 2 * pad;
      /* clear the fixed nav above, and on phones the fixed work switcher
         and chat button below */
      const availH = window.innerHeight - (layout === 'phone' ? 150 : 96) - 2 * pad;
      const next = fitFrame(layout, availW, availH, pinned);
      setFrame((prev) =>
        prev.vw === next.vw && prev.vh === next.vh && Math.abs(prev.w - next.w) < 0.5 && Math.abs(prev.h - next.h) < 0.5 ? prev : next,
      );
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(pin);
    window.addEventListener('resize', fit);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [layout, pinned]);

  /* one player per loaded document and layout */
  useEffect(() => {
    if (!active) return;
    const doc = frameRef.current?.contentDocument;
    if (!loaded || !doc || !doc.querySelector('[data-sx="world"]')) return;
    let cancelled = false;
    import('./sympoWalkthrough').then(({ createSympoPlayer }) => {
      if (cancelled) return;
      const start = () => {
        if (cancelled) return;
        playerRef.current = createSympoPlayer(doc, layout);
        playerRef.current.seek(progressRef.current);
      };
      if (doc.fonts?.ready) doc.fonts.ready.then(start, start);
      else start();
    });
    return () => {
      cancelled = true;
      playerRef.current = null;
    };
  }, [active, loaded, layout]);

  /* a new frame size relays out the board: re-read its geometry */
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    player.measure();
    player.seek(progressRef.current);
  }, [frame]);

  /* scroll → progress → frame, one to one */
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track || !pinned || !active) {
      progressRef.current = pinned ? progressRef.current : 1;
      playerRef.current?.seek(progressRef.current);
      return;
    }
    const apply = (p: number) => {
      progressRef.current = p;
      playerRef.current?.seek(p);
    };
    const st = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => apply(self.progress),
      onRefresh: (self) => apply(self.progress),
    });
    apply(st.progress);
    /* content above the track settles late (fonts, images); re-measure
       the track whenever the document height changes */
    let t = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(t);
      t = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    });
    ro.observe(document.body);
    return () => {
      window.clearTimeout(t);
      ro.disconnect();
      st.kill();
    };
  }, [pinned, active]);

  const onLoad = useCallback(() => setLoaded((n) => n + 1), []);
  const scale = frame.w / frame.vw;

  return (
    <div ref={trackRef} className={`sympo-walk${pinned ? '' : ' is-still'}`}>
      <div ref={pinRef} className="sympo-walk-pin">
        <figure className="sympo-board sympo-board--walk">
          <div ref={mountRef} className="mount sympo-stage">
            <span className="tape tape-tl" aria-hidden="true" />
            <span className="tape tape-br" aria-hidden="true" />
            <div className="sympo-screen" style={{ width: frame.w, height: frame.h }}>
              <iframe
                ref={frameRef}
                src={active ? publicAsset(src) : undefined}
                title={alt}
                aria-hidden="true"
                tabIndex={-1}
                loading="lazy"
                onLoad={onLoad}
                style={{ width: frame.vw, height: frame.vh, transform: `scale(${scale})` }}
              />
            </div>
            <button type="button" className="sympo-stage-open" onClick={onOpen} aria-label={label} data-cursor="view" />
          </div>
          <figcaption className="sr-only">{alt}</figcaption>
        </figure>
      </div>
    </div>
  );
}
