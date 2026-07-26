import { useEffect, useState } from 'react';
import type { ProjectData } from '../config';
import { useConfigs } from '../i18n';
import { useIsMobile } from '../hooks/useIsMobile';
import CopilotDashboard from '../components/copilot/CopilotDashboard';
import KoraInteractive from '../components/kora/KoraInteractive';
import BriefingInteractive from '../components/briefing/BriefingInteractive';

interface Props {
  project: ProjectData;
  onBack: () => void;
}

export default function ProjectDetail({ project, onBack }: Props) {
  const { projectDetailConfig } = useConfigs();
  const textShadow = '0 2px 24px rgba(0,0,0,0.45)';
  const isMobile = useIsMobile();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 80);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div
      style={{
        position: 'relative',
        zIndex: 10,
        minHeight: '100vh',
        width: '100%',
        color: '#ffffff',
      }}
    >
      {/* Top bar */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          padding: isMobile ? '10px 5vw' : '12px 4vw',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          transition: 'background-color 0.5s ease',
          backdropFilter: scrolled ? 'blur(8px)' : 'none',
          WebkitBackdropFilter: scrolled ? 'blur(8px)' : 'none',
          backgroundColor: scrolled ? 'rgba(5,10,15,0.7)' : 'transparent',
        }}
      >
        <button
          onClick={onBack}
          className="font-sans-body"
          style={{
            background: 'transparent',
            border: '1px solid rgba(255,255,255,0.4)',
            color: '#ffffff',
            fontSize: 11,
            letterSpacing: '0.25em',
            textTransform: 'uppercase',
            padding: '10px 22px',
            borderRadius: 30,
            cursor: 'pointer',
            textShadow,
          }}
        >
          {projectDetailConfig.backLabel || '←'}
        </button>
        <div
          className="font-sans-body"
          style={{
            fontSize: 10,
            letterSpacing: '0.3em',
            color: 'rgba(255,255,255,0.65)',
            textTransform: 'uppercase',
            textShadow,
          }}
        >
          {project.id} / {project.year}
        </div>
      </div>

      {/* Content — left article / right image (stacked on mobile) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : '1.2fr 1fr',
          gap: isMobile ? '8vh' : '6vw',
          padding: isMobile ? '4vh 6vw 10vh' : '6vh 5vw 12vh',
          alignItems: 'start',
        }}
      >
        {/* Left — article */}
        <article style={{ maxWidth: 560 }}>
          <div
            className="font-sans-body"
            style={{
              fontSize: 10,
              letterSpacing: '0.3em',
              color: 'rgba(255,255,255,0.6)',
              textTransform: 'uppercase',
              marginBottom: 18,
              textShadow,
            }}
          >
            {project.location} · {project.year}
          </div>
          <h1
            className="font-serif-display"
            style={{
              fontSize: 'clamp(36px, 5vw, 72px)',
              fontWeight: 200,
              letterSpacing: '0.06em',
              lineHeight: 1.1,
              margin: 0,
              marginBottom: 24,
              color: '#ffffff',
              textShadow,
            }}
          >
            {project.title}
          </h1>
          <p
            className="font-serif-display"
            style={{
              fontSize: 'clamp(16px, 1.4vw, 20px)',
              fontWeight: 300,
              lineHeight: 1.6,
              color: 'rgba(255,255,255,0.82)',
              fontStyle: 'italic',
              margin: 0,
              marginBottom: 48,
              textShadow,
            }}
          >
            {project.subtitle}
          </p>

          {/* Meta rows */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              marginBottom: 48,
              paddingTop: 20,
              paddingBottom: 24,
              borderTop: '1px solid rgba(255,255,255,0.18)',
              borderBottom: '1px solid rgba(255,255,255,0.18)',
            }}
          >
            {project.meta.map((m) => (
              <div
                key={m.label}
                style={{ display: 'flex', justifyContent: 'space-between', gap: 20 }}
              >
                <span
                  className="font-sans-body"
                  style={{
                    fontSize: 10,
                    letterSpacing: '0.25em',
                    color: 'rgba(255,255,255,0.55)',
                    textTransform: 'uppercase',
                    textShadow,
                  }}
                >
                  {m.label}
                </span>
                <span
                  className="font-sans-body"
                  style={{
                    fontSize: 12,
                    letterSpacing: '0.12em',
                    color: 'rgba(255,255,255,0.88)',
                    textAlign: 'right',
                    textShadow,
                  }}
                >
                  {m.value}
                </span>
              </div>
            ))}
          </div>

          {/* Body sections */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 44 }}>
            {project.sections.map((section) => (
              <section key={section.label} style={{ margin: 0 }}>
                <div
                  className="font-sans-body"
                  style={{
                    fontSize: 10,
                    letterSpacing: '0.3em',
                    color: 'rgba(255,255,255,0.55)',
                    textTransform: 'uppercase',
                    marginBottom: 14,
                    textShadow,
                  }}
                >
                  {section.label}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  {section.paragraphs.map((p, idx) => (
                    <p
                      key={idx}
                      className={
                        section.tone === 'reflection' ? 'font-serif-display' : 'font-sans-body'
                      }
                      style={{
                        fontSize: section.tone === 'reflection' ? 17 : 15,
                        lineHeight: section.tone === 'reflection' ? 1.9 : 2,
                        fontWeight: 300,
                        fontStyle: section.tone === 'reflection' ? 'italic' : 'normal',
                        color:
                          section.tone === 'reflection'
                            ? 'rgba(255,255,255,0.85)'
                            : 'rgba(255,255,255,0.82)',
                        margin: 0,
                        textShadow,
                      }}
                    >
                      {p}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </article>

        {/* Right — image, sticky on desktop / static full-width on mobile */}
        <div
          style={{
            position: isMobile ? 'relative' : 'sticky',
            top: isMobile ? 0 : 120,
            width: '100%',
            maxWidth: isMobile ? '100%' : 420,
            justifySelf: 'center',
          }}
        >
          <div
            style={{
              width: '100%',
              aspectRatio: '1024 / 1536',
              overflow: 'hidden',
            }}
          >
            <img
              src={project.image}
              alt={project.title}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
          </div>
        </div>
      </div>

      {/* Interactive demo — Manufacturing Copilot only */}
      {project.id === 'manufacturing-copilot' && (
        <div id="project-demo" style={{ padding: isMobile ? '0 6vw 12vh' : '0 5vw 14vh' }}>
          <div
            className="font-sans-body"
            style={{
              fontSize: 10,
              letterSpacing: '0.3em',
              color: 'rgba(255,255,255,0.6)',
              textTransform: 'uppercase',
              marginBottom: 20,
              textShadow,
            }}
          >
            {projectDetailConfig.demoLabel}
          </div>
          <div style={{ maxWidth: 1120 }}>
            <CopilotDashboard mode="interactive" />
          </div>
        </div>
      )}

      {/* Interactive demo — HireNow cross-border hiring */}
      {project.id === 'nora-hiring' && (
        <div id="project-demo" style={{ padding: isMobile ? '0 6vw 12vh' : '0 5vw 14vh' }}>
          <div
            className="font-sans-body"
            style={{
              fontSize: 10,
              letterSpacing: '0.3em',
              color: 'rgba(255,255,255,0.6)',
              textTransform: 'uppercase',
              marginBottom: 20,
              textShadow,
            }}
          >
            {projectDetailConfig.koraDemoLabel}
          </div>
          <div style={{ maxWidth: 1120 }}>
            <KoraInteractive />
          </div>
        </div>
      )}

      {/* Interactive demo — Briefing Agent */}
      {project.id === 'briefing-agent' && (
        <div id="project-demo" style={{ padding: isMobile ? '0 6vw 12vh' : '0 5vw 14vh' }}>
          <div
            className="font-sans-body"
            style={{
              fontSize: 10,
              letterSpacing: '0.3em',
              color: 'rgba(255,255,255,0.6)',
              textTransform: 'uppercase',
              marginBottom: 20,
              textShadow,
            }}
          >
            {projectDetailConfig.briefingDemoLabel}
          </div>
          <div style={{ maxWidth: 1120 }}>
            <BriefingInteractive />
          </div>
        </div>
      )}

      {/* Design decisions — the why behind the demo */}
      {project.decisions && project.decisions.length > 0 && (
        <div style={{ padding: isMobile ? '0 6vw 12vh' : '0 5vw 14vh' }}>
          <div
            className="font-sans-body"
            style={{
              fontSize: 10,
              letterSpacing: '0.3em',
              color: 'rgba(255,255,255,0.6)',
              textTransform: 'uppercase',
              marginBottom: 20,
              textShadow,
            }}
          >
            {projectDetailConfig.decisionsLabel}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)',
              gap: 1,
              maxWidth: 1120,
              background: 'rgba(255,255,255,0.14)',
              border: '1px solid rgba(255,255,255,0.14)',
            }}
          >
            {project.decisions.map((d, i) => (
              <div key={d.title} style={{ background: 'rgba(5,10,15,0.72)', padding: '26px 26px 24px' }}>
                <div
                  className="font-sans-body"
                  style={{
                    fontSize: 10,
                    letterSpacing: '0.25em',
                    color: 'rgba(255,255,255,0.4)',
                    marginBottom: 12,
                    textShadow,
                  }}
                >
                  {String(i + 1).padStart(2, '0')}
                </div>
                <div
                  className="font-serif-display"
                  style={{
                    fontSize: 19,
                    fontWeight: 300,
                    letterSpacing: '0.04em',
                    color: '#ffffff',
                    marginBottom: 10,
                    textShadow,
                  }}
                >
                  {d.title}
                </div>
                <p
                  className="font-sans-body"
                  style={{
                    fontSize: 13,
                    lineHeight: 1.9,
                    fontWeight: 300,
                    color: 'rgba(255,255,255,0.72)',
                    margin: 0,
                    textShadow,
                  }}
                >
                  {d.rationale}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
