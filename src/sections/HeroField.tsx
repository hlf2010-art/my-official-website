import { Fragment, useLayoutEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useConfigs } from '../i18n-hooks';
import { ArrowDown, ArrowUpRight, Sparkles } from 'lucide-react';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { openLinfengChat } from '../lib/chatEvents';
import Magnetic from '../components/Magnetic';
import { DUR, EASE, RISE, TYPE } from '../lib/motion';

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
  const h2 = section.querySelector<HTMLElement>('.hero-wordmark');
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
  const { heroConfig, chatConfig, galleryConfig } = useConfigs();
  const textShadow = '0 2px 24px rgba(14,11,8,0.5)';
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const rightColRef = useRef<HTMLDivElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const descRef = useRef<HTMLDivElement>(null);
  const ledgerRef = useRef<HTMLDivElement>(null);
  const credsRef = useRef<HTMLParagraphElement>(null);
  const ctaWrapRef = useRef<HTMLDivElement>(null);
  const chatWrapRef = useRef<HTMLDivElement>(null);

  /* Split through React (not imperative DOM) so language switches re-render
   * cleanly. Chars animate individually, but they are grouped into word
   * wrappers so line breaks can only happen at spaces — "华临风" never
   * splits apart the way a flat char list would. */
  const wordmarkWords = useMemo(() => heroConfig.wordmarkText.split(' '), [heroConfig.wordmarkText]);
  const ledger = useMemo(
    () =>
      heroConfig.ledgerProjectIds
        .map((id) => galleryConfig.projects.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .map((p) => ({
          id: p.id,
          title: p.title,
          year: p.year,
          role: p.meta.find((m) => m.label === '角色' || m.label === 'Role')?.value ?? '',
        })),
    [heroConfig.ledgerProjectIds, galleryConfig.projects]
  );
  const titleLines = useMemo(
    () => [heroConfig.titleLine1, heroConfig.titleLine2, heroConfig.titleLine3].filter(Boolean),
    [heroConfig.titleLine1, heroConfig.titleLine2, heroConfig.titleLine3]
  );
  /* The last line is the human decision; anything before it is the AI's
   * proposal. A single-line title is simply a decision. */
  const proposalLines = useMemo(() => titleLines.slice(0, -1), [titleLines]);
  const decisionChars = useMemo(() => Array.from(titleLines[titleLines.length - 1] ?? ''), [titleLines]);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion || !revealed) return;

    let cleanupWind = () => {};
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(section);

      /* ——— Entrance: wordmark rises char by char out of its masks, then the
       * right column settles in waves (eyebrow → title → description → CTAs). */
      const tl = gsap.timeline({ defaults: { ease: EASE.arrive } });
      tl.from(q('.char-inner'), { yPercent: 118, duration: DUR.reveal, stagger: 0.028 }, 0.2);
      if (eyebrowRef.current) {
        tl.from(
          eyebrowRef.current,
          { opacity: 0, y: RISE.md, duration: DUR.enter },
          0.75
        );
      }
      /* The proposal arrives like a suggestion surfacing; then the decision
       * is typed by hand behind a caret. Everything below waits for the
       * decision, so nothing competes with the moment it is made. */
      tl.from(q('.line-inner'), { yPercent: 115, duration: DUR.reveal, stagger: 0.1 }, 0.9);
      const typeChars = q('.type-char');
      const caret = q('.hero-caret')[0] as HTMLElement | undefined;
      const step = Math.min(TYPE.charMax, TYPE.total / Math.max(typeChars.length, 1));
      const typeStart = 1.45;
      const typeEnd = typeStart + typeChars.length * step;
      if (typeChars.length) {
        gsap.set(typeChars, { display: 'none' });
        typeChars.forEach((el, i) => tl.set(el, { display: 'inline' }, typeStart + i * step));
      }
      /* A full-width CJK stop carries its own trailing space. Once it lands,
       * tuck the caret into that space so it reads as the next keystroke,
       * not a stray bar; before that, the caret hugs each glyph normally. */
      const lastChar = typeChars[typeChars.length - 1]?.textContent ?? '';
      if (caret && /[。，、！？；：]/.test(lastChar)) {
        tl.set(caret, { marginLeft: '-0.42em' }, typeStart + (typeChars.length - 1) * step);
      }
      if (caret) {
        tl.set(caret, { opacity: 1 }, typeStart - 0.2);
        /* two blinks, then the caret leaves: the decision is committed. Its
         * own timeline, so the wind field is not held back by it. */
        gsap
          .timeline({ delay: typeEnd + TYPE.blink })
          .to(caret, { opacity: 0, duration: 0.01, repeat: 3, yoyo: true, repeatDelay: TYPE.blink })
          .to(caret, { opacity: 0, duration: DUR.hover }, `+=${TYPE.blink}`);
      }
      if (descRef.current) {
        tl.from(descRef.current, { opacity: 0, y: RISE.md, duration: DUR.enter }, typeEnd + 0.05);
      }
      if (ledgerRef.current) {
        tl.from(ledgerRef.current, { opacity: 0, y: RISE.md, duration: DUR.enter }, typeEnd + 0.15);
      }
      if (credsRef.current) {
        tl.from(credsRef.current, { opacity: 0, y: RISE.sm, duration: DUR.enter }, typeEnd + 0.35);
      }
      const ctaTargets = [ctaWrapRef.current, chatWrapRef.current].filter(Boolean);
      if (ctaTargets.length > 0) {
        tl.from(
          ctaTargets,
          { opacity: 0, y: RISE.md, duration: DUR.enter, stagger: 0.1 },
          typeEnd + 0.25
        );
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

  /* Credentials belong to the identity: under the name on desktop, at the
   * very end on mobile where the first screen is kept for the argument.
   * Each credential is unbreakable so a narrow screen never splits one. */
  const credsLine = heroConfig.credsLabel ? (
    <p
      ref={credsRef}
      className="font-mono-label"
      style={{
        margin: isMobile ? '32px 0 0' : '12px 0 0',
        fontSize: 'var(--fs-micro)',
        letterSpacing: '0.12em',
        lineHeight: 1.9,
        color: 'var(--paper-low)',
        textTransform: 'uppercase',
      }}
    >
      {heroConfig.credsLabel}
      <span aria-hidden style={{ margin: '0 10px' }}>·</span>
      {heroConfig.creds.map((c, i) => (
        <Fragment key={c}>
          {i > 0 && ' / '}
          <span style={{ color: 'rgba(242,237,228,0.82)', textTransform: 'none', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
            {c}
          </span>
        </Fragment>
      ))}
    </p>
  ) : null;

  const ctaBlock = heroConfig.ctaText ? (
    <div
      ref={ctaWrapRef}
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: isMobile ? 18 : 28,
        marginTop: isMobile ? 28 : 36,
      }}
    >
      <Magnetic strength={9} radius={80}>
        <button
          className="font-sans-body cta-btn cta-signal"
          onClick={() => {
            if (heroConfig.ctaTargetId) {
              window.dispatchEvent(new CustomEvent('linfeng-scroll-section', { detail: heroConfig.ctaTargetId }));
            }
          }}
        >
          {heroConfig.ctaText}
          <ArrowDown size={15} strokeWidth={1.5} className="cta-icon" />
        </button>
      </Magnetic>

      {chatConfig.entryLabel && (
        <div ref={chatWrapRef}>
          <button className="font-sans-body hero-chat-link" onClick={openLinfengChat}>
            <Sparkles size={13} strokeWidth={1.5} />
            {chatConfig.entryLabel}
          </button>
        </div>
      )}
    </div>
  ) : null;

  return (
    <section
      ref={sectionRef}
      style={{
        position: 'relative',
        width: '100%',
        /* desktop: one poster-like screen; mobile: content sets the height so
           the proof ledger never gets clipped below the fold */
        height: isMobile ? 'auto' : '100vh',
        minHeight: isMobile ? '100svh' : 720,
        padding: isMobile ? '104px 0 72px' : 0,
        display: 'flex',
        overflow: isMobile ? 'visible' : 'hidden',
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
            flexDirection: 'column',
            alignItems: 'flex-start',
            justifyContent: 'center',
            willChange: 'transform, opacity',
          }}
        >
          {/* Wordmark is the signature, not a heading: the H1 below carries
              the page's thesis, so the outline starts with the right idea. */}
          <p
            className="font-serif-display hero-wordmark"
            role="img"
            aria-label={heroConfig.wordmarkText}
            style={{
              fontSize: isMobile ? 'clamp(30px, 8.5vw, 46px)' : 'clamp(48px, 7vw, 112px)',
              fontWeight: 300,
              color: '#F2EDE4',
              letterSpacing: '0.12em',
              lineHeight: 1.06,
              textShadow,
              margin: 0,
            }}
          >
            {wordmarkWords.map((word, wi) => (
              <Fragment key={wi}>
                {/* one word per line, flush left: LINFENG over 华临风 share
                    a single left edge instead of centring against each other */}
                <span className="word-keep" aria-hidden="true" style={{ display: isMobile ? 'inline-block' : 'block' }}>
                  {Array.from(word).map((ch, ci) => (
                    <span key={ci} className="char-mask">
                      <span className="char-inner">{ch}</span>
                    </span>
                  ))}
                </span>
                {isMobile && wi < wordmarkWords.length - 1 && <span className="char-space" aria-hidden="true" />}
              </Fragment>
            ))}
          </p>

          {/* Identity block: the role sits under the name as its caption —
              who first, then the argument on the right. */}
          {heroConfig.eyebrow && (
            <p
              ref={eyebrowRef}
              className="font-mono-label"
              style={{
                fontSize: 'var(--fs-eyebrow)',
                letterSpacing: '0.16em',
                lineHeight: 1.7,
                color: 'var(--stone)',
                textTransform: 'uppercase',
                margin: isMobile ? '14px 0 0' : '32px 0 0',
                textShadow,
              }}
            >
              {/* each " · " segment stays whole, so a narrow screen wraps at
                  the dot and never splits a phrase like "AI product design" */}
              {heroConfig.eyebrow.split(' · ').map((seg, i, all) => (
                <Fragment key={i}>
                  {i > 0 && ' '}
                  <span style={{ whiteSpace: 'nowrap' }}>
                    {seg}
                    {i < all.length - 1 && ' ·'}
                  </span>
                </Fragment>
              ))}
            </p>
          )}
          {!isMobile && credsLine}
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
          <h1
            className="font-serif-display"
            style={{
              fontSize: isMobile ? 'clamp(38px, 11vw, 52px)' : 'clamp(44px, 4.4vw, 72px)',
              fontWeight: 300,
              lineHeight: 1.08,
              letterSpacing: '0.01em',
              color: 'var(--paper)',
              wordBreak: 'keep-all',
              margin: 0,
              marginBottom: isMobile ? 20 : 28,
              textShadow,
            }}
          >
            {/* Screen readers get the sentence whole; the per-char typing
                spans below are presentation only. */}
            <span className="sr-only">{titleLines.join(' ')}</span>
            <span aria-hidden="true">
              {proposalLines.map((line, i) => (
                <span key={i} className="line-mask">
                  <span className="line-inner hero-proposal">{line}</span>
                </span>
              ))}
              <span className="hero-decision">
                {decisionChars.map((ch, i) => (
                  <span key={i} className="type-char">
                    {ch}
                  </span>
                ))}
                <span className="hero-caret" />
              </span>
            </span>
          </h1>

          {heroConfig.descriptionLine1 && (
            <div ref={descRef}>
              <p
                className="font-sans-body"
                style={{
                  fontSize: isMobile ? 15 : 16,
                  lineHeight: 1.85,
                  color: 'rgba(242,237,228,0.82)',
                  margin: 0,
                  maxWidth: '34em',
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
            </div>
          )}

          {/* Desktop reads claim → proof → action; mobile keeps the action
              in the first screen and puts the proof right after it. The DOM
              order follows the visual order, so focus and screen readers
              meet things in the sequence they are seen. */}
          {isMobile && ctaBlock}

          {/* Proof ledger — four recent AI products and the role held on
              each, read live from the case catalogue. The spread of roles
              (UX lead → product lead → solo full-stack build) is the point:
              strategy, product and craft in one person. */}
          {ledger.length > 0 && (
            <div ref={ledgerRef} style={{ marginTop: isMobile ? 44 : 36, width: '100%', maxWidth: 520 }}>
              <p
                className="font-mono-label"
                style={{
                  fontSize: 'var(--fs-micro)',
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  color: 'var(--paper-low)',
                  margin: '0 0 6px',
                }}
              >
                {heroConfig.ledgerLabel}
              </p>
              <ul className="hero-ledger" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {ledger.map((row) => (
                  <li key={row.id}>
                    <button
                      type="button"
                      className="hero-ledger-row"
                      onClick={() => window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: row.id }))}
                    >
                      <span className="hero-ledger-year font-mono-label">{row.year}</span>
                      <span className="hero-ledger-title font-serif-display">{row.title}</span>
                      <span className="hero-ledger-role font-mono-label">{row.role}</span>
                      <ArrowUpRight className="hero-ledger-arrow" size={14} strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!isMobile && ctaBlock}

          {isMobile && credsLine}
        </div>
      </div>
    </section>
  );
}
