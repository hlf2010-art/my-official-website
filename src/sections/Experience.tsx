import { useLayoutEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { useConfigs } from '../i18n';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

export default function Experience() {
  const { experienceConfig } = useConfigs();
  const isMobile = useIsMobile();
  const reduced = usePrefersReducedMotion();
  /* Default visible: the reveal transition is an enhancement only. Content
   * is hidden (post-layout, pre-paint) solely when the section starts below
   * the fold AND the observer is guaranteed to bring it back — so a missed
   * or bypassed trigger can never leave the timeline blank. */
  const [visible, setVisible] = useState(true);
  const sectionRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = sectionRef.current;
    if (!el || reduced || !('IntersectionObserver' in window)) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return; // starts in view
    setVisible(false);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced]);

  if (experienceConfig.jobs.length === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      style={{
        position: 'relative',
        width: '100%',
        background: '#050A0F',
        zIndex: 4,
        padding: isMobile ? '12vh 8vw' : '16vh 8vw',
        borderTop: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      {/* Header */}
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
          marginBottom: isMobile ? '48px' : '72px',
        }}
      >
        {experienceConfig.title}
      </h2>

      {/* Timeline */}
      <div
        style={{
          borderLeft: '1px solid rgba(255,255,255,0.12)',
          marginLeft: '4px',
        }}
      >
        {experienceConfig.jobs.map((job, i) => (
          <div
            key={job.company}
            style={{
              position: 'relative',
              paddingLeft: isMobile ? '32px' : '48px',
              paddingBottom: i === experienceConfig.jobs.length - 1 ? 0 : '56px',
              opacity: visible ? 1 : 0,
              transform: visible ? 'translateY(0)' : 'translateY(20px)',
              transition: `opacity 0.7s ease ${i * 0.15}s, transform 0.7s cubic-bezier(0.22,1,0.36,1) ${i * 0.15}s`,
            }}
          >
            {/* Dot */}
            <span
              style={{
                position: 'absolute',
                left: '-5px',
                top: '8px',
                width: '9px',
                height: '9px',
                borderRadius: '50%',
                background: i === 0 ? '#30B0D0' : 'rgba(237,232,228,0.4)',
                boxShadow: i === 0 ? '0 0 12px rgba(48,176,208,0.6)' : 'none',
              }}
            />
            <p
              className="font-sans-body"
              style={{
                fontSize: '11px',
                letterSpacing: '0.25em',
                color: i === 0 ? '#30B0D0' : 'rgba(237,232,228,0.45)',
                textTransform: 'uppercase',
                margin: 0,
                marginBottom: '10px',
              }}
            >
              {job.period} · {job.location}
            </p>
            {job.logoPath && (
              <img
                src={job.logoPath}
                alt={`${job.company} logo`}
                style={{
                  height: isMobile ? '18px' : '22px',
                  width: 'auto',
                  opacity: 0.9,
                  marginBottom: '14px',
                  display: 'block',
                }}
              />
            )}
            <h3
              className="font-serif-display"
              style={{
                fontSize: isMobile ? '24px' : '28px',
                fontWeight: 400,
                color: '#EDE8E4',
                letterSpacing: '0.04em',
                margin: 0,
                marginBottom: '6px',
              }}
            >
              {job.company}
            </h3>
            <p
              className="font-sans-body"
              style={{
                fontSize: '13px',
                letterSpacing: '0.1em',
                color: 'rgba(237,232,228,0.6)',
                margin: 0,
                marginBottom: '14px',
              }}
            >
              {job.role}
            </p>
            <p
              className="font-sans-body"
              style={{
                fontSize: '14px',
                lineHeight: 1.9,
                fontWeight: 300,
                color: 'rgba(237,232,228,0.55)',
                margin: 0,
                maxWidth: '560px',
              }}
            >
              {job.summary}
            </p>
          </div>
        ))}
      </div>

      {/* Selected clients */}
      <div
        style={{
          marginTop: isMobile ? '64px' : '88px',
          marginLeft: isMobile ? '36px' : '52px',
          paddingTop: isMobile ? '32px' : '40px',
          borderTop: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <p
          className="font-sans-body"
          style={{
            fontSize: '11px',
            letterSpacing: '0.3em',
            color: 'rgba(237,232,228,0.35)',
            textTransform: 'uppercase',
            margin: 0,
            marginBottom: '10px',
          }}
        >
          {experienceConfig.clientsLabel}
        </p>
        <h3
          className="font-serif-display"
          style={{
            fontSize: isMobile ? '20px' : '24px',
            fontWeight: 300,
            color: '#EDE8E4',
            letterSpacing: '0.05em',
            margin: 0,
            marginBottom: isMobile ? '28px' : '36px',
          }}
        >
          {experienceConfig.clientsTitle}
        </h3>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: isMobile ? '24px 32px' : '32px 56px',
          }}
        >
          {experienceConfig.clients.map((client) => (
            <div key={client.name} style={{ minWidth: isMobile ? '40%' : 'auto' }}>
              <p
                className="font-serif-display"
                style={{
                  fontSize: isMobile ? '17px' : '19px',
                  fontWeight: 400,
                  color: 'rgba(237,232,228,0.85)',
                  letterSpacing: '0.04em',
                  margin: 0,
                  marginBottom: '4px',
                }}
              >
                {client.name}
              </p>
              <p
                className="font-sans-body"
                style={{
                  fontSize: '11px',
                  letterSpacing: '0.15em',
                  color: 'rgba(237,232,228,0.4)',
                  margin: 0,
                }}
              >
                {client.industry}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Resume download */}
      <a
        href={experienceConfig.resumePath}
        download
        className="font-sans-body resume-btn"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '10px',
          marginTop: isMobile ? '48px' : '64px',
          marginLeft: isMobile ? '36px' : '52px',
          padding: '13px 30px',
          borderRadius: '40px',
          border: '1px solid rgba(255,255,255,0.35)',
          background: 'transparent',
          color: '#EDE8E4',
          fontSize: '13px',
          letterSpacing: '0.15em',
          textDecoration: 'none',
          transition: 'all 0.35s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = 'rgba(48,176,208,0.8)';
          e.currentTarget.style.background = 'rgba(48,176,208,0.1)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.35)';
          e.currentTarget.style.background = 'transparent';
        }}
      >
        <Download size={15} strokeWidth={1.5} className="cta-icon" />
        {experienceConfig.resumeLabel}
      </a>
    </section>
  );
}
