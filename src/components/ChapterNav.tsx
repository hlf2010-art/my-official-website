import { useEffect, useId, useRef, useState } from 'react';
import { useConfigs } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { lenisStore } from '../lib/lenis';
import { useDialogFocus } from '../hooks/useDialogFocus';

export interface Chapter {
  id: string;
  label: string;
}

interface Props {
  chapters: Chapter[];
}

const EASE_IN = 'var(--ease-expo)';

/**
 * Chapter navigation for the long case-study read.
 * Desktop: a tick rail pinned to the left edge — quiet until hovered, the
 * active chapter always lit. Mobile: a floating pill that opens a bottom
 * sheet. Both share one scroll-spy and one Lenis-aware scroll helper.
 */
export default function ChapterNav({ chapters }: Props) {
  const { worksIndexConfig } = useConfigs();
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();
  const [activeId, setActiveId] = useState(() => {
    const hashId = typeof window === 'undefined' ? '' : decodeURIComponent(window.location.hash.slice(1));
    return chapters.some((chapter) => chapter.id === hashId) ? hashId : chapters[0]?.id ?? '';
  });
  const [railVisible, setRailVisible] = useState(false);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [railOpen, setRailOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetIn, setSheetIn] = useState(false);
  const sheetId = useId();
  const sheetTriggerRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const firstChapterRef = useRef<HTMLButtonElement>(null);

  const chaptersKey = chapters.map((c) => c.id).join('|');

  useDialogFocus({
    open: sheetOpen,
    containerRef: sheetRef,
    initialFocusRef: firstChapterRef,
    returnFocusRef: sheetTriggerRef,
    onEscape: () => setSheetOpen(false),
  });

  /* Scroll-spy: a chapter is "current" while it crosses the reading band
   * (upper-middle of the viewport). */
  useEffect(() => {
    const els = chapters
      .map((c) => document.getElementById(c.id))
      .filter((el): el is HTMLElement => !!el);
    if (els.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveId(entry.target.id);
        });
      },
      { rootMargin: '-30% 0px -60% 0px', threshold: 0 }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaptersKey]);

  /* The rail stays out of the hero's way — it fades in once the read begins */
  useEffect(() => {
    const onScroll = () => setRailVisible(window.scrollY > window.innerHeight * 0.55);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Keep the current chapter copyable without adding a history entry for
   * every scroll-spy update. The URL is the reading receipt. */
  useEffect(() => {
    if (!activeId) return;
    const hash = `#${encodeURIComponent(activeId)}`;
    if (window.location.hash === hash) return;
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${hash}`);
  }, [activeId]);

  useEffect(() => {
    if (!sheetOpen) return;
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setSheetIn(true)));
    return () => {
      cancelAnimationFrame(raf);
      setSheetIn(false);
    };
  }, [sheetOpen]);

  const scrollToChapter = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    setSheetOpen(false);
    const lenis = lenisStore.current;
    if (lenis) {
      lenis.scrollTo(el, { offset: -72, duration: 1.1, force: true });
    } else {
      const y = el.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
    }
  };

  const activeIdx = Math.max(0, chapters.findIndex((c) => c.id === activeId));

  /* ——— Mobile: floating pill + bottom sheet ——— */
  if (isMobile) {
    return (
      <>
        <button
          onClick={() => setSheetOpen(true)}
          ref={sheetTriggerRef}
          className="font-sans-body"
          aria-label={worksIndexConfig.chaptersLabel}
          aria-expanded={sheetOpen}
          aria-controls={sheetId}
          style={{
            position: 'fixed',
            /* bottom-left — the chat launcher owns bottom-right */
            left: 18,
            bottom: 'calc(20px + env(safe-area-inset-bottom, 0px))',
            zIndex: 26,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            minHeight: 44,
            padding: '0 18px',
            borderRadius: 999,
            border: '1px solid rgba(255,255,255,0.22)',
            background: 'rgba(20,19,18,0.78)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            color: 'rgba(255,255,255,0.88)',
            fontSize: 11,
            letterSpacing: '0.16em',
            cursor: 'pointer',
            boxShadow: '0 6px 24px rgba(0,0,0,0.4)',
            opacity: railVisible ? 1 : 0,
            pointerEvents: railVisible ? 'auto' : 'none',
            transition: reducedMotion ? 'none' : 'opacity 0.4s ease',
          }}
        >
          {worksIndexConfig.chaptersLabel}
          <span style={{ color: 'rgba(200,199,187,0.9)', letterSpacing: '0.06em' }}>
            {String(activeIdx + 1).padStart(2, '0')}/{String(chapters.length).padStart(2, '0')}
          </span>
        </button>

        {sheetOpen && (
          <div
            id={sheetId}
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label={worksIndexConfig.chaptersLabel}
            style={{ position: 'fixed', inset: 0, zIndex: 320 }}
          >
            <div
              onClick={() => setSheetOpen(false)}
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(0,0,0,0.55)',
                opacity: sheetIn ? 1 : 0,
                transition: reducedMotion ? 'none' : 'opacity 0.3s ease',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                maxHeight: '62vh',
                overflowY: 'auto',
                background: '#161513',
                borderTop: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '18px 18px 0 0',
                padding: '10px 6vw calc(30px + env(safe-area-inset-bottom, 0px))',
                transform: sheetIn ? 'translateY(0)' : 'translateY(100%)',
                transition: reducedMotion ? 'none' : `transform 0.42s ${EASE_IN}`,
              }}
            >
              <div
                aria-hidden="true"
                style={{
                  width: 36,
                  height: 3,
                  borderRadius: 2,
                  background: 'rgba(255,255,255,0.22)',
                  margin: '6px auto 14px',
                }}
              />
              {chapters.map((c, i) => {
                const active = c.id === activeId;
                return (
                  <button
                    key={c.id}
                    ref={i === 0 ? firstChapterRef : undefined}
                    onClick={() => scrollToChapter(c.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'baseline',
                      gap: 14,
                      width: '100%',
                      background: 'none',
                      border: 'none',
                      borderTop: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.08)',
                      padding: '15px 0',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <span
                      className="font-sans-body"
                      style={{
                        fontSize: 10,
                        letterSpacing: '0.1em',
                        color: active ? 'rgba(200,199,187,0.95)' : 'rgba(255,255,255,0.4)',
                      }}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span
                      className="font-serif-display"
                      style={{
                        fontSize: 19,
                        fontWeight: 300,
                        letterSpacing: '0.02em',
                        color: active ? '#C8C7BB' : 'rgba(255,255,255,0.85)',
                      }}
                    >
                      {c.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </>
    );
  }

  /* ——— Desktop: left-edge tick rail ——— */
  return (
    <nav
      aria-label={worksIndexConfig.chaptersLabel}
      style={{
        position: 'fixed',
        left: 26,
        top: '50%',
        transform: 'translateY(-50%)',
        zIndex: 15,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        opacity: railVisible ? 1 : 0,
        pointerEvents: railVisible ? 'auto' : 'none',
        transition: reducedMotion ? 'none' : 'opacity 0.5s ease, background-color 0.35s ease',
        /* opening the rail lays a scrim behind the full table of contents,
           so the labels never fight the page's own label column */
        padding: '14px 22px 14px 12px',
        marginLeft: -12,
        borderRadius: 4,
        backgroundColor: railOpen ? 'rgba(20,19,18,0.92)' : 'transparent',
      }}
      onMouseEnter={() => setRailOpen(true)}
      onMouseLeave={() => setRailOpen(false)}
      onFocus={() => setRailOpen(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setRailOpen(false);
      }}
    >
      {chapters.map((c) => {
        const active = c.id === activeId;
        const hovered = hoverId === c.id;
        /* Ticks are the persistent layer — the active one extends and takes
         * the signal colour. Hovering or focusing the rail opens the whole
         * table of contents at once (on its own scrim), so the rail reads as
         * navigation the first time, not as decoration. */
        return (
          <button
            key={c.id}
            onClick={() => scrollToChapter(c.id)}
            onMouseEnter={() => setHoverId(c.id)}
            onMouseLeave={() => setHoverId(null)}
            aria-current={active ? 'true' : undefined}
            aria-label={c.label}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              background: 'none',
              border: 'none',
              padding: '6px 0',
              cursor: 'pointer',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                display: 'block',
                width: active ? 26 : 14,
                height: 1,
                background: active ? 'var(--signal-hi)' : hovered ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.36)',
                transition: reducedMotion ? 'none' : `width 0.35s ${EASE_IN}, background-color 0.3s ease`,
              }}
            />
            <span
              className="font-mono-label"
              style={{
                fontSize: 11,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
                color: active ? 'var(--paper)' : hovered ? 'var(--stone)' : 'rgba(255,255,255,0.68)',
                opacity: railOpen ? 1 : 0,
                transform: railOpen ? 'translateX(0)' : 'translateX(-4px)',
                transition: reducedMotion ? 'none' : `opacity 0.3s ease, transform 0.35s ${EASE_IN}`,
              }}
            >
              {c.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
