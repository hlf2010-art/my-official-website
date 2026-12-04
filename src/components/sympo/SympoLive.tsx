import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, Maximize2, Minimize2, MousePointerClick } from 'lucide-react';
import { useIsMobile } from '../../hooks/useIsMobile';
import { publicAsset } from '../../lib/publicAsset';

/**
 * Sympo itself, live, right after the foyer. The public demo
 * (sympoai.com/demo) runs in a frame the visitor can use in place: pan the
 * board, open a card, connect two, open the decision view.
 *
 * Three states:
 *   still   the poster (a real capture of the board) while the demo loads,
 *           or for good when it never says it is ready (blocked, offline):
 *           then the poster offers a new window instead.
 *   resting the live board is up, under a clear layer that takes the first
 *           click. Without it, the board's own wheel-to-pan would trap the
 *           page scroll whenever the pointer crossed it.
 *   live    the visitor clicked in: the layer is gone until the pointer
 *           leaves the board (or Esc), so the page scrolls again.
 *
 * Phones never trap the page: a tap opens the board full screen.
 * The demo posts {type: 'sympo-demo', state: 'ready'} on load
 * (tools/demo/build.mjs in the Sympo repo).
 */

type Phase = 'still' | 'resting' | 'live';

/** The board keeps a desktop viewport (its own layout breakpoints) and is
 * scaled to the column below this width. */
const MIN_VW = 1100;
const READY_TIMEOUT = 12000;

export interface SympoLiveCopy {
  src: string;
  poster: string;
  posterAlt: string;
  title: string;
  hint: string;
  hintPhone: string;
  note: string;
  openLabel: string;
  fullLabel: string;
  exitLabel: string;
  fallback: string;
}

export default function SympoLive({ copy }: { copy: SympoLiveCopy }) {
  const isPhone = useIsMobile(768);
  const screenRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [phase, setPhase] = useState<Phase>('still');
  const [full, setFull] = useState(false);
  const [near, setNear] = useState(false);
  const [box, setBox] = useState({ w: 1160, vw: 1160 });
  const readyRef = useRef(false);

  /* load the frame only when the section comes near: the demo is ~1 MB */
  useEffect(() => {
    const el = screenRef.current;
    if (!el || near) return;
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setNear(true), { rootMargin: '600px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  /* the demo says it is up; give up after a while and keep the poster */
  useEffect(() => {
    if (!near) return;
    const origin = new URL(copy.src, window.location.href).origin;
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== origin || e.source !== frameRef.current?.contentWindow) return;
      const d = e.data as { type?: string; state?: string } | null;
      if (d?.type !== 'sympo-demo' || d.state !== 'ready') return;
      readyRef.current = true;
      setReady(true);
      setFailed(false);
      setPhase((p) => (p === 'still' ? 'resting' : p));
    };
    window.addEventListener('message', onMsg);
    const t = window.setTimeout(() => setFailed((f) => f || !readyRef.current), READY_TIMEOUT);
    return () => {
      window.removeEventListener('message', onMsg);
      window.clearTimeout(t);
    };
  }, [near, copy.src]);

  /* size: native under the column width, scaled from MIN_VW below it */
  useLayoutEffect(() => {
    const el = screenRef.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      setBox((b) => (Math.abs(b.w - w) < 0.5 ? b : { w, vw: Math.max(w, MIN_VW) }));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const goLive = useCallback(() => {
    if (!ready) return;
    if (isPhone) {
      setFull(true);
      return;
    }
    setPhase('live');
    frameRef.current?.focus();
  }, [ready, isPhone]);

  const rest = useCallback(() => setPhase((p) => (p === 'live' ? 'resting' : p)), []);

  /* Esc leaves full screen first, then the live state */
  useEffect(() => {
    if (!full && phase !== 'live') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (full) setFull(false);
      else rest();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [full, phase, rest]);

  /* full screen holds the page still underneath */
  useEffect(() => {
    if (!full) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = 'hidden';
    /* lifts the section's stacking context above the nav without moving the
       frame in the DOM (a moved iframe reloads and loses the visitor's work) */
    root.classList.add('sympo-full');
    return () => {
      root.style.overflow = prev;
      root.classList.remove('sympo-full');
    };
  }, [full]);

  const scale = full ? 1 : box.w / box.vw;
  const h = Math.round(box.w / 1.6);
  const showStill = !ready;

  return (
    <figure className={`sympo-live${full ? ' is-full' : ''}`} data-phase={phase}>
      <div
        ref={screenRef}
        className="sympo-live-screen"
        style={full ? undefined : { height: h }}
        onPointerLeave={rest}
      >
        {near && !failed && (
          <iframe
            ref={frameRef}
            src={copy.src}
            title={copy.title}
            className={ready ? 'is-ready' : ''}
            tabIndex={phase === 'live' || full ? 0 : -1}
            referrerPolicy="no-referrer"
            style={full ? undefined : { width: box.vw, height: Math.round(h / scale), transform: `scale(${scale})` }}
          />
        )}

        {showStill && (
          <div className="sympo-live-still">
            <img src={publicAsset(copy.poster)} alt={copy.posterAlt} width={1600} height={1000} loading="lazy" decoding="async" />
            {failed && (
              <a className="sympo-live-fallback font-sans-body" href={copy.src} target="_blank" rel="noopener noreferrer">
                <span>{copy.fallback}</span>
                <span className="sympo-live-fallback-go">
                  {copy.openLabel}
                  <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" />
                </span>
              </a>
            )}
          </div>
        )}

        {ready && !full && phase !== 'live' && (
          <button type="button" className="sympo-live-arm" onClick={goLive} data-cursor="view">
            <span className="sympo-live-hint font-sans-body">
              <MousePointerClick size={15} strokeWidth={1.6} aria-hidden="true" />
              {isPhone ? copy.hintPhone : copy.hint}
            </span>
          </button>
        )}
      </div>

      <figcaption className="sympo-live-bar font-sans-body">
        <span className="sympo-live-note">
          <span className={`sympo-live-dot${ready ? ' is-on' : ''}`} aria-hidden="true" />
          {copy.note}
        </span>
        <span className="sympo-live-tools">
          <a className="sympo-live-tool" href={copy.src} target="_blank" rel="noopener noreferrer" title={copy.openLabel} aria-label={copy.openLabel}>
            <ArrowUpRight size={16} strokeWidth={1.6} aria-hidden="true" />
          </a>
          <button
            type="button"
            className="sympo-live-tool"
            onClick={() => setFull((f) => !f)}
            disabled={!ready}
            title={full ? copy.exitLabel : copy.fullLabel}
            aria-label={full ? copy.exitLabel : copy.fullLabel}
          >
            {full ? <Minimize2 size={16} strokeWidth={1.6} aria-hidden="true" /> : <Maximize2 size={16} strokeWidth={1.6} aria-hidden="true" />}
          </button>
        </span>
      </figcaption>
    </figure>
  );
}
