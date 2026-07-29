import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type LazyExoticComponent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useConfigs } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import FloatingPreview from '../components/FloatingPreview';
import ShowcaseInterlude from './ShowcaseInterlude';

interface Props {
  onSelect: (id: string) => void;
}

/* Each interactive demo carries a dense application surface. Keep all three
   out of the entry chunk and only ask for a module shortly before its stage
   enters the viewport. */
const CopilotShowcase = lazy(() => import('./CopilotShowcase'));
const BriefingShowcase = lazy(() => import('./BriefingShowcase'));
const KoraShowcase = lazy(() => import('./KoraShowcase'));

function DeferredLiveDemo({
  component: Component,
  onSelect,
}: {
  component: LazyExoticComponent<ComponentType<Props>>;
  onSelect: Props['onSelect'];
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShouldLoad(true);
        observer.disconnect();
      },
      { rootMargin: '900px 0px' },
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={hostRef} aria-busy={!shouldLoad} style={{ minHeight: shouldLoad ? undefined : '105svh' }}>
      {shouldLoad && (
        <Suspense fallback={null}>
          <Component onSelect={onSelect} />
        </Suspense>
      )}
    </div>
  );
}

/* These three already have scroll-driven live demos with their own CTAs —
 * showing rectangular cards for them again would be redundant. */
const LIVE_DEMO_IDS = ['manufacturing-copilot', 'briefing-agent', 'nora-hiring'];

export default function ImmersiveGallery({ onSelect }: Props) {
  const { galleryConfig } = useConfigs();
  const textShadow = '0 2px 24px rgba(14,11,8,0.5)';
  const PROJECTS = galleryConfig.projects;
  const archiveProjects = PROJECTS.filter((p) => !LIVE_DEMO_IDS.includes(p.id));
  /* CASE.NN numbering runs across the whole catalog: the three live demos
     hold 01–03, the archive rows carry 04+. Same numbers as the works index. */
  const caseNos = new Map(PROJECTS.map((p, idx) => [p.id, String(idx + 1).padStart(2, '0')]));
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const isMobile = useIsMobile();
  const hoveredProject = archiveProjects.find((p) => p.id === hoveredId) ?? null;

  /* Preload the archive covers so the first hover never flashes empty. */
  useEffect(() => {
    if (isMobile || typeof window.matchMedia !== 'function') return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    archiveProjects.forEach((p) => {
      const img = new Image();
      img.src = p.image;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile]);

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
            fontSize: 'var(--fs-eyebrow)',
            letterSpacing: '0.25em',
            color: 'rgba(242,237,228,0.6)',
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
            fontWeight: 300,
            color: '#F2EDE4',
            letterSpacing: '0.015em',
            lineHeight: 1.2,
            margin: 0,
            textShadow,
          }}
        >
          {galleryConfig.title}
        </h2>
      </div>

      {/* Lead exhibits — scroll-driven live demos, closing on a shared-principle coda */}
      <div id="live-demos">
        <DeferredLiveDemo component={CopilotShowcase} onSelect={onSelect} />
        <DeferredLiveDemo component={BriefingShowcase} onSelect={onSelect} />
        <DeferredLiveDemo component={KoraShowcase} onSelect={onSelect} />
        <ShowcaseInterlude />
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
              fontSize: 'var(--fs-eyebrow)',
              letterSpacing: '0.25em',
              color: 'rgba(242,237,228,0.6)',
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
              fontWeight: 300,
              color: '#F2EDE4',
              letterSpacing: '0.015em',
              lineHeight: 1.2,
              margin: 0,
              textShadow,
            }}
          >
            {galleryConfig.archiveTitle}
          </h3>
        </div>

        {/* Index list — one line per project, catalog-style */}
        <div>
          {archiveProjects.map((project, i) => {
            const client = project.meta.find((m) => m.label === '客户' || m.label === 'Client')?.value ?? '';
            const outcome = project.meta.find((m) => m.label === '成果' || m.label === 'Outcome')?.value ?? '';
            const hovered = hoveredId === project.id;
            return (
              <div
                key={project.id}
                data-cursor="view"
                onClick={() => onSelect(project.id)}
                onMouseEnter={() => setHoveredId(project.id)}
                onMouseLeave={() => setHoveredId(null)}
                style={{
                  display: 'flex',
                  flexDirection: isMobile ? 'column' : 'row',
                  alignItems: isMobile ? 'flex-start' : 'baseline',
                  justifyContent: 'space-between',
                  gap: isMobile ? 6 : 24,
                  padding: isMobile ? '18px 0' : '26px 0',
                  borderTop: i === 0 ? '1px solid rgba(242,237,228,0.14)' : 'none',
                  borderBottom: '1px solid rgba(242,237,228,0.14)',
                  cursor: 'pointer',
                  background: hovered ? 'rgba(242,237,228,0.05)' : 'transparent',
                  transition: 'background 0.4s cubic-bezier(0.22,1,0.36,1)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'baseline', gap: isMobile ? 10 : 16, flexWrap: 'wrap' }}>
                  <span className="fig-no" aria-hidden="true" style={{ flexShrink: 0 }}>
                    <span className="fig-no-prefix">CASE.</span>
                    {caseNos.get(project.id)}
                  </span>
                  <h3
                    className="font-serif-display"
                    style={{
                      fontSize: isMobile ? 18 : 22,
                      fontWeight: 300,
                      color: '#F2EDE4',
                      letterSpacing: '0.015em',
                      margin: 0,
                      textShadow,
                      transform: hovered ? 'translateX(6px)' : 'translateX(0)',
                      transition: 'transform 0.45s cubic-bezier(0.22,1,0.36,1)',
                    }}
                  >
                    {project.title}
                  </h3>
                  <span
                    className="font-sans-body"
                    style={{
                      fontSize: 12,
                      fontWeight: 300,
                      color: 'rgba(242,237,228,0.8)',
                      letterSpacing: '0.04em',
                      textShadow,
                    }}
                  >
                    {client}
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: isMobile ? 10 : 18,
                    flexShrink: 0,
                  }}
                >
                  <span
                    className="font-sans-body"
                    style={{
                      fontSize: 11,
                      fontWeight: 300,
                      color: 'rgba(242,237,228,0.52)',
                      letterSpacing: '0.08em',
                      textShadow,
                    }}
                  >
                    {project.year} · {outcome}
                  </span>
                  <ArrowUpRight
                    size={15}
                    strokeWidth={1.5}
                    color="#C8C7BB"
                    style={{
                      alignSelf: 'center',
                      opacity: hovered || isMobile ? 1 : 0,
                      transform: hovered || isMobile ? 'translate(0, 0)' : 'translate(-4px, 4px)',
                      transition:
                        'opacity 0.4s cubic-bezier(0.22,1,0.36,1), transform 0.4s cubic-bezier(0.22,1,0.36,1)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating cover preview — trails the cursor over archive rows */}
      <FloatingPreview
        project={
          hoveredProject
            ? { id: hoveredProject.id, title: hoveredProject.title, image: hoveredProject.image }
            : null
        }
      />
    </section>
  );
}
