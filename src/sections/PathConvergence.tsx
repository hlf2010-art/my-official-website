import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useConfigs } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

gsap.registerPlugin(ScrollTrigger);

const ACCENT = '#C8C7BB';

/**
 * 「来路」— the career-throughline section.
 * Four disciplines, each row stepping further right, converging on the
 * present: the layout itself performs the decade-long convergence the
 * copy describes. Rows reveal on scroll; the rail line draws downward.
 */
export default function PathConvergence() {
  const { pathConfig } = useConfigs();
  const isMobile = useIsMobile();
  const reduced = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    /* Reduced motion: skip the reveal tweens entirely — rows stay visible. */
    if (!root || reduced) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-path-reveal]').forEach((el, i) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.9,
            ease: 'power3.out',
            delay: (i % 4) * 0.06,
            scrollTrigger: { trigger: el, start: 'top 88%' },
          }
        );
      });
      gsap.utils.toArray<HTMLElement>('[data-path-line]').forEach((el) => {
        gsap.fromTo(
          el,
          { scaleY: 0 },
          {
            scaleY: 1,
            duration: 0.8,
            ease: 'power2.out',
            scrollTrigger: { trigger: el, start: 'top 90%' },
          }
        );
      });
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  const textShadow = '0 2px 24px rgba(0,0,0,0.45)';
  const indentStep = isMobile ? 0 : 56;

  return (
    <section
      ref={rootRef}
      style={{ position: 'relative', width: '100%', overflow: 'hidden' }}
    >
      <div
        style={{
          maxWidth: 1040,
          margin: '0 auto',
          padding: isMobile ? '14vh 7vw' : '18vh 4vw',
        }}
      >
        {/* header */}
        <div data-path-reveal>
          <p
            className="font-sans-body"
            style={{
              fontSize: 'var(--fs-eyebrow)',
              letterSpacing: '0.2em',
              color: 'rgba(255,255,255,0.6)',
              textTransform: 'uppercase',
              margin: 0,
              marginBottom: 22,
              textShadow,
            }}
          >
            {pathConfig.eyebrow}
          </p>
          <h2
            className="font-serif-display"
            style={{
              fontSize: 'clamp(30px, 3.4vw, 48px)',
              fontWeight: 300,
              letterSpacing: '0.05em',
              lineHeight: 1.25,
              color: '#ffffff',
              margin: 0,
              marginBottom: 26,
              textShadow,
            }}
          >
            {pathConfig.title}
          </h2>
          <p
            className="font-sans-body"
            style={{
              fontSize: 15,
              lineHeight: 2,
              fontWeight: 300,
              color: 'rgba(255,255,255,0.8)',
              margin: 0,
              maxWidth: 640,
              textShadow,
            }}
          >
            {pathConfig.intro}
          </p>
        </div>

        {/* converging stages */}
        <div style={{ marginTop: isMobile ? '7vh' : '9vh', display: 'flex', flexDirection: 'column' }}>
          {pathConfig.stages.map((s, i) => {
            const last = i === pathConfig.stages.length - 1;
            return (
              <div
                key={s.discipline}
                data-path-reveal
                style={{
                  marginLeft: i * indentStep,
                  display: 'flex',
                  gap: isMobile ? 16 : 26,
                  padding: isMobile ? '20px 0' : '24px 0',
                  borderTop: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.08)',
                  alignItems: 'flex-start',
                }}
              >
                {/* number + rail */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    flexShrink: 0,
                    width: 34,
                    alignSelf: 'stretch',
                  }}
                >
                  <span
                    className="font-serif-display"
                    style={{
                      fontSize: 20,
                      fontWeight: 400,
                      color: last ? ACCENT : 'rgba(255,255,255,0.4)',
                      lineHeight: 1,
                      paddingTop: 2,
                    }}
                  >
                    0{i + 1}
                  </span>
                  {i < pathConfig.stages.length - 1 && (
                    <span
                      data-path-line
                      style={{
                        flex: 1,
                        width: 1,
                        marginTop: 10,
                        background: 'linear-gradient(180deg, rgba(255,255,255,0.22), rgba(255,255,255,0.05))',
                        transformOrigin: 'top',
                      }}
                    />
                  )}
                </div>

                {/* discipline + org */}
                <div style={{ flex: isMobile ? '1' : '0 0 42%', minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span
                      className="font-serif-display"
                      style={{
                        fontSize: last ? 'clamp(19px, 2vw, 25px)' : 'clamp(17px, 1.7vw, 22px)',
                        fontWeight: last ? 400 : 300,
                        letterSpacing: '0.04em',
                        color: last ? '#ffffff' : 'rgba(255,255,255,0.85)',
                        textShadow,
                      }}
                    >
                      {s.discipline}
                    </span>
                    {last && (
                      <span
                        className="font-sans-body"
                        style={{
                          fontSize: 'var(--fs-eyebrow)',
                          letterSpacing: '0.14em',
                          color: ACCENT,
                          border: `1px solid ${ACCENT}55`,
                          background: `${ACCENT}14`,
                          borderRadius: 999,
                          padding: '3px 10px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {pathConfig.nowLabel}
                      </span>
                    )}
                  </div>
                  <div
                    className="font-sans-body"
                    style={{
                      fontSize: 11.5,
                      letterSpacing: '0.12em',
                      color: 'rgba(255,255,255,0.5)',
                      marginTop: 7,
                      textTransform: 'uppercase',
                      textShadow,
                    }}
                  >
                    {s.org}
                  </div>
                  {isMobile && (
                    <div
                      className="font-sans-body"
                      style={{
                        fontSize: 12.5,
                        lineHeight: 1.8,
                        fontWeight: 300,
                        color: last ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.6)',
                        marginTop: 8,
                        paddingLeft: 10,
                        borderLeft: `1px solid ${last ? ACCENT + '66' : 'rgba(255,255,255,0.1)'}`,
                        textShadow,
                      }}
                    >
                      {s.gained}
                    </div>
                  )}
                </div>

                {/* what he carried forward */}
                <div
                  className="font-sans-body"
                  style={{
                    flex: 1,
                    fontSize: 13,
                    lineHeight: 1.9,
                    fontWeight: 300,
                    color: last ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.6)',
                    marginTop: isMobile ? 4 : 3,
                    paddingLeft: isMobile ? 0 : 12,
                    borderLeft: isMobile ? 'none' : `1px solid ${last ? ACCENT + '66' : 'rgba(255,255,255,0.1)'}`,
                    textShadow,
                    display: isMobile ? 'none' : 'block',
                  }}
                >
                  {s.gained}
                </div>
              </div>
            );
          })}
        </div>

        {/* statements */}
        <div style={{ marginTop: isMobile ? '8vh' : '10vh', maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 24 }}>
          {pathConfig.statements.map((t) => (
            <p
              key={t.slice(0, 12)}
              data-path-reveal
              className="font-sans-body"
              style={{
                fontSize: 15,
                lineHeight: 2,
                fontWeight: 300,
                color: 'rgba(255,255,255,0.8)',
                margin: 0,
                textShadow,
              }}
            >
              {t}
            </p>
          ))}

          {/* certifications */}
          <div data-path-reveal style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 6 }}>
            <span
              className="font-sans-body"
              style={{ fontSize: 'var(--fs-eyebrow)', letterSpacing: '0.22em', color: 'rgba(255,255,255,0.45)', textTransform: 'uppercase', textShadow }}
            >
              {pathConfig.certsLabel}
            </span>
            {pathConfig.certs.map((c) => (
              <span
                key={c}
                className="font-sans-body"
                style={{
                  fontSize: 11,
                  letterSpacing: '0.06em',
                  color: 'rgba(255,255,255,0.75)',
                  border: '1px solid rgba(255,255,255,0.18)',
                  borderRadius: 999,
                  padding: '5px 14px',
                  textShadow,
                }}
              >
                {c}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
