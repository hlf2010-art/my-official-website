import PageLinks from '../../components/PageLinks';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CalendarDays, Download, Mail, MapPin } from 'lucide-react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useConfigs, useLang } from '../../i18n-hooks';
import { useIsMobile } from '../../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { lenisStore } from '../../lib/lenis';
import JourneyCanvas from './JourneyCanvas';
import MediumsGlossary from '../../sections/MediumsGlossary';
import type { JourneyCanvasHandle } from './JourneyCanvas';
import YearOdometer from './YearOdometer';
import type { YearOdometerHandle } from './YearOdometer';
import { deriveJourney, progressForCity } from './journeyMath';
import { publicAsset } from '../../lib/publicAsset';

interface Props {
  onBack: () => void;
}

export default function AboutPage({ onBack }: Props) {
  const { aboutConfig, experienceConfig, philosophyConfig } = useConfigs();
  const { lang } = useLang();
  const isMobile = useIsMobile();
  const reduced = usePrefersReducedMotion();

  const pinRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const mapRef = useRef<JourneyCanvasHandle>(null);
  const yearRef = useRef<YearOdometerHandle>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const [activeCity, setActiveCity] = useState(() => (reduced ? 3 : 0));
  const [present, setPresent] = useState(() => reduced);
  const [scrolled, setScrolled] = useState(false);

  /* Memoized: a fresh array each render would re-trigger the pin effect and
   * reset the whole journey clock. */
  const years = useMemo(() => aboutConfig.cities.map((c) => c.year), [aboutConfig]);

  /* One progress value drives map, odometer and copy — space and time locked
   * to the same clock. */
  const applyProgress = useCallback(
    (p: number) => {
      const d = deriveJourney(p, years);
      mapRef.current?.draw(d);
      yearRef.current?.setYear(d.year);
      setActiveCity((prev) => (prev === d.activeCity ? prev : d.activeCity));
      setPresent((prev) => (prev === d.present ? prev : d.present));
      if (hintRef.current) {
        hintRef.current.style.opacity = p > 0.015 ? '0' : '1';
      }
    },
    [years]
  );

  /* The pinned, scrubbed journey. Reduced motion skips the pin entirely and
   * shows the completed map — the story told in one still frame (chapter
   * state initialized to the finale, so no setState is needed here). */
  useLayoutEffect(() => {
    if (reduced) {
      const d = deriveJourney(1, years);
      mapRef.current?.draw(d);
      yearRef.current?.setYear(d.year);
      if (hintRef.current) hintRef.current.style.opacity = '0';
      return;
    }
    const st = ScrollTrigger.create({
      trigger: pinRef.current,
      start: 'top top',
      end: '+=330%',
      pin: true,
      scrub: 0.5,
      onUpdate: (self) => applyProgress(self.progress),
    });
    triggerRef.current = st;
    /* Dev-only: lets validation scripts map a journey fraction to an exact
     * scroll position instead of guessing the pin geometry. */
    if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__aboutST = st;
    /* Initial paint: state already matches p=0; the deferred call only
     * primes the canvas + odometer and keeps setState out of the effect. */
    const raf = requestAnimationFrame(() => applyProgress(0));
    return () => {
      cancelAnimationFrame(raf);
      triggerRef.current = null;
      if (import.meta.env.DEV) delete (window as unknown as Record<string, unknown>).__aboutST;
      st.kill();
    };
  }, [reduced, applyProgress, years]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Clicking a city (on the map or in the rail) scrolls its chapter center
   * stage through the shared Lenis channel. */
  const jumpToCity = useCallback((city: number) => {
    const st = triggerRef.current;
    if (!st) return;
    const y = st.start + progressForCity(city) * (st.end - st.start);
    if (lenisStore.current) {
      lenisStore.current.scrollTo(y, { duration: 1.4, force: true });
    } else {
      window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  const city = aboutConfig.cities[activeCity];
  const odometerSize = isMobile ? 56 : 88;

  return (
    <div style={{ position: 'relative', zIndex: 10, minHeight: '100vh', color: '#EDEAE3' }}>
      {/* Top bar — same grammar as the project detail */}
      <div
        className="pd-topbar"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          paddingLeft: isMobile ? '5vw' : '4vw',
          paddingRight: isMobile ? '5vw' : '4vw',
          paddingBottom: isMobile ? 10 : 12,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          transition: 'background-color 0.5s ease',
          backdropFilter: scrolled ? 'blur(8px)' : 'none',
          WebkitBackdropFilter: scrolled ? 'blur(8px)' : 'none',
          backgroundColor: scrolled ? 'rgba(20,20,19,0.82)' : 'transparent',
        }}
      >
        <button
          onClick={onBack}
          className="font-sans-body back-pill"
          style={{
            color: 'rgba(255,255,255,0.85)',
            fontSize: isMobile ? 12 : 11,
            letterSpacing: isMobile ? '0.22em' : '0.25em',
            textTransform: 'uppercase',
            padding: isMobile ? '0 20px' : '9px 18px',
          }}
        >
          <ArrowLeft size={13} strokeWidth={1.5} />
          {aboutConfig.backLabel}
        </button>
        <PageLinks current="about" />
      </div>

      {/* ——— The journey: pinned map + rolling year ——— */}
      <div ref={pinRef} style={{ position: 'relative', height: '100vh', overflow: 'hidden' }}>
        {/* Quiet the fluid background so the dot cloud and arcs stay crisp;
            the atmosphere still breathes through at the edges. */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(120% 90% at 50% 50%, rgba(20,20,19,0.82) 40%, rgba(20,20,19,0.6) 100%)',
            zIndex: 0,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 1,
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: 'stretch',
          }}
        >
          {/* Map stage */}
          <div
            style={{
              position: 'relative',
              flex: isMobile ? '0 0 46%' : '1 1 auto',
              minWidth: 0,
              minHeight: 0,
            }}
          >
            <JourneyCanvas
              ref={mapRef}
              cities={aboutConfig.cities}
              clusterLabel={aboutConfig.clusterLabel}
              ambient={!reduced}
              onCityClick={jumpToCity}
            />
          </div>

          {/* Info column */}
          <div
            style={{
              position: 'relative',
              flex: isMobile ? '1 1 auto' : '0 0 400px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              padding: isMobile ? '0 8vw 4vh' : '0 5vw 0 2vw',
              minHeight: 0,
            }}
          >
            <h2
              className="font-serif-display"
              style={{
                fontSize: isMobile ? 24 : 'clamp(24px, 2.2vw, 34px)',
                fontWeight: 520,
                color: '#ffffff',
                letterSpacing: '-0.02em',
                margin: 0,
                marginBottom: isMobile ? 18 : 28,
              }}
            >
              {aboutConfig.heroTitle}
            </h2>

            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
              <YearOdometer ref={yearRef} fontSize={odometerSize} />
              <span
                className="font-sans-body"
                style={{
                  fontSize: 12,
                  letterSpacing: '0.25em',
                  textTransform: 'uppercase',
                  color: 'rgba(200,199,187,0.9)',
                  paddingBottom: odometerSize * 0.12,
                  opacity: present ? 1 : 0,
                  transform: present ? 'translateY(0)' : 'translateY(6px)',
                  transition: 'opacity 0.6s ease, transform 0.6s var(--ease-expo)',
                  whiteSpace: 'nowrap',
                }}
              >
                — {aboutConfig.presentLabel}
              </span>
            </div>

            {/* Active chapter — keyed remount plays aboutCityIn on each arrival */}
            <div key={activeCity} className="about-city-in" style={{ marginTop: isMobile ? 14 : 24 }}>
              <p
                className="font-serif-display"
                style={{
                  fontSize: isMobile ? 20 : 24,
                  fontWeight: 400,
                  color: '#EDEAE3',
                  letterSpacing: '-0.02em',
                  margin: 0,
                }}
              >
                {city.name}
                <span
                  className="font-sans-body"
                  style={{
                    marginLeft: 12,
                    fontSize: 10,
                    letterSpacing: '0.28em',
                    color: 'rgba(200,199,187,0.85)',
                    textTransform: 'uppercase',
                    verticalAlign: '0.25em',
                  }}
                >
                  {city.latin}
                </span>
              </p>
              <p
                className="font-sans-body"
                style={{
                  fontSize: 13,
                  lineHeight: 1.9,
                  fontWeight: 300,
                  color: 'rgba(237, 234, 227,0.6)',
                  margin: 0,
                  marginTop: 8,
                  maxWidth: 320,
                }}
              >
                {city.caption}
              </p>
            </div>

            {/* Progress rail — four stations, click to revisit */}
            <div
              style={{
                display: 'flex',
                /* top-aligned: a station whose name wraps (San Francisco)
                   must not push its year below the others */
                alignItems: 'flex-start',
                gap: isMobile ? 18 : 26,
                marginTop: isMobile ? 20 : 36,
              }}
            >
              {aboutConfig.cities.map((c, i) => {
                const on = i <= activeCity;
                const cur = i === activeCity;
                return (
                  <button
                    key={c.id}
                    onClick={() => jumpToCity(i)}
                    className="font-sans-body"
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: '10px 0 0',
                      cursor: 'pointer',
                      textAlign: 'left',
                      borderTop: `1px solid ${on ? 'rgba(200,199,187,0.7)' : 'rgba(255,255,255,0.14)'}`,
                      transition: 'border-color 0.5s ease',
                      minWidth: 44,
                    }}
                  >
                    <span
                      style={{
                        display: 'block',
                        fontSize: 12,
                        letterSpacing: '0.1em',
                        /* visited and future stations step down by token, not by alpha, so
                           every state still reads (2026-12-03: 0.3 measured 2.45:1) */
                        color: cur ? 'rgba(200,199,187,0.95)' : on ? 'var(--paper-mid)' : 'var(--paper-low)',
                        transition: 'color 0.5s ease',
                      }}
                    >
                      {c.year}
                    </span>
                    <span
                      style={{
                        display: 'block',
                        fontSize: 10,
                        letterSpacing: '0.18em',
                        textTransform: 'uppercase',
                        color: cur ? 'rgba(237, 234, 227,0.85)' : 'var(--paper-low)',
                        marginTop: 3,
                        transition: 'color 0.5s ease',
                      }}
                    >
                      {isMobile ? c.name : c.latin}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Scroll hint */}
            <div
              ref={hintRef}
              style={{
                marginTop: isMobile ? 16 : 34,
                transition: 'opacity 0.6s ease',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <span
                className="scroll-hint-line"
                style={{ display: 'block', width: 1, height: 34, background: 'rgba(237, 234, 227,0.5)' }}
              />
              <span
                className="font-sans-body"
                style={{ fontSize: 11, letterSpacing: '0.2em', color: 'rgba(237, 234, 227,0.6)' }}
              >
                {aboutConfig.scrollHint}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ——— Bio ———
          The name heads the reading column and the portrait faces it, top
          edges aligned, so picture and text read as one block. Name, then the
          positioning line, then the story; education closes as a quiet row. */}
      <section
        style={{
          position: 'relative',
          padding: isMobile ? '12vh 8vw' : '16vh 8vw',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          background: '#141413',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : 'clamp(220px, 22vw, 300px) minmax(0, 36em)',
            gridTemplateAreas: isMobile
              ? '"title" "lead" "portrait" "body"'
              : '"portrait title" "portrait lead" "portrait body"',
            gridTemplateRows: isMobile ? undefined : 'auto auto 1fr',
            columnGap: 'clamp(40px, 6vw, 96px)',
          }}
        >
          <h1
            className="font-serif-display"
            style={{
              gridArea: 'title',
              fontSize: isMobile ? 32 : 'clamp(32px, 3.4vw, 44px)',
              fontWeight: 520,
              lineHeight: 1.1,
              color: '#ffffff',
              letterSpacing: '-0.02em',
              margin: 0,
            }}
          >
            {aboutConfig.bioTitle}
          </h1>

          <p
            className="font-serif-display"
            style={{
              gridArea: 'lead',
              fontSize: isMobile ? 19 : 'clamp(20px, 1.75vw, 25px)',
              fontWeight: 400,
              lineHeight: 1.55,
              color: 'var(--paper)',
              margin: 0,
              marginTop: isMobile ? 18 : 22,
              textWrap: 'balance',
              /* Chinese breaks only at the space or punctuation, never
                 inside a word; the config keeps "AI 应用" on one line */
              wordBreak: 'keep-all',
            }}
          >
            {aboutConfig.bioLead}
          </p>

          {philosophyConfig.avatarPath && (
            <figure
              style={{
                gridArea: 'portrait',
                margin: isMobile ? '36px 0 0' : '6px 0 0',
                padding: 0,
                maxWidth: isMobile ? 280 : undefined,
                ...(isMobile ? null : { position: 'sticky' as const, top: '12vh', alignSelf: 'start' }),
              }}
            >
              <img
                src={publicAsset(philosophyConfig.avatarPath)}
                srcSet={`${publicAsset('images/avatar-600.jpg')} 600w, ${publicAsset(philosophyConfig.avatarPath)} 1080w`}
                sizes={isMobile ? '280px' : '300px'}
                alt={aboutConfig.portraitAlt}
                width={1080}
                height={1440}
                loading="lazy"
                decoding="async"
                style={{
                  height: 'auto',
                  display: 'block',
                  width: '100%',
                  aspectRatio: '3 / 4',
                  objectFit: 'cover',
                  borderRadius: 2,
                  border: '1px solid rgba(255,255,255,0.12)',
                }}
              />
            </figure>
          )}

          <div style={{ gridArea: 'body', marginTop: isMobile ? 36 : 36 }}>
            {aboutConfig.bioParagraphs.map((para, i) => (
              <p
                key={i}
                className="font-sans-body"
                style={{
                  fontSize: isMobile ? 15 : 16,
                  lineHeight: lang === 'zh' ? 1.9 : 1.7,
                  fontWeight: 400,
                  color: 'var(--paper-mid)',
                  margin: 0,
                  marginBottom: i === aboutConfig.bioParagraphs.length - 1 ? 0 : '1.25em',
                }}
              >
                {para}
              </p>
            ))}

            {/* Education — secondary: one hairline row, aux size, no label
                on screen (the heading stays for screen readers). */}
            <div
              style={{
                marginTop: isMobile ? 44 : 56,
                borderTop: '1px solid var(--hairline)',
                paddingTop: 18,
              }}
            >
              <h2 className="sr-only">{aboutConfig.eduLabel}</h2>
              {aboutConfig.eduItems.map((edu) => (
                <div
                  key={edu.school}
                  className="font-sans-body"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : 'auto minmax(0, 1fr)',
                    columnGap: 24,
                    rowGap: 4,
                    alignItems: 'baseline',
                    fontSize: 'var(--fs-aux)',
                    lineHeight: 1.6,
                  }}
                >
                  <span style={{ color: 'var(--paper-low)', fontVariantNumeric: 'tabular-nums', letterSpacing: '0.04em' }}>
                    {edu.period}
                  </span>
                  {/* school and degree share a cell, so a wrapped degree lines
                      up under the school instead of under the years */}
                  <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: isMobile ? '4px 0' : '2px 24px' }}>
                    <span style={{ color: 'var(--paper-mid)', fontSize: 14, flexBasis: isMobile ? '100%' : 'auto' }}>{edu.school}</span>
                    <span style={{ color: 'var(--paper-low)' }}>{edu.detail}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ——— Career timeline ——— */}
      <section
        style={{
          position: 'relative',
          padding: isMobile ? '12vh 8vw' : '16vh 8vw',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          background: '#141413',
        }}
      >
        <h2
          className="font-serif-display"
          style={{
            fontSize: 'clamp(28px, 4vw, 48px)',
            fontWeight: 520,
            color: '#ffffff',
            letterSpacing: '-0.02em',
            margin: 0,
            marginBottom: isMobile ? 48 : 72,
          }}
        >
          {experienceConfig.title}
        </h2>

        <div style={{ borderLeft: '1px solid rgba(255,255,255,0.12)', marginLeft: 4 }}>
          {experienceConfig.jobs.map((job, i) => (
            <div
              key={job.company}
              style={{
                position: 'relative',
                paddingLeft: isMobile ? 32 : 48,
                paddingBottom: i === experienceConfig.jobs.length - 1 ? 0 : 56,
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  left: -5,
                  top: 8,
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  background: i === 0 ? '#C8C7BB' : 'rgba(237, 234, 227,0.4)',
                  boxShadow: i === 0 ? '0 0 12px rgba(200,199,187,0.6)' : 'none',
                }}
              />
              <p
                className="font-sans-body"
                style={{
                  fontSize: 11,
                  letterSpacing: '0.25em',
                  color: i === 0 ? '#C8C7BB' : 'rgba(237, 234, 227,0.62)',
                  textTransform: 'uppercase',
                  margin: 0,
                  marginBottom: 10,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><CalendarDays size={12} strokeWidth={1.5} aria-hidden="true" />{job.period}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginLeft: 18 }}><MapPin size={12} strokeWidth={1.5} aria-hidden="true" />{job.location}</span>
              </p>
              {job.logoPath && (
                <img
                  src={publicAsset(job.logoPath)}
                  alt={`${job.company} logo`}
                  style={{
                    height: isMobile ? 18 : 22,
                    width: 'auto',
                    opacity: 0.9,
                    marginBottom: 14,
                    display: 'block',
                  }}
                />
              )}
              <h3
                className="font-serif-display"
                style={{
                  fontSize: isMobile ? 24 : 28,
                  fontWeight: 400,
                  color: '#EDEAE3',
                  letterSpacing: '-0.02em',
                  margin: 0,
                  marginBottom: 6,
                }}
              >
                {job.company}
              </h3>
              <p
                className="font-sans-body"
                style={{
                  fontSize: 13,
                  letterSpacing: '0.1em',
                  color: 'rgba(237, 234, 227,0.6)',
                  margin: 0,
                  marginBottom: 14,
                }}
              >
                {job.role}
              </p>
              <p
                className="font-sans-body"
                style={{
                  fontSize: 14,
                  lineHeight: 1.9,
                  fontWeight: 300,
                  color: 'rgba(237, 234, 227,0.6)',
                  margin: 0,
                  maxWidth: 560,
                }}
              >
                {job.summary}
              </p>
            </div>
          ))}
        </div>

        {/* Practice glossary — capabilities sit between the track record and
         * the client proof: timeline shows where, these rows define what. */}
        <div
          style={{
            marginTop: isMobile ? 64 : 88,
            marginLeft: isMobile ? 36 : 52,
            paddingTop: isMobile ? 32 : 40,
            borderTop: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <MediumsGlossary embedded />
        </div>

        {/* Clients */}
        <div
          style={{
            marginTop: isMobile ? 64 : 88,
            marginLeft: isMobile ? 36 : 52,
            paddingTop: isMobile ? 32 : 40,
            borderTop: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <h3
            className="font-serif-display"
            style={{
              fontSize: isMobile ? 20 : 24,
              fontWeight: 520,
              color: '#EDEAE3',
              letterSpacing: '-0.02em',
              margin: 0,
              marginBottom: isMobile ? 28 : 36,
            }}
          >
            {experienceConfig.clientsTitle}
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: isMobile ? '24px 32px' : '32px 56px' }}>
            {experienceConfig.clients.map((client) => (
              <div key={client.name} style={{ minWidth: isMobile ? '40%' : 'auto' }}>
                <p
                  className="font-serif-display"
                  style={{
                    fontSize: isMobile ? 17 : 19,
                    fontWeight: 400,
                    color: 'rgba(237, 234, 227,0.85)',
                    letterSpacing: '-0.02em',
                    margin: 0,
                    marginBottom: 4,
                  }}
                >
                  {client.name}
                </p>
                <p
                  className="font-sans-body"
                  style={{ fontSize: 11, letterSpacing: '0.15em', color: 'rgba(237, 234, 227,0.6)', margin: 0 }}
                >
                  {client.industry}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Résumé + contact coda */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            marginTop: isMobile ? 48 : 64,
            marginLeft: isMobile ? 36 : 52,
          }}
        >
          {/* The same two controls the home page uses: the résumé as a quiet
              ghost button, the conversation as the one primary action. */}
          <a
            className="ghost-button font-sans-body"
            href={publicAsset(experienceConfig.resumePath)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Download size={14} strokeWidth={1.6} aria-hidden="true" />
            {experienceConfig.resumeLabel}
          </a>
          <a className="cta-signal font-sans-body" href={aboutConfig.contactCtaHref}>
            <Mail size={15} strokeWidth={1.6} aria-hidden="true" />
            {aboutConfig.contactCtaLabel}
          </a>
        </div>
      </section>
    </div>
  );
}
