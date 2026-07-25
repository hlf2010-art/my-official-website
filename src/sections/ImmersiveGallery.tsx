import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useConfigs } from '../i18n';
import { useIsMobile } from '../hooks/useIsMobile';
import CopilotShowcase from './CopilotShowcase';
import ShowcaseInterlude from './ShowcaseInterlude';
import BriefingShowcase from './BriefingShowcase';
import KoraShowcase from './KoraShowcase';

interface Props {
  onSelect: (id: string) => void;
}

/* These three already have scroll-driven live demos with their own CTAs —
 * showing rectangular cards for them again would be redundant. */
const LIVE_DEMO_IDS = ['manufacturing-copilot', 'briefing-agent', 'nora-hiring'];

export default function ImmersiveGallery({ onSelect }: Props) {
  const { galleryConfig } = useConfigs();
  const textShadow = '0 2px 24px rgba(0,0,0,0.45)';
  const PROJECTS = galleryConfig.projects;
  const archiveProjects = PROJECTS.filter((p) => !LIVE_DEMO_IDS.includes(p.id));
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const isMobile = useIsMobile();

  if (PROJECTS.length === 0 && !galleryConfig.title) {
    return null;
  }

  return (
    <section
      style={{
        position: 'relative',
        zIndex: 2,
        background: 'transparent',
        paddingTop: '15vh',
        paddingBottom: '15vh',
      }}
    >
      {/* Section header */}
      <div
        style={{
          padding: '0 2rem',
          marginBottom: isMobile ? '6vh' : '10vh',
        }}
      >
        <div
          className="font-sans-body"
          style={{
            fontSize: 10,
            letterSpacing: '0.25em',
            color: 'rgba(255,255,255,0.55)',
            textTransform: 'uppercase',
            marginBottom: 16,
            textShadow,
          }}
        >
          {galleryConfig.sectionLabel}
        </div>
        <h2
          className="font-serif-display"
          style={{
            fontSize: 'clamp(28px, 4vw, 48px)',
            fontWeight: 200,
            color: '#ffffff',
            letterSpacing: '0.05em',
            lineHeight: 1.2,
            margin: 0,
            textShadow,
          }}
        >
          {galleryConfig.title}
        </h2>
      </div>

      {/* Lead exhibits — scroll-driven live demos with a breathing interlude */}
      <div id="live-demos">
        <CopilotShowcase onSelect={onSelect} />
        <ShowcaseInterlude />
        <BriefingShowcase onSelect={onSelect} />
        <KoraShowcase onSelect={onSelect} />
      </div>

      {/* Archive projects — the ones without live demos get the classic cards */}
      <div
        style={{
          position: 'relative',
          padding: '0 2rem',
          marginTop: isMobile ? '8vh' : '14vh',
        }}
      >
        {/* Archive sub-header */}
        <div style={{ marginBottom: isMobile ? '5vh' : '8vh' }}>
          <div
            className="font-sans-body"
            style={{
              fontSize: 10,
              letterSpacing: '0.25em',
              color: 'rgba(255,255,255,0.55)',
              textTransform: 'uppercase',
              marginBottom: 14,
              textShadow,
            }}
          >
            {galleryConfig.archiveLabel}
          </div>
          <h3
            className="font-serif-display"
            style={{
              fontSize: 'clamp(22px, 3vw, 36px)',
              fontWeight: 200,
              color: '#ffffff',
              letterSpacing: '0.05em',
              lineHeight: 1.2,
              margin: 0,
              textShadow,
            }}
          >
            {galleryConfig.archiveTitle}
          </h3>
        </div>

        {archiveProjects.map((project, i) => {
          const isLeft = i % 2 === 0;
          return (
            <div
              key={project.id}
              style={{
                display: 'flex',
                justifyContent: isMobile ? 'flex-start' : isLeft ? 'flex-start' : 'flex-end',
                marginTop: isMobile
                  ? 0
                  : i === 0
                    ? 0
                    : i === 1
                      ? '-32vh'
                      : '-14vh',
                marginBottom: isMobile ? '12vh' : 0,
                paddingLeft: isMobile ? 0 : isLeft ? '5vw' : '40vw',
                paddingRight: isMobile ? 0 : isLeft ? '40vw' : '5vw',
              }}
            >
              <div
                style={{
                  width: isMobile ? '100%' : '45vw',
                  maxWidth: 600,
                }}
                onMouseEnter={() => setHoveredId(project.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                <div
                  onClick={() => onSelect(project.id)}
                  style={{
                    width: '100%',
                    aspectRatio: '1024 / 1536',
                    position: 'relative',
                    overflow: 'hidden',
                    cursor: 'pointer',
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
                      transition: 'transform 0.6s ease',
                    }}
                    loading="lazy"
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'scale(1.03)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  />
                </div>

                {/* Meta */}
                <div
                  style={{
                    marginTop: 24,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                  }}
                >
                  <div>
                    <div
                      className="font-sans-body"
                      style={{
                        fontSize: 10,
                        letterSpacing: '0.2em',
                        color: 'rgba(255,255,255,0.6)',
                        textTransform: 'uppercase',
                        marginBottom: 8,
                        textShadow,
                      }}
                    >
                      {project.id}
                    </div>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                      <h3
                        className="font-serif-display"
                        onClick={() => onSelect(project.id)}
                        style={{
                          fontSize: 20,
                          fontWeight: 300,
                          color: '#ffffff',
                          letterSpacing: '0.08em',
                          margin: 0,
                          textShadow,
                          cursor: 'pointer',
                          display: 'inline-block',
                          borderBottom: '1px solid transparent',
                          transition: 'border-color 0.3s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderBottomColor = 'rgba(255,255,255,0.55)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderBottomColor = 'transparent';
                        }}
                      >
                        {project.title}
                      </h3>
                      <ArrowUpRight
                        size={16}
                        strokeWidth={1.5}
                        color="#30B0D0"
                        style={{
                          opacity: hoveredId === project.id || isMobile ? 1 : 0,
                          transform:
                            hoveredId === project.id || isMobile
                              ? 'translate(0, 0)'
                              : 'translate(-5px, 5px)',
                          transition:
                            'opacity 0.4s cubic-bezier(0.22,1,0.36,1), transform 0.4s cubic-bezier(0.22,1,0.36,1)',
                        }}
                      />
                    </span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div
                      className="font-sans-body"
                      style={{
                        fontSize: 10,
                        letterSpacing: '0.15em',
                        color: 'rgba(255,255,255,0.6)',
                        textShadow,
                      }}
                    >
                      {project.location}
                    </div>
                    <div
                      className="font-sans-body"
                      style={{
                        fontSize: 10,
                        letterSpacing: '0.15em',
                        color: 'rgba(255,255,255,0.6)',
                        marginTop: 4,
                        textShadow,
                      }}
                    >
                      {project.year}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
