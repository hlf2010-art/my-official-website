import { ArrowRight } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useConfigs } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { deriveJourney } from '../pages/about/journeyMath';
import type { JourneyCanvasHandle } from '../pages/about/JourneyCanvas';

/* Keep the map data and canvas renderer out of the homepage entry bundle. It
 * becomes useful only when this lower-page section is approaching the viewport. */
const JourneyCanvas = lazy(() => import('../pages/about/JourneyCanvas'));

/* Home teaser for the standalone About page. The route is presented as a
 * complete map here; the full page retains the scroll-led chapter narrative. */
export default function Experience() {
  const { aboutConfig } = useConfigs();
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();
  const mapHostRef = useRef<HTMLDivElement>(null);
  const [loadMap, setLoadMap] = useState(false);

  const years = useMemo(() => aboutConfig.cities.map((city) => city.year), [aboutConfig.cities]);
  const completedJourney = useMemo(() => deriveJourney(1, years), [years]);

  const openAbout = useCallback(() => {
    window.dispatchEvent(new CustomEvent('linfeng-open-about'));
  }, []);

  const setMapRef = useCallback(
    (canvas: JourneyCanvasHandle | null) => {
      if (canvas) canvas.draw(completedJourney);
    },
    [completedJourney]
  );

  useEffect(() => {
    const host = mapHostRef.current;
    if (!host || loadMap) return;

    if (!('IntersectionObserver' in window)) {
      const frame = requestAnimationFrame(() => setLoadMap(true));
      return () => cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setLoadMap(true);
        observer.disconnect();
      },
      { rootMargin: '480px 0px' }
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, [loadMap]);

  return (
    <section
      aria-labelledby="experience-title"
      style={{
        position: 'relative',
        width: '100%',
        background: '#141413',
        zIndex: 4,
        padding: isMobile ? '12vh 8vw' : '16vh 8vw',
        borderTop: '1px solid rgba(237, 234, 227,0.06)',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : 'minmax(230px, 0.62fr) minmax(0, 1.38fr)',
          gap: isMobile ? '40px' : 'clamp(48px, 7vw, 120px)',
          alignItems: 'start',
        }}
      >
        <div>
          <p
            className="font-sans-body"
            style={{
              fontSize: 'var(--fs-eyebrow)',
              letterSpacing: '0.2em',
              color: 'rgba(237, 234, 227,0.6)',
              textTransform: 'uppercase',
              margin: '0 0 16px',
            }}
          >
            {aboutConfig.teaserLabel}
          </p>
          <h2
            id="experience-title"
            className="font-serif-display"
            style={{
              fontSize: 'clamp(28px, 4vw, 48px)',
              fontWeight: 520,
              color: '#EDEAE3',
              letterSpacing: '-0.02em',
              margin: 0,
            }}
          >
            {aboutConfig.teaserTitle}
          </h2>
          <p
            className="font-sans-body"
            style={{
              fontSize: '14px',
              lineHeight: 1.9,
              fontWeight: 300,
              color: 'rgba(237, 234, 227,0.6)',
              margin: isMobile ? '24px 0 0' : '28px 0 0',
              maxWidth: '360px',
            }}
          >
            {aboutConfig.teaserLine}
          </p>
          <button
            onClick={openAbout}
            className="font-sans-body showcase-cta"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              marginTop: isMobile ? '28px' : '36px',
              padding: '13px 30px',
              borderRadius: '40px',
              border: '1px solid rgba(200,199,187,0.5)',
              background: 'rgba(200,199,187,0.08)',
              color: '#EDEAE3',
              fontSize: '13px',
              letterSpacing: '0.15em',
              cursor: 'pointer',
              transition: 'border-color 0.35s ease, background-color 0.35s ease',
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
            {aboutConfig.teaserCta}
            <ArrowRight className="cta-arrow" size={14} strokeWidth={1.5} />
          </button>
        </div>

        <div
          ref={mapHostRef}
          aria-hidden="true"
          style={{
            position: 'relative',
            minHeight: isMobile ? '300px' : 'min(38vw, 430px)',
            overflow: 'hidden',
            /* The route belongs to the section, not a framed panel. A soft
             * mask lets the cartographic field dissolve into the ink ground. */
            maskImage: isMobile
              ? 'linear-gradient(to bottom, transparent, #000 9%, #000 91%, transparent)'
              : 'radial-gradient(ellipse 92% 86% at center, #000 62%, transparent 100%)',
            WebkitMaskImage: isMobile
              ? 'linear-gradient(to bottom, transparent, #000 9%, #000 91%, transparent)'
              : 'radial-gradient(ellipse 92% 86% at center, #000 62%, transparent 100%)',
          }}
        >
          {loadMap && (
            <Suspense fallback={null}>
              <JourneyCanvas
                ref={setMapRef}
                cities={aboutConfig.cities}
                clusterLabel={aboutConfig.clusterLabel}
                ambient={!reducedMotion}
                onCityClick={openAbout}
              />
            </Suspense>
          )}
        </div>
      </div>

      <ol
        aria-label={aboutConfig.teaserLabel}
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(4, minmax(0, 1fr))',
          columnGap: isMobile ? '20px' : '32px',
          rowGap: isMobile ? '28px' : '0',
          listStyle: 'none',
          padding: 0,
          margin: isMobile ? '40px 0 0' : '56px 0 0',
        }}
      >
        {aboutConfig.cities.map((city, index) => (
          <li
            key={city.id}
            style={{
              borderTop: '1px solid rgba(237, 234, 227,0.19)',
              paddingTop: '14px',
            }}
          >
            <p
              className="font-sans-body"
              style={{
                fontSize: '10px',
                letterSpacing: '0.2em',
                color: index === aboutConfig.cities.length - 1 ? 'rgba(200,199,187,0.92)' : 'rgba(237, 234, 227,0.64)',
                margin: 0,
              }}
            >
              {city.year}{index === aboutConfig.cities.length - 1 ? ` — ${aboutConfig.presentLabel}` : ''}
            </p>
            <p
              className="font-serif-display"
              style={{
                fontSize: isMobile ? '22px' : 'clamp(22px, 2vw, 30px)',
                fontWeight: 520,
                color: '#EDEAE3',
                letterSpacing: '-0.02em',
                lineHeight: 1.2,
                margin: '10px 0 0',
              }}
            >
              {city.name}
            </p>
            <p
              className="font-sans-body"
              style={{
                fontSize: '12px',
                lineHeight: 1.7,
                color: 'rgba(237, 234, 227,0.6)',
                margin: '9px 0 0',
                maxWidth: '220px',
              }}
            >
              {city.caption}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
