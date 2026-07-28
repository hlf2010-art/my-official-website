import { ArrowRight } from 'lucide-react';
import { useConfigs } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';

/* Home teaser for the standalone About page: the résumé moved there; what
 * remains here is the route — four cities as a typographic itinerary and a
 * door into the journey. */
export default function Experience() {
  const { experienceConfig, aboutConfig } = useConfigs();
  const isMobile = useIsMobile();

  const openAbout = () => {
    window.dispatchEvent(new CustomEvent('linfeng-open-about'));
  };

  return (
    <section
      style={{
        position: 'relative',
        width: '100%',
        background: '#050A0F',
        zIndex: 4,
        padding: isMobile ? '12vh 8vw' : '16vh 8vw',
        borderTop: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      <p
        className="font-sans-body"
        style={{
          fontSize: '12px',
          letterSpacing: '0.3em',
          color: 'rgba(237,232,228,0.35)',
          textTransform: 'uppercase',
          marginBottom: '16px',
        }}
      >
        {experienceConfig.sectionLabel}
      </p>
      <h2
        className="font-serif-display"
        style={{
          fontSize: 'clamp(28px, 4vw, 48px)',
          fontWeight: 300,
          color: '#ffffff',
          letterSpacing: '0.05em',
          margin: 0,
          marginBottom: isMobile ? '40px' : '56px',
        }}
      >
        {experienceConfig.title}
      </h2>

      {/* The itinerary — city names in serif, years pinned underneath */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          rowGap: '28px',
        }}
      >
        {aboutConfig.cities.map((city, i) => (
          <div key={city.id} style={{ display: 'flex', alignItems: 'flex-start' }}>
            <div>
              <p
                className="font-serif-display"
                style={{
                  fontSize: isMobile ? '24px' : 'clamp(26px, 3vw, 38px)',
                  fontWeight: 300,
                  color: i === aboutConfig.cities.length - 1 ? '#EDE8E4' : 'rgba(237,232,228,0.8)',
                  letterSpacing: '0.05em',
                  margin: 0,
                  lineHeight: 1.2,
                }}
              >
                {city.name}
              </p>
              <p
                className="font-sans-body"
                style={{
                  fontSize: '11px',
                  letterSpacing: '0.25em',
                  color: i === aboutConfig.cities.length - 1 ? 'rgba(48,176,208,0.9)' : 'rgba(237,232,228,0.4)',
                  margin: '8px 0 0',
                }}
              >
                {city.year}
                {i === aboutConfig.cities.length - 1 ? ` — ${aboutConfig.presentLabel}` : ''}
              </p>
            </div>
            {i < aboutConfig.cities.length - 1 && (
              <span
                aria-hidden="true"
                style={{
                  display: 'block',
                  width: isMobile ? '28px' : '56px',
                  height: '1px',
                  background: 'rgba(237,232,228,0.22)',
                  margin: isMobile ? '18px 14px 0' : '22px 22px 0',
                }}
              />
            )}
          </div>
        ))}
      </div>

      <p
        className="font-sans-body"
        style={{
          fontSize: '14px',
          lineHeight: 1.9,
          fontWeight: 300,
          color: 'rgba(237,232,228,0.55)',
          margin: 0,
          marginTop: isMobile ? '36px' : '48px',
          maxWidth: '520px',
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
          marginTop: isMobile ? '32px' : '40px',
          padding: '13px 30px',
          borderRadius: '40px',
          border: '1px solid rgba(48,176,208,0.5)',
          background: 'rgba(48,176,208,0.08)',
          color: '#EDE8E4',
          fontSize: '13px',
          letterSpacing: '0.15em',
          cursor: 'pointer',
          transition: 'border-color 0.35s ease, background-color 0.35s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = 'rgba(48,176,208,0.9)';
          e.currentTarget.style.background = 'rgba(48,176,208,0.16)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = 'rgba(48,176,208,0.5)';
          e.currentTarget.style.background = 'rgba(48,176,208,0.08)';
        }}
      >
        {aboutConfig.teaserCta}
        <ArrowRight className="cta-arrow" size={14} strokeWidth={1.5} />
      </button>
    </section>
  );
}
