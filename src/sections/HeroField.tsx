import { Fragment, useLayoutEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useConfigs } from '../i18n-hooks';
import { ArrowDown, ChevronDown, Sparkles } from 'lucide-react';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { openLinfengChat } from '../lib/chatEvents';
import Magnetic from '../components/Magnetic';

gsap.registerPlugin(ScrollTrigger);

/**
 * Wind field — cursor gusts bend the wordmark chars like grass.
 *
 * The smoothed cursor velocity becomes a wind vector; each char is an
 * independent spring-mass that leans downwind (translate + rotate about the
 * baseline + a whisper of skew) with a smoothstep falloff by distance, then
 * settles back with a soft overshoot. Transforms land on `.char-mask`, so
 * they compose with the entrance motion on `.char-inner` and never get
 * clipped by the masks. Idle loops cost nothing: chars at rest render no
 * inline transform at all.
 */
function setupWind(section: HTMLElement, tl: gsap.core.Timeline): () => void {
  if (!window.matchMedia('(pointer: fine)').matches) return () => {};
  const masks = Array.from(section.querySelectorAll<HTMLElement>('.char-mask'));
  const h2 = section.querySelector('h2');
  if (!masks.length || !h2) return () => {};

  const RADIUS = 170;
  const MAX_TX = 20;
  const MAX_TY = 10;
  const MAX_ROT = 12;
  const MAX_SKEW = 7;
  const K = 0.12;
  const DAMP = 0.8;

  /* Wind only rises once the entrance has fully settled. */
  let armed = false;
  tl.eventCallback('onComplete', () => {
    armed = true;
  });

  /* Char centers cached as offsets inside the h2 — one layout read per frame
   * instead of one per char. */
  let offsets: { x: number; y: number }[] = [];
  const measure = () => {
    const hr = h2.getBoundingClientRect();
    offsets = masks.map((m) => {
      const r = m.getBoundingClientRect();
      return { x: r.left - hr.left + r.width / 2, y: r.top - hr.top + r.height / 2 };
    });
  };
  measure();
  window.addEventListener('resize', measure);

  const chars = masks.map(() => ({ x: 0, y: 0, r: 0, s: 0, vx: 0, vy: 0, vr: 0, vs: 0 }));

  let px = -1;
  let py = -1;
  let vx = 0;
  let vy = 0;
  let wx = 0;
  let wy = 0;
  const onMove = (e: MouseEvent) => {
    if (px >= 0) {
      vx += e.clientX - px;
      vy += e.clientY - py;
    }
    px = e.clientX;
    py = e.clientY;
  };
  window.addEventListener('mousemove', onMove, { passive: true });

  /* Sleep while the hero is offscreen. */
  let onScreen = true;
  const io = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
  });
  io.observe(section);

  let raf = 0;
  const tick = () => {
    raf = requestAnimationFrame(tick);
    /* Raw velocity decays each frame; the wind vector trails it smoothly. */
    vx *= 0.86;
    vy *= 0.86;
    wx += (vx - wx) * 0.18;
    wy += (vy - wy) * 0.18;
    if (!armed || !onScreen || px < 0) return;

    const nx = Math.max(-1.5, Math.min(1.5, wx / 22));
    const ny = Math.max(-1.5, Math.min(1.5, wy / 22));
    const hr = h2.getBoundingClientRect();

    for (let i = 0; i < masks.length; i++) {
      const c = chars[i];
      const ox = hr.left + offsets[i].x;
      const oy = hr.top + offsets[i].y;
      const dx = ox - px;
      const dy = oy - py;
      const dist = Math.hypot(dx, dy);

      let tx = 0;
      let ty = 0;
      let tr = 0;
      let ts = 0;
      if (dist < RADIUS && (Math.abs(nx) > 0.01 || Math.abs(ny) > 0.01)) {
        const t = 1 - dist / RADIUS;
        const infl = t * t * (3 - 2 * t); // smoothstep
        /* lean downwind, plus a small press away from the cursor itself */
        tx = nx * infl * MAX_TX + (dist > 0.001 ? (dx / dist) * infl * 5 : 0);
        ty = ny * infl * MAX_TY + (dist > 0.001 ? (dy / dist) * infl * 3 : 0);
        tr = nx * infl * MAX_ROT;
        ts = -nx * infl * MAX_SKEW;
      }

      c.vx = (c.vx + (tx - c.x) * K) * DAMP;
      c.vy = (c.vy + (ty - c.y) * K) * DAMP;
      c.vr = (c.vr + (tr - c.r) * K) * DAMP;
      c.vs = (c.vs + (ts - c.s) * K) * DAMP;
      c.x += c.vx;
      c.y += c.vy;
      c.r += c.vr;
      c.s += c.vs;

      const mag = Math.abs(c.x) + Math.abs(c.y) + Math.abs(c.r) + Math.abs(c.s);
      if (mag > 0.02) {
        masks[i].style.transform = `translate(${c.x.toFixed(2)}px, ${c.y.toFixed(
          2
        )}px) rotate(${c.r.toFixed(2)}deg) skewX(${c.s.toFixed(2)}deg)`;
      } else if (masks[i].style.transform) {
        masks[i].style.transform = '';
        c.x = 0;
        c.y = 0;
        c.r = 0;
        c.s = 0;
        c.vx = 0;
        c.vy = 0;
        c.vr = 0;
        c.vs = 0;
      }
    }
  };
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('resize', measure);
    io.disconnect();
    masks.forEach((m) => {
      m.style.transform = '';
    });
  };
}

export default function HeroField({ revealed = true }: { revealed?: boolean }) {
  const { heroConfig, chatConfig } = useConfigs();
  const textShadow = '0 2px 24px rgba(14,11,8,0.5)';
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const rightColRef = useRef<HTMLDivElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const descRef = useRef<HTMLDivElement>(null);
  const ctaWrapRef = useRef<HTMLDivElement>(null);
  const chatWrapRef = useRef<HTMLDivElement>(null);
  const hintInnerRef = useRef<HTMLDivElement>(null);

  /* Split through React (not imperative DOM) so language switches re-render
   * cleanly. Chars animate individually, but they are grouped into word
   * wrappers so line breaks can only happen at spaces — "华临风" never
   * splits apart the way a flat char list would. */
  const wordmarkWords = useMemo(() => heroConfig.wordmarkText.split(' '), [heroConfig.wordmarkText]);
  const titleLines = useMemo(
    () => [heroConfig.titleLine1, heroConfig.titleLine2, heroConfig.titleLine3].filter(Boolean),
    [heroConfig.titleLine1, heroConfig.titleLine2, heroConfig.titleLine3]
  );

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion || !revealed) return;

    let cleanupWind = () => {};
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(section);

      /* ——— Entrance: wordmark rises char by char out of its masks, then the
       * right column settles in waves (eyebrow → title → description → CTAs). */
      const tl = gsap.timeline({ defaults: { ease: 'power4.inOut' } });
      tl.from(q('.char-inner'), { yPercent: 118, duration: 1.15, stagger: 0.028 }, 0.2);
      if (eyebrowRef.current) {
        tl.from(
          eyebrowRef.current,
          { opacity: 0, y: 14, duration: 0.8, ease: 'power3.out' },
          0.75
        );
      }
      tl.from(q('.line-inner'), { yPercent: 115, duration: 1.0, stagger: 0.1 }, 0.9);
      if (descRef.current) {
        tl.from(descRef.current, { opacity: 0, y: 18, duration: 0.9, ease: 'power3.out' }, 1.3);
      }
      const ctaTargets = [ctaWrapRef.current, chatWrapRef.current].filter(Boolean);
      if (ctaTargets.length > 0) {
        tl.from(
          ctaTargets,
          { opacity: 0, y: 16, duration: 0.8, stagger: 0.1, ease: 'power3.out' },
          1.5
        );
      }
      if (hintInnerRef.current) {
        tl.from(hintInnerRef.current, { opacity: 0, duration: 1.0, ease: 'power2.out' }, 1.9);
      }

      /* ——— Exit: as the hero scrolls away, the two columns split at
       * different rates and dissolve instead of sliding off as one sheet. */
      if (leftColRef.current) {
        gsap.to(leftColRef.current, {
          yPercent: -16,
          opacity: 0.1,
          ease: 'none',
          scrollTrigger: { trigger: section, start: 'top top', end: 'bottom top', scrub: true },
        });
      }
      if (rightColRef.current) {
        gsap.to(rightColRef.current, {
          yPercent: -42,
          opacity: 0,
          ease: 'none',
          scrollTrigger: { trigger: section, start: 'top top', end: '85% top', scrub: true },
        });
      }
      /* Scroll hint lives outside the columns — fade it on its own wrapper so
       * the entrance tween and the scrub never fight over one element. */
      const hintWrap = q('.scroll-hint-wrap')[0];
      if (hintWrap) {
        gsap.to(hintWrap, {
          opacity: 0,
          ease: 'none',
          scrollTrigger: { trigger: section, start: 'top top', end: '18% top', scrub: true },
        });
      }

      /* ——— Wind field: armed once the entrance completes. */
      cleanupWind = setupWind(section, tl);
    }, section);

    return () => {
      cleanupWind();
      ctx.revert();
    };
  }, [
    heroConfig.wordmarkText,
    heroConfig.titleLine1,
    heroConfig.titleLine2,
    heroConfig.titleLine3,
    heroConfig.eyebrow,
    heroConfig.descriptionLine1,
    heroConfig.descriptionLine2,
    reducedMotion,
    isMobile,
    revealed,
  ]);

  if (!heroConfig.wordmarkText && !heroConfig.titleLine1) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '100vh',
        display: 'flex',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          flex: '1 1 auto',
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : '1.4fr 1fr',
          alignItems: 'center',
          padding: isMobile ? '0 8vw' : '0 6vw',
          gap: isMobile ? '4vh' : '6vw',
        }}
      >
        <div
          ref={leftColRef}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: isMobile ? 'flex-start' : 'center',
            willChange: 'transform, opacity',
          }}
        >
          <h2
            className="font-serif-display"
            aria-label={heroConfig.wordmarkText}
            style={{
              fontSize: isMobile ? 'clamp(30px, 8.5vw, 46px)' : 'clamp(48px, 7vw, 112px)',
              fontWeight: 300,
              color: '#F2EDE4',
              letterSpacing: '0.12em',
              textShadow,
              margin: 0,
            }}
          >
            {wordmarkWords.map((word, wi) => (
              <Fragment key={wi}>
                <span className="word-keep" aria-hidden="true">
                  {Array.from(word).map((ch, ci) => (
                    <span key={ci} className="char-mask">
                      <span className="char-inner">{ch}</span>
                    </span>
                  ))}
                </span>
                {wi < wordmarkWords.length - 1 && <span className="char-space" aria-hidden="true" />}
              </Fragment>
            ))}
          </h2>
        </div>

        <div
          ref={rightColRef}
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'flex-start',
            textAlign: 'left',
            maxWidth: '560px',
            willChange: 'transform, opacity',
          }}
        >
          {heroConfig.eyebrow && (
            <p
              ref={eyebrowRef}
              className="font-sans-body"
              style={{
                fontSize: 'var(--fs-eyebrow)',
                letterSpacing: '0.24em',
                color: 'rgba(242,237,228,0.8)',
                textTransform: 'uppercase',
                marginBottom: '28px',
                marginLeft: isMobile ? 0 : '60px',
                textShadow,
              }}
            >
              {heroConfig.eyebrow}
            </p>
          )}

          <h1
            className="font-serif-display"
            style={{
              fontSize: 'clamp(30px, 2.7vw, 46px)',
              fontWeight: 300,
              lineHeight: 1.22,
              letterSpacing: '0.015em',
              color: '#F2EDE4',
              wordBreak: 'keep-all',
              marginBottom: '24px',
              marginLeft: isMobile ? 0 : '60px',
              textShadow,
            }}
          >
            {titleLines.map((line, i) => (
              <span key={i} className="line-mask">
                <span className="line-inner">{line}</span>
              </span>
            ))}
          </h1>

          {(heroConfig.descriptionLine1 || heroConfig.descriptionLine2) && (
            <div
              ref={descRef}
              style={{
                marginBottom: '40px',
                marginLeft: isMobile ? 0 : '60px',
              }}
            >
              <p
                className="font-sans-body"
                style={{
                  fontSize: '15px',
                  lineHeight: 1.9,
                  color: 'rgba(242,237,228,0.8)',
                  fontWeight: 300,
                  margin: 0,
                  textShadow,
                }}
              >
                {heroConfig.descriptionLine1}
                {heroConfig.descriptionLine2 && (
                  <>
                    <br />
                    {heroConfig.descriptionLine2}
                  </>
                )}
              </p>

              {/* credential line — evidence attached to the AI claim above.
                  Plain text at eyebrow scale: no pills, no borders, enters
                  with the description wave. */}
              {heroConfig.credsLabel && (
                <p
                  className="font-sans-body"
                  style={{
                    margin: '16px 0 0',
                    fontSize: 'var(--fs-eyebrow)',
                    fontWeight: 300,
                    letterSpacing: '0.1em',
                    color: 'rgba(242,237,228,0.72)',
                    textShadow,
                  }}
                >
                  <span
                    style={{
                      letterSpacing: '0.22em',
                      color: 'rgba(242,237,228,0.42)',
                      textTransform: 'uppercase',
                    }}
                  >
                    {heroConfig.credsLabel}
                  </span>
                  <span aria-hidden style={{ margin: '0 10px', color: 'rgba(242,237,228,0.28)' }}>
                    ·
                  </span>
                  {/* names wrap as one unit — never break a cert name mid-line */}
                  <span style={{ display: 'inline-block' }}>{heroConfig.creds.join(' / ')}</span>
                </p>
              )}
            </div>
          )}

          {heroConfig.ctaText && (
            <div ref={ctaWrapRef} style={{ marginLeft: isMobile ? 0 : '60px' }}>
              <Magnetic strength={9} radius={80}>
                <button
                  className="font-sans-body cta-btn"
                  onClick={() => {
                    if (heroConfig.ctaTargetId) {
                      /* shared scroll channel: Lenis easing + landing highlight,
                         native instant under reduced motion */
                      window.dispatchEvent(
                        new CustomEvent('linfeng-scroll-section', { detail: heroConfig.ctaTargetId })
                      );
                    }
                  }}
                  style={{
                    background: 'rgba(242,237,228,0.06)',
                    border: '1px solid rgba(242,237,228,0.45)',
                    borderRadius: '40px',
                    padding: '14px 32px',
                    color: '#F2EDE4',
                    fontSize: '13px',
                    letterSpacing: '0.15em',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    backdropFilter: 'blur(6px)',
                    WebkitBackdropFilter: 'blur(6px)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#C8C7BB';
                    e.currentTarget.style.borderColor = '#C8C7BB';
                    e.currentTarget.style.color = '#1C1C1C';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(242,237,228,0.06)';
                    e.currentTarget.style.borderColor = 'rgba(242,237,228,0.45)';
                    e.currentTarget.style.color = '#F2EDE4';
                  }}
                >
                  {heroConfig.ctaText}
                  <ArrowDown size={15} strokeWidth={1.5} className="cta-icon" />
                </button>
              </Magnetic>
            </div>
          )}

          {chatConfig.entryLabel && (
            <div ref={chatWrapRef} style={{ marginLeft: isMobile ? 0 : '60px' }}>
              <Magnetic strength={7} radius={70}>
                <button
                  className="font-sans-body"
                  onClick={openLinfengChat}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    marginTop: '24px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    color: 'rgba(242,237,228,0.6)',
                    fontSize: '13px',
                    letterSpacing: '0.12em',
                    cursor: 'pointer',
                    textShadow,
                    transition: 'color 0.3s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#C8C7BB';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = 'rgba(242,237,228,0.6)';
                  }}
                >
                  <Sparkles size={13} strokeWidth={1.5} />
                  {chatConfig.entryLabel}
                </button>
              </Magnetic>
            </div>
          )}
        </div>
      </div>

      {/* Scroll hint */}
      <div
        aria-hidden
        className="scroll-hint-wrap"
        style={{
          position: 'absolute',
          bottom: '36px',
          left: '50%',
          transform: 'translateX(-50%)',
        }}
      >
        <div
          ref={hintInnerRef}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <div
            className="scroll-hint-line"
            style={{
              width: '1px',
              height: '44px',
              background: 'rgba(242,237,228,0.6)',
            }}
          />
          <ChevronDown
            size={14}
            strokeWidth={1.5}
            color="rgba(242,237,228,0.6)"
            className="scroll-hint-chevron"
          />
        </div>
      </div>
    </section>
  );
}
