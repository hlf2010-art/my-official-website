import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type LazyExoticComponent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useConfigs } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import FloatingPreview from '../components/FloatingPreview';
import AgentExhibits from './AgentExhibits';

interface Props {
  onSelect: (id: string) => void;
}

/* The live demo carries a dense application surface. Keep it out of the
   entry chunk and only ask for the module shortly before its stage enters
   the viewport. One live demo on the home page; the other AI products are
   editorial exhibits that open their demo on the case page. */
const CopilotShowcase = lazy(() => import('./CopilotShowcase'));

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

/* The live demo and the exhibits already present these — the archive list
 * below carries everything else. */
const FEATURED_IDS = ['sympo', 'manufacturing-copilot'];

export default function ImmersiveGallery({ onSelect }: Props) {
  const { galleryConfig } = useConfigs();
  const textShadow = '0 2px 24px rgba(14,11,8,0.5)';
  const PROJECTS = galleryConfig.projects;
  const archiveProjects = PROJECTS.filter((p) => !FEATURED_IDS.includes(p.id) && !galleryConfig.exhibitIds.includes(p.id));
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
      <header style={{ padding: '0 6vw', marginBottom: isMobile ? '6vh' : '9vh', maxWidth: 1100 }}>
        <p className="font-mono-label section-eyebrow" style={{ textShadow }}>{galleryConfig.sectionLabel}</p>
        <h2 className="font-serif-display section-title" style={{ textShadow }}>{galleryConfig.title}</h2>
        {galleryConfig.lede && <p className="font-sans-body section-lede" style={{ textShadow }}>{galleryConfig.lede}</p>}
      </header>

      {/* Lead exhibit — the one scroll-driven live demo */}
      <div id="live-demos" data-chat-hide>
        <DeferredLiveDemo component={CopilotShowcase} onSelect={onSelect} />
      </div>

      {/* The other AI products — editorial spreads */}
      <AgentExhibits />

      {/* Archive projects — the ones without live demos get the classic cards */}
      <div
        id="archive"
        style={{
          position: 'relative',
          padding: '0 6vw',
          marginTop: isMobile ? '12vh' : '18vh',
        }}
      >
        {/* Archive sub-header */}
        <div style={{ marginBottom: isMobile ? '5vh' : '8vh' }}>
          <div
            className="font-sans-body"
            style={{
              fontSize: 'var(--fs-eyebrow)',
              letterSpacing: '0.25em',
              color: 'rgba(237, 234, 227,0.6)',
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
              fontWeight: 520,
              color: '#EDEAE3',
              letterSpacing: '-0.02em',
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
                role="link"
                tabIndex={0}
                onClick={() => onSelect(project.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(project.id);
                  }
                }}
                onFocus={() => setHoveredId(project.id)}
                onBlur={() => setHoveredId(null)}
                onMouseEnter={() => setHoveredId(project.id)}
                onMouseLeave={() => setHoveredId(null)}
                style={{
                  /* desktop: a fixed meta column so years and outcomes line up row to row */
                  display: isMobile ? 'flex' : 'grid',
                  flexDirection: 'column',
                  gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 22rem)',
                  alignItems: isMobile ? 'flex-start' : 'baseline',
                  gap: isMobile ? 6 : 24,
                  padding: isMobile ? '18px 0' : '26px 0',
                  borderTop: i === 0 ? '1px solid rgba(237, 234, 227,0.14)' : 'none',
                  borderBottom: '1px solid rgba(237, 234, 227,0.14)',
                  cursor: 'pointer',
                  background: hovered ? 'rgba(237, 234, 227,0.05)' : 'transparent',
                  transition: 'background 0.4s var(--ease-expo)',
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
                      fontWeight: 520,
                      color: '#EDEAE3',
                      letterSpacing: '-0.02em',
                      margin: 0,
                      textShadow,
                      transform: hovered ? 'translateX(6px)' : 'translateX(0)',
                      transition: 'transform 0.45s var(--ease-expo)',
                    }}
                  >
                    {project.title}
                  </h3>
                  <span
                    className="font-sans-body"
                    style={{
                      fontSize: 12,
                      fontWeight: 300,
                      color: 'rgba(237, 234, 227,0.8)',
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
                      flex: isMobile ? undefined : 1,
                      fontSize: 11,
                      fontWeight: 300,
                      color: 'rgba(237, 234, 227,0.6)',
                      letterSpacing: '0.08em',
                      textShadow,
                    }}
                  >
                    <span style={{ display: 'inline-block', minWidth: isMobile ? undefined : '3.6em', marginRight: isMobile ? 10 : 0 }}>{project.year}</span>
                    <span>{outcome}</span>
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
                        'opacity 0.4s var(--ease-expo), transform 0.4s var(--ease-expo)',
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
