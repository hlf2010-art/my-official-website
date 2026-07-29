import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { useConfigs } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { lenisStore } from '../lib/lenis';

interface Props {
  /* The case currently open in the detail view — marked in the list,
   * and re-selecting it simply closes the index. */
  currentId: string | null;
}

/* Choreography borrowed from full-screen studio indexes: flat near-black
 * surface (no gradient — the list itself is the texture), outQuint entrances,
 * outQuad exits, rows staggering in at 55ms and collapsing back in reverse. */
const EASE_IN = 'cubic-bezier(0.23, 1, 0.32, 1)';
const EASE_OUT = 'cubic-bezier(0.25, 0.46, 0.45, 0.94)';

/**
 * Works index — the global quick navigation for the seven cases.
 * Opened from anywhere via the `linfeng-open-works-index` window event
 * (top-nav "作品", the detail top bar, the mobile menu). Selecting a row
 * re-dispatches the app's existing `linfeng-open-project` channel, so the
 * index itself holds no routing logic.
 */
export default function WorksIndex({ currentId }: Props) {
  const { galleryConfig, worksIndexConfig } = useConfigs();
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();
  const [open, setOpen] = useState(false);
  const [entered, setEntered] = useState(false);
  const [closing, setClosing] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const projects = galleryConfig.projects;

  useEffect(() => {
    const onOpen = () => {
      restoreFocusRef.current = document.activeElement as HTMLElement | null;
      setClosing(false);
      setOpen(true);
    };
    window.addEventListener('linfeng-open-works-index', onOpen);
    return () => window.removeEventListener('linfeng-open-works-index', onOpen);
  }, []);

  /* Entrance: let the closed state paint one frame, then flip to entered so
   * the row transitions actually play. (rAF for reduced motion too — the
   * transition there is a bare 0.15s opacity, the choreography cost is nil.) */
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => setEntered(true))
    );
    return () => cancelAnimationFrame(raf);
  }, [open]);

  function close() {
    if (closing) return;
    if (reducedMotion) {
      setOpen(false);
      setEntered(false);
      restoreFocusRef.current?.focus?.();
      return;
    }
    setClosing(true);
    setEntered(false);
    window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      restoreFocusRef.current?.focus?.();
    }, 320);
  }

  /* Scroll lock + Esc + initial focus while the index owns the screen.
   * Lenis must be paused too — otherwise it swallows wheel events and the
   * overlay can't scroll (same pattern as ChatWidget). */
  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = 'hidden';
    lenisStore.current?.stop();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    const t = window.setTimeout(() => closeRef.current?.focus(), 60);
    return () => {
      document.documentElement.style.overflow = '';
      lenisStore.current?.start();
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  /* Nested Lenis on the overlay: the main instance is paused while the index
   * is open, so this one gives the list the same inertial wheel feel as the
   * page. Skipped under reduced motion — native scrolling there. */
  useEffect(() => {
    if (!open || reducedMotion) return;
    const wrapper = rootRef.current;
    const content = contentRef.current;
    if (!wrapper || !content) return;
    const lenis = new Lenis({ wrapper, content, duration: 1.1 });
    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, [open, reducedMotion]);

  const openProject = (id: string) => {
    if (id !== currentId) {
      window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: id }));
    }
    close();
  };

  const browseGallery = () => {
    window.dispatchEvent(new CustomEvent('linfeng-scroll-section', { detail: 'gallery' }));
    close();
  };

  if (!open) return null;

  const visible = entered && !closing;
  const rowMotion = (i: number) =>
    reducedMotion
      ? { transition: `opacity 0.15s ease`, opacity: visible ? 1 : 0 }
      : {
          transition: visible
            ? `transform 0.6s ${EASE_IN} ${0.08 + i * 0.055}s, opacity 0.5s ease ${0.08 + i * 0.055}s`
            : `transform 0.24s ${EASE_OUT} ${(projects.length - i) * 0.018}s, opacity 0.2s ease ${(projects.length - i) * 0.018}s`,
          transform: visible ? 'translateY(0)' : closing ? 'translateY(-10px)' : 'translateY(26px)',
          opacity: visible ? 1 : 0,
        };

  /* Global case numbers — one CASE.NN per project, shared across the
     gallery archive, this index, and the detail page's plate sequence */
  const caseNos = new Map(projects.map((p, idx) => [p.id, String(idx + 1).padStart(2, '0')]));

  /* Three tiers, mirroring the gallery: the three flagship AI cases lead,
   * the enterprise systems follow, and the independently built personal
   * project closes. The layering is one small caps label per group plus a
   * little extra air — no metadata comes back. */
  const PERSONAL_IDS = new Set(['ai-short-drama']);
  const rest = projects.slice(3);
  const groups = [
    { label: worksIndexConfig.featuredLabel, items: projects.slice(0, 3) },
    { label: worksIndexConfig.moreLabel, items: rest.filter((p) => !PERSONAL_IDS.has(p.id)) },
    { label: worksIndexConfig.personalLabel, items: rest.filter((p) => PERSONAL_IDS.has(p.id)) },
  ].filter((g) => g.items.length > 0);

  /* running stagger index shared by group labels and rows, so the entrance
     choreography stays one continuous sweep across both tiers */
  let rowIdx = 0;

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={worksIndexConfig.indexAriaLabel}
      data-lenis-prevent
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 300,
        /* one step darker than the page (#1C1C1C) so the layer reads as
           a surface above it — flat, no gradient */
        background: '#131211',
        display: 'flex',
        flexDirection: 'column',
        /* the fixed root itself is the scroller — bulletproof against any
           flex height-chain quirks; the header sticks to the top instead */
        overflowY: 'auto',
        opacity: visible ? 1 : 0,
        transition: reducedMotion
          ? 'opacity 0.15s ease'
          : `opacity ${closing ? '0.26s' : '0.34s'} ease`,
      }}
    >
      {/* Header — label + count left, close right; sticks while the list scrolls */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 2,
          background: '#131211',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: isMobile ? 'calc(18px + env(safe-area-inset-top, 0px))' : 24,
          paddingLeft: isMobile ? '5vw' : '4vw',
          paddingRight: isMobile ? '5vw' : '4vw',
          paddingBottom: isMobile ? 18 : 24,
          borderBottom: '1px solid rgba(255,255,255,0.10)',
          flexShrink: 0,
        }}
      >
        <div
          className="font-sans-body"
          style={{
            fontSize: 10,
            letterSpacing: '0.3em',
            textTransform: 'uppercase',
            color: 'rgba(255,255,255,0.5)',
          }}
        >
          {worksIndexConfig.indexLabel} — {String(projects.length).padStart(2, '0')}
        </div>
        <button
          ref={closeRef}
          onClick={close}
          className="font-sans-body"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            minHeight: isMobile ? 44 : undefined,
            background: 'none',
            border: '1px solid rgba(255,255,255,0.25)',
            borderRadius: 999,
            padding: isMobile ? '0 18px' : '8px 18px',
            color: 'rgba(255,255,255,0.85)',
            fontSize: 11,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            cursor: 'pointer',
            transition: 'border-color 0.3s ease, color 0.3s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'rgba(200,199,187,0.8)';
            e.currentTarget.style.color = '#C8C7BB';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'rgba(255,255,255,0.25)';
            e.currentTarget.style.color = 'rgba(255,255,255,0.85)';
          }}
        >
          ✕ {worksIndexConfig.closeLabel}
        </button>
      </div>

      {/* The index itself — two tiers of bare editorial titles, not cards */}
      <div ref={contentRef} style={{ padding: isMobile ? '3vh 5vw 6vh' : '3.4vh 4vw 6vh' }}>
        {groups.map((g, gi) => (
          <div key={g.label}>
            <div
              className="font-sans-body"
              style={{
                fontSize: 10,
                letterSpacing: '0.3em',
                textTransform: 'uppercase',
                color: 'rgba(255,255,255,0.42)',
                paddingTop: gi === 0 ? 0 : isMobile ? 30 : '4vh',
                paddingBottom: isMobile ? 8 : '1vh',
                ...rowMotion(rowIdx++),
              }}
            >
              {g.label}
            </div>
            {g.items.map((p) => {
              const i = rowIdx++;
              const isCurrent = p.id === currentId;
              const hovered = hoverIdx === i;
              return (
            <button
              key={p.id}
              onClick={() => openProject(p.id)}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              aria-current={isCurrent ? 'true' : undefined}
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr auto',
                alignItems: 'center',
                columnGap: isMobile ? 10 : 20,
                width: '100%',
                background: 'none',
                border: 'none',
                borderTop: '1px solid rgba(255,255,255,0.10)',
                padding: isMobile ? '22px 0' : '3.1vh 0',
                cursor: 'pointer',
                textAlign: 'left',
                ...rowMotion(i),
              }}
            >
              <span style={{ minWidth: 0 }}>
                <span
                  className="fig-no"
                  aria-hidden="true"
                  style={{ display: 'inline-block', marginRight: isMobile ? 12 : 18 }}
                >
                  <span className="fig-no-prefix">CASE.</span>
                  {caseNos.get(p.id)}
                </span>
                <span
                  className="font-serif-display"
                  style={{
                    display: 'inline-block',
                    fontSize: isMobile ? 'clamp(24px, 6.4vw, 32px)' : 'clamp(28px, 3.8vw, 46px)',
                    fontWeight: 300,
                    letterSpacing: '0.02em',
                    lineHeight: 1.15,
                    color: hovered ? '#C8C7BB' : 'rgba(255,255,255,0.92)',
                    transform: hovered && !isMobile ? 'translateX(8px)' : 'translateX(0)',
                    transition: `color 0.45s ${EASE_IN}, transform 0.45s ${EASE_IN}`,
                  }}
                >
                  {p.title}
                </span>
                {/* underline sweep on hover — drawn, not bordered */}
                <span
                  aria-hidden="true"
                  style={{
                    display: 'block',
                    height: 1,
                    marginTop: 8,
                    background: 'rgba(200,199,187,0.7)',
                    transform: hovered ? 'scaleX(1)' : 'scaleX(0)',
                    transformOrigin: 'left center',
                    transition: `transform 0.5s ${EASE_IN}`,
                    maxWidth: isMobile ? '100%' : '34%',
                  }}
                />
              </span>

              {/* right side: hover arrow, or the "reading now" marker */}
              {isCurrent ? (
                <span
                  className="font-sans-body"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 10,
                    letterSpacing: '0.24em',
                    textTransform: 'uppercase',
                    color: 'rgba(200,199,187,0.9)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{ width: 5, height: 5, borderRadius: '50%', background: '#C8C7BB' }}
                  />
                  {worksIndexConfig.currentLabel}
                </span>
              ) : (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="font-serif-display"
                    style={{
                      fontSize: isMobile ? 18 : 24,
                      color: hovered ? '#C8C7BB' : 'rgba(255,255,255,0.55)',
                      transform: hovered ? 'translateX(6px)' : 'translateX(0)',
                      transition: `color 0.4s ease, transform 0.45s ${EASE_IN}`,
                    }}
                  >
                    →
                  </span>
                </span>
              )}
            </button>
              );
            })}
          </div>
        ))}

        {/* Way back to the linear gallery — the index is a shortcut, not a replacement */}
        <div
          style={{
            borderTop: '1px solid rgba(255,255,255,0.10)',
            paddingTop: isMobile ? '24px' : '3.4vh',
            ...rowMotion(rowIdx),
          }}
        >
          <button
            onClick={browseGallery}
            className="font-sans-body"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              background: 'none',
              border: 'none',
              padding: 0,
              fontSize: 11,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              color: 'rgba(255,255,255,0.55)',
              cursor: 'pointer',
              transition: 'color 0.35s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#C8C7BB')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.55)')}
          >
            {worksIndexConfig.browseGalleryLabel} <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
