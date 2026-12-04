import PageLinks from '../../components/PageLinks';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CalendarDays, Download, Mail, MapPin } from 'lucide-react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useConfigs } from '../../i18n-hooks';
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
            <p
              className="font-sans-body"
              style={{
                fontSize: 11,
                letterSpacing: '0.3em',
                color: 'rgba(237, 234, 227,0.6)',
                textTransform: 'uppercase',
                margin: 0,
                marginBottom: 14,
              }}
            >
              {aboutConfig.eyebrow}
            </p>
            <h1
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
            </h1>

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

      {/* ——— Bio ——— */}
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
            gridTemplateColumns: isMobile ? '1fr' : 'minmax(220px, 4fr) 8fr',
            columnGap: '4vw',
          }}
        >
          <div
            style={
              isMobile
                ? undefined
                : { position: 'sticky', top: '12vh', alignSelf: 'start' }
            }
          >
            <p
              className="font-sans-body"
              style={{
                fontSize: 12,
                letterSpacing: '0.3em',
                color: 'rgba(237, 234, 227,0.6)',
                textTransform: 'uppercase',
                margin: 0,
                marginBottom: 16,
              }}
            >
              {aboutConfig.bioLabel}
            </p>
            <h2
              className="font-serif-display"
              style={{
                fontSize: 'clamp(26px, 3.4vw, 42px)',
                fontWeight: 520,
                color: '#ffffff',
                letterSpacing: '-0.02em',
                margin: 0,
              }}
            >
              {aboutConfig.bioTitle}
            </h2>
            {/* The person behind the text — the same portrait that signs the
                philosophy section, given its formal editorial treatment here. */}
            {philosophyConfig.avatarPath && (
              <figure style={{ margin: isMobile ? '36px 0 0' : '52px 0 0', maxWidth: 280, padding: 0 }}>
                <img
                  src={publicAsset(philosophyConfig.avatarPath)}
                  alt="华临风 · Linfeng Hua"
                  style={{
                    display: 'block',
                    width: '100%',
                    aspectRatio: '3 / 4',
                    objectFit: 'cover',
                    borderRadius: 2,
                    border: '1px solid rgba(255,255,255,0.12)',
                  }}
                />
                <figcaption
                  className="font-sans-body"
                  style={{
                    marginTop: 14,
                    fontSize: 11,
                    letterSpacing: '0.25em',
                    textTransform: 'uppercase',
                    color: 'rgba(237, 234, 227,0.6)',
                  }}
                >
                  华临风{'\u3000'}Linfeng Hua
                </figcaption>
              </figure>
            )}
          </div>
          <div style={{ marginTop: isMobile ? 36 : 6 }}>
            {aboutConfig.bioParagraphs.map((para, i) => (
              <p
                key={i}
                className="font-sans-body"
                style={{
                  fontSize: 15,
                  lineHeight: 2,
                  fontWeight: 300,
                  color: 'rgba(237, 234, 227,0.62)',
                  margin: 0,
                  marginBottom: i === aboutConfig.bioParagraphs.length - 1 ? 0 : 22,
                  maxWidth: 640,
                }}
              >
                {para}
              </p>
            ))}

            {/* Education */}
            <div style={{ marginTop: 48 }}>
              <p
                className="font-sans-body"
                style={{
                  fontSize: 11,
                  letterSpacing: '0.3em',
                  color: 'rgba(237, 234, 227,0.6)',
                  textTransform: 'uppercase',
                  margin: 0,
                  marginBottom: 20,
                }}
              >
                {aboutConfig.eduLabel}
              </p>
              {aboutConfig.eduItems.map((edu) => (
                <div
                  key={edu.school}
                  style={{
                    display: 'flex',
                    flexDirection: isMobile ? 'column' : 'row',
                    gap: isMobile ? 4 : 32,
                    padding: '18px 0',
                    borderTop: '1px solid rgba(255,255,255,0.08)',
                    alignItems: isMobile ? 'flex-start' : 'baseline',
                  }}
                >
                  <span
                    className="font-sans-body"
                    style={{
                      fontSize: 12,
                      letterSpacing: '0.18em',
                      color: 'rgba(200,199,187,0.85)',
                      minWidth: 120,
                    }}
                  >
                    {edu.period}
                  </span>
                  <span
                    className="font-serif-display"
                    style={{ fontSize: 20, color: 'rgba(237, 234, 227,0.9)', letterSpacing: '-0.02em' }}
                  >
                    {edu.school}
                  </span>
                  <span
                    className="font-sans-body"
                    style={{ fontSize: 13, color: 'rgba(237, 234, 227,0.6)', letterSpacing: '0.05em' }}
                  >
                    {edu.detail}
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
        <p
          className="font-sans-body"
          style={{
            fontSize: 12,
            letterSpacing: '0.3em',
            color: 'rgba(237, 234, 227,0.6)',
            textTransform: 'uppercase',
            marginBottom: 16,
          }}
        >
          {experienceConfig.sectionLabel}
        </p>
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
          <p
            className="font-sans-body"
            style={{
              fontSize: 11,
              letterSpacing: '0.3em',
              color: 'rgba(237, 234, 227,0.6)',
              textTransform: 'uppercase',
              margin: 0,
              marginBottom: 10,
            }}
          >
            {experienceConfig.clientsLabel}
          </p>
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
            gap: 16,
            marginTop: isMobile ? 48 : 64,
            marginLeft: isMobile ? 36 : 52,
          }}
        >
          <a
            href={experienceConfig.resumePath}
            download
            className="font-sans-body"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              minHeight: isMobile ? 44 : undefined,
              padding: '13px 30px',
              borderRadius: 40,
              border: '1px solid rgba(255,255,255,0.35)',
              background: 'transparent',
              color: '#EDEAE3',
              fontSize: 13,
              letterSpacing: '0.15em',
              textDecoration: 'none',
              transition: 'all 0.35s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'rgba(200,199,187,0.8)';
              e.currentTarget.style.background = 'rgba(200,199,187,0.1)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.35)';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <Download size={14} strokeWidth={1.5} />
            {experienceConfig.resumeLabel}
          </a>
          <a
            href={aboutConfig.contactCtaHref}
            className="font-sans-body"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              minHeight: isMobile ? 44 : undefined,
              padding: '13px 30px',
              borderRadius: 40,
              border: '1px solid rgba(200,199,187,0.5)',
              background: 'rgba(200,199,187,0.08)',
              color: '#EDEAE3',
              fontSize: 13,
              letterSpacing: '0.15em',
              textDecoration: 'none',
              transition: 'all 0.35s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'rgba(200,199,187,0.9)';
              e.currentTarget.style.background = 'rgba(200,199,187,0.16)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'rgba(200,199,187,0.5)';
              e.currentTarget.style.background = 'rgba(200,199,187,0.08)';
            }}
          >
            <Mail size={14} strokeWidth={1.5} />
            {aboutConfig.contactCtaLabel}
          </a>
        </div>
      </section>
    </div>
  );
}
