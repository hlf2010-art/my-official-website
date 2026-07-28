import { useEffect, useRef, useState } from 'react';
import { useConfigs } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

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
   * the row transitions actually play. */
  useEffect(() => {
    if (!open) return;
    if (reducedMotion) {
      setEntered(true);
      return;
    }
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => setEntered(true))
    );
    return () => cancelAnimationFrame(raf);
  }, [open, reducedMotion]);

  /* Scroll lock + Esc + initial focus while the index owns the screen */
  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    const t = window.setTimeout(() => closeRef.current?.focus(), 60);
    return () => {
      document.documentElement.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const close = () => {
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
  };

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={worksIndexConfig.indexAriaLabel}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 300,
        /* one step darker than the page (#1C1C1C) so the layer reads as
           a surface above it — flat, no gradient */
        background: '#131211',
        display: 'flex',
        flexDirection: 'column',
        opacity: visible ? 1 : 0,
        transition: reducedMotion
          ? 'opacity 0.15s ease'
          : `opacity ${closing ? '0.26s' : '0.34s'} ease`,
      }}
    >
      {/* Header — label + count left, close right */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: isMobile ? '18px 5vw' : '24px 4vw',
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
            background: 'none',
            border: '1px solid rgba(255,255,255,0.25)',
            borderRadius: 999,
            padding: '8px 18px',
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

      {/* The index itself — a numbered editorial list, not cards */}
      <div style={{ flex: 1, overflowY: 'auto', padding: isMobile ? '2vh 5vw 6vh' : '3vh 4vw 6vh' }}>
        {projects.map((p, i) => {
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
                gridTemplateColumns: isMobile ? '2.8em 1fr auto' : '4.5em 1fr auto',
                alignItems: 'center',
                columnGap: isMobile ? 10 : 20,
                width: '100%',
                background: 'none',
                border: 'none',
                borderTop: '1px solid rgba(255,255,255,0.10)',
                padding: isMobile ? '22px 0' : '3.4vh 0',
                cursor: 'pointer',
                textAlign: 'left',
                ...rowMotion(i),
              }}
            >
              {/* parenthetical number — the index convention */}
              <span
                className="font-sans-body"
                style={{
                  fontSize: isMobile ? 11 : 12,
                  letterSpacing: '0.08em',
                  color: hovered ? 'rgba(200,199,187,0.95)' : 'rgba(255,255,255,0.42)',
                  transition: 'color 0.4s ease',
                }}
              >
                ({String(i + 1).padStart(2, '0')})
              </span>

              <span style={{ minWidth: 0 }}>
                <span
                  className="font-serif-display"
                  style={{
                    display: 'inline-block',
                    fontSize: isMobile ? 'clamp(24px, 6.6vw, 32px)' : 'clamp(30px, 4.4vw, 56px)',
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
                    marginTop: 6,
                    background: 'rgba(200,199,187,0.7)',
                    transform: hovered ? 'scaleX(1)' : 'scaleX(0)',
                    transformOrigin: 'left center',
                    transition: `transform 0.5s ${EASE_IN}`,
                    maxWidth: isMobile ? '100%' : '34%',
                  }}
                />
                {isMobile && (
                  <span
                    className="font-sans-body"
                    style={{
                      display: 'block',
                      marginTop: 8,
                      fontSize: 10,
                      letterSpacing: '0.24em',
                      textTransform: 'uppercase',
                      color: 'rgba(255,255,255,0.45)',
                    }}
                  >
                    {p.location} · {p.year}
                  </span>
                )}
              </span>

              {/* right meta: year + arrow, or the "reading now" marker */}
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
                    gap: isMobile ? 10 : 22,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {!isMobile && (
                    <span
                      className="font-sans-body"
                      style={{
                        fontSize: 11,
                        letterSpacing: '0.22em',
                        textTransform: 'uppercase',
                        color: 'rgba(255,255,255,0.45)',
                      }}
                    >
                      {p.location} · {p.year}
                    </span>
                  )}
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

        {/* Way back to the linear gallery — the index is a shortcut, not a replacement */}
        <div
          style={{
            borderTop: '1px solid rgba(255,255,255,0.10)',
            paddingTop: isMobile ? '24px' : '3.4vh',
            ...rowMotion(projects.length),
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
