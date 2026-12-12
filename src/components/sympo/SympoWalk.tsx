import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useIsMobile } from '../../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { publicAsset } from '../../lib/publicAsset';
import type { SympoPlayer, WalkLayout } from './sympoWalkthrough';
import { srcSetFor } from '../../lib/responsiveImage';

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
  /* Capped so the stage never outgrows the demo's own 1440 px viewport on
     large screens; the still board matches the exhibit column (1240). */
  const w = pinned ? Math.min(availW, availH * 1.6, 1440) : Math.min(availW, 1240);
  const h = w / 1.6;
  const vw = Math.round(Math.min(1440, Math.max(1100, w / 0.84)));
  return { vw, vh: Math.round(vw / 1.6), w, h };
}

function frameFromWindow(layout: WalkLayout, pinned: boolean): Frame {
  if (typeof window === 'undefined') return { vw: 1440, vh: 900, w: 1152, h: 720 };
  const pad = 24;
  const availW = Math.max(0, window.innerWidth - 2 * pad);
  const availH = window.innerHeight - (layout === 'phone' ? 150 : 96) - 2 * pad;
  return fitFrame(layout, availW, availH, pinned);
}

/**
 * Sympo's real interface, played by scroll. A tall track holds a sticky
 * stage; the stage shows the board captured from the public demo, and every
 * scroll update hands the exact progress to the player, which sets that
 * frame. Nothing trails or settles after the scroll stops.
 *
 * With reduced motion the track collapses and the board shows its last
 * frame, still.
 *
 * Mounted only after the visitor leaves the foyer (see SympoFlagship), so
 * this file and the ~200KB embed stay off the first paint.
 */
export default function SympoWalk({ src, poster, alt, label, onOpen }: { src: string; poster: string; alt: string; label: string; onOpen: () => void }) {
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
  const [frame, setFrame] = useState<Frame>(() => frameFromWindow(layout, pinned));
  const [loaded, setLoaded] = useState(0);
  /* The board's still shows until the player has set its first frame, so
     the screen is never an empty black rectangle while the embed loads. */
  const [ready, setReady] = useState(false);

  /* Fetch the player alongside the embed instead of after it. */
  useEffect(() => {
    void import('./sympoWalkthrough');
  }, []);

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
    const doc = frameRef.current?.contentDocument;
    if (!loaded || !doc || !doc.querySelector('[data-sx="world"]')) return;
    let cancelled = false;
    import('./sympoWalkthrough').then(({ createSympoPlayer }) => {
      if (cancelled) return;
      /* Start at once; when the embed's fonts land, the text reflows, so
         re-read the geometry then rather than waiting for it up front. */
      playerRef.current = createSympoPlayer(doc, layout);
      playerRef.current.seek(progressRef.current);
      setReady(true);
      const remeasure = () => {
        if (cancelled || !playerRef.current) return;
        playerRef.current.measure();
        playerRef.current.seek(progressRef.current);
      };
      doc.fonts?.ready.then(remeasure, remeasure);
    });
    return () => {
      cancelled = true;
      playerRef.current = null;
    };
  }, [loaded, layout]);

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
    if (!track || !pinned) {
      progressRef.current = 1;
      playerRef.current?.seek(1);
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
  }, [pinned]);

  const onLoad = useCallback(() => setLoaded((n) => n + 1), []);
  const scale = frame.w / frame.vw;

  return (
    <div ref={trackRef} className={`sympo-walk${pinned ? '' : ' is-still'}`}>
      <div ref={pinRef} className="sympo-walk-pin">
        <figure className="sympo-board sympo-board--walk">
          <div ref={mountRef} className="mount sympo-stage" data-sheen="off">
            <span className="tape tape-tl" aria-hidden="true" />
            <span className="tape tape-br" aria-hidden="true" />
            <div className={`sympo-screen${ready ? ' is-ready' : ''}`} style={{ width: frame.w, height: frame.h }}>
              <img className="sympo-screen-poster" src={poster} srcSet={srcSetFor(poster)} sizes={`${Math.round(frame.w)}px`} alt="" aria-hidden="true" decoding="async" />
              <iframe
                ref={frameRef}
                src={publicAsset(src)}
                title={alt}
                aria-hidden="true"
                tabIndex={-1}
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
