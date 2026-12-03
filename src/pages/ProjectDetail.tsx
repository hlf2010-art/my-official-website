import { MousePointerClick, Play } from 'lucide-react';
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { ProjectData } from '../config';
import { useConfigs } from '../i18n-hooks';
import { useLang } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import caseAtAGlance from '../content/case-at-a-glance.json';
import CaseFigure from '../components/figures/CaseFigures';
import FigPlate from '../components/figures/FigPlate';
import PageLinks from '../components/PageLinks';
import ChapterNav from '../components/ChapterNav';
import type { Chapter } from '../components/ChapterNav';
import { LabelGlyph } from '../lib/labelIcons';
import { publicAsset } from '../lib/publicAsset';
import { lenisStore } from '../lib/lenis';

interface Props {
  project: ProjectData;
  onBack: () => void;
}

type CaseSummary = { problem: string; action: string; evidence: string; result: string };
const caseSummaries = caseAtAGlance as Record<string, { works: Record<string, CaseSummary> }>;
const CopilotDashboard = lazy(() => import('../components/copilot/CopilotDashboard'));
const RecruitingInteractive = lazy(() => import('../components/recruiting/RecruitingInteractive'));
const RecruitingBoard = lazy(() => import('../components/recruiting/RecruitingBoard'));
const BriefingInteractive = lazy(() => import('../components/briefing/BriefingInteractive'));
const BriefingBoard = lazy(() => import('../components/briefing/BriefingBoard'));
const DramaInteractive = lazy(() => import('../components/drama/DramaInteractive'));
const DramaBoard = lazy(() => import('../components/drama/DramaBoard'));
const IcustomerInteractive = lazy(() => import('../components/icustomer/IcustomerInteractive'));
/* Moved here from the home page (2026-12-02): the Copilot scroll walkthrough
   and the Sympo detail (spec, progress, origin, orchestration). */
const CopilotShowcase = lazy(() => import('../sections/CopilotShowcase'));
const SympoFlagship = lazy(() => import('../sections/SympoFlagship'));

/* Staggered entrance helper — inline custom property consumed by .pd-rise */
const rise = (d: number) => ({ '--d': `${d}s` }) as CSSProperties;

export default function ProjectDetail({ project, onBack }: Props) {
  const { projectDetailConfig, galleryConfig, worksIndexConfig } = useConfigs();
  const { lang } = useLang();
  const caseSummary = caseSummaries[lang].works[project.id];
  const textShadow = '0 2px 24px rgba(0,0,0,0.45)';
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const heroImgRef = useRef<HTMLDivElement>(null);
  const facadeRef = useRef<HTMLDivElement>(null);
  /* Facade state: poster first, live demo on user intent. Once activated the
     demo stays mounted (hidden) so any progress survives a collapse. */
  const [demoActive, setDemoActive] = useState(false);
  const [everActivated, setEverActivated] = useState(false);
  /* Frame height is only locked during the swap, so the page below never
     jumps; cleared afterwards to let the demo breathe at its natural height. */
  const [frameHeight, setFrameHeight] = useState<number | undefined>(undefined);

  /* Bookend coda: the next case in gallery order, wrapping around */
  const projects = galleryConfig.projects;
  const currentIdx = projects.findIndex((p) => p.id === project.id);
  const nextProject = projects[(currentIdx + 1) % projects.length];
  /* This case's catalog number — the same CASE.NN carried by the works
     index and the gallery archive, closing the cross-reference loop */
  const caseNo = String(currentIdx + 1).padStart(2, '0');
  /* The drama workbench is intentionally inset within its wide case frame.
     Keep the invitation facade on that exact stage width so activating the
     demo never makes the product surface appear to narrow. */
  const dramaDemoInset = project.id === 'ai-short-drama' && !isMobile;
  const iCustomerDemo = project.id === 'icustomer';

  /* ProjectDetail is lazy-loaded, so App's route-level scroll reset can run
     before this content exists. Confirm the landing position when the real
     detail view mounts (and when switching directly between cases). Explicit
     chapter deep links keep control of their own hash-based landing effect. */
  useLayoutEffect(() => {
    if (window.location.hash) return;
    const landAtTop = () => {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      lenisStore.current?.scrollTo(0, { immediate: true, force: true });
    };
    landAtTop();
    const frame = requestAnimationFrame(landAtTop);
    return () => cancelAnimationFrame(frame);
  }, [project.id]);

  /* The live demo a case can stage — at most one per project. The poster is
     the demo's own presentational board (its real UI as a still frame), so
     the facade and the live stage are pixel-identical in style. */
  const demo =
    project.id === 'manufacturing-copilot'
      ? { label: projectDetailConfig.demoLabel, node: <Suspense fallback={null}><CopilotDashboard mode="interactive" /></Suspense>, poster: <Suspense fallback={null}><CopilotDashboard mode="showcase" progress={1} /></Suspense> }
      : project.id === 'recruiting-platform'
        ? { label: projectDetailConfig.recruitingDemoLabel, node: <Suspense fallback={null}><RecruitingInteractive /></Suspense>, poster: <Suspense fallback={null}><RecruitingBoard progress={1} /></Suspense> }
        : project.id === 'briefing-agent'
          ? { label: projectDetailConfig.briefingDemoLabel, node: <Suspense fallback={null}><BriefingInteractive /></Suspense>, poster: <Suspense fallback={null}><BriefingBoard progress={1} /></Suspense> }
          : project.id === 'ai-short-drama'
            ? { label: projectDetailConfig.dramaDemoLabel, node: <Suspense fallback={null}><DramaInteractive /></Suspense>, poster: <Suspense fallback={null}><DramaBoard progress={1} fullWidth={dramaDemoInset} /></Suspense> }
            : project.id === 'icustomer'
              ? { label: projectDetailConfig.icustomerDemoLabel, node: <Suspense fallback={null}><IcustomerInteractive /></Suspense>, poster: <Suspense fallback={null}><IcustomerInteractive mode="showcase" /></Suspense> }
            : null;
  const hasDemo = demo !== null;

  /* Chapter anchors for the quick nav: hero → live demo (when staged) →
   * each section → design decisions → the next-case coda. */
  const chapters: Chapter[] = [
    { id: 'pd-top', label: worksIndexConfig.overviewLabel },
    ...(demo ? [{ id: 'project-demo', label: worksIndexConfig.demoEntryLabel }] : []),
    ...project.sections.map((s, i) => ({ id: `pd-sec-${i}`, label: s.label })),
    ...(project.decisions && project.decisions.length > 0
      ? [{ id: 'pd-decisions', label: worksIndexConfig.decisionsEntryLabel }]
      : []),
    { id: 'pd-next', label: worksIndexConfig.nextEntryLabel },
  ];

  const openIndex = () => {
    window.dispatchEvent(new CustomEvent('linfeng-open-works-index'));
  };

  const swapFrame = (activate: boolean) => {
    const el = facadeRef.current;
    if (el) setFrameHeight(el.offsetHeight);
    if (activate) setEverActivated(true);
    /* drop any frozen parallax offset so the poster never re-enters
       mid-drift when the demo collapses back to the still frame */
    if (heroImgRef.current) heroImgRef.current.style.transform = '';
    setDemoActive(activate);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (facadeRef.current) setFrameHeight(facadeRef.current.scrollHeight);
      }),
    );
    window.setTimeout(() => setFrameHeight(undefined), 700);
  };
  const activateDemo = () => swapFrame(true);
  const collapseDemo = () => swapFrame(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 80);
      /* Only ordinary case covers use parallax. Demo facades are product UI,
         so they remain spatially fixed and readable while the page scrolls. */
      if (hasDemo || reducedMotion || demoActive) {
        if (heroImgRef.current) heroImgRef.current.style.transform = '';
        return;
      }
      if (heroImgRef.current) {
        const y = Math.min(window.scrollY * 0.1, 140);
        heroImgRef.current.style.transform = `translate3d(0, ${y}px, 0)`;
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [hasDemo, reducedMotion, demoActive]);

  const openNext = () => {
    window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: nextProject.id }));
  };

  const grid12: CSSProperties = {
    display: 'grid',
    gridTemplateColumns: isMobile ? '1fr' : 'repeat(12, 1fr)',
    columnGap: 20,
  };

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
        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 14 : 22 }}>
          <button
            onClick={onBack}
            className="font-sans-body back-pill"
            style={{
              color: '#ffffff',
              fontSize: isMobile ? 12 : 11,
              letterSpacing: isMobile ? '0.22em' : '0.25em',
              textTransform: 'uppercase',
              padding: isMobile ? '0 20px' : '10px 22px',
              textShadow,
            }}
          >
            {projectDetailConfig.backLabel || '←'}
          </button>
          {/* Works index — the quick jump to any other case, reachable
              without going back home first */}
          <button
            onClick={openIndex}
            className="font-sans-body"
            style={{
              background: 'none',
              border: 'none',
              padding: '6px 0',
              display: 'inline-flex',
              alignItems: 'center',
              minHeight: isMobile ? 44 : undefined,
              color: '#ffffff',
              opacity: 0.65,
              fontSize: 11,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              cursor: 'pointer',
              textShadow,
              transition: 'opacity 0.35s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.65')}
          >
            {worksIndexConfig.indexLabel}
          </button>
        </div>
        {/* Site destinations + language — the case number and year already
            lead the hero below, so the bar carries navigation instead. */}
        <PageLinks />
      </div>

      {/* Chapter quick nav — tick rail on desktop, floating pill on mobile */}
      <ChapterNav chapters={chapters} />

      {/* ——— Hero: an exhibition poster, not a document header ——— */}
      <section
        id="pd-top"
        style={{
          minHeight: '100svh',
          display: 'flex',
          flexDirection: 'column',
          padding: isMobile ? '0 6vw' : '0 5vw',
        }}
      >
        <div
          style={{
            ...grid12,
            flex: 1,
            alignItems: 'start',
            paddingTop: isMobile ? '9vh' : '12vh',
            paddingBottom: isMobile ? '5vh' : '6vh',
          }}
        >
          {/* Title block — full width, stacked above the cover */}
          <div style={{ gridColumn: isMobile ? 'auto' : '1 / 13' }}>
            <div
              className="font-sans-body pd-rise"
              style={{
                ...rise(0.05),
                fontSize: 11,
                letterSpacing: '0.3em',
                textTransform: 'uppercase',
                color: 'rgba(255,255,255,0.6)',
                textShadow,
                marginBottom: '3.2vh',
              }}
            >
              <span className="fig-no" style={{ marginRight: 16 }}>
                <span className="fig-no-prefix">CASE.</span>
                {caseNo}
              </span>
              <span className="meta-pair"><span>{project.title}</span><span>{project.location}</span><span>{project.year}</span></span>
            </div>
            <h1
              className="font-serif-display pd-rise"
              style={{
                ...rise(0.16),
                fontSize: 'clamp(46px, 7.2vw, 104px)',
                fontWeight: 520,
                letterSpacing: '-0.02em',
                lineHeight: 1.06,
                margin: 0,
                color: '#ffffff',
                textShadow,
              }}
            >
              {project.title}
            </h1>
            <p
              className="font-serif-display pd-rise"
              style={{
                ...rise(0.3),
                fontSize: 'clamp(17px, 1.5vw, 23px)',
                fontWeight: 520,
                lineHeight: 1.7,
                color: 'rgba(255,255,255,0.78)',
                margin: '3.4vh 0 0',
                maxWidth: '36ch',
                textShadow,
              }}
            >
              {project.subtitle}
            </p>
            {/* outbound link — only the open-source personal project carries one */}
            {project.link && (
              <a
                href={project.link.href}
                target="_blank"
                rel="noreferrer"
                className="font-sans-body pd-rise"
                style={{
                  ...rise(0.38),
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  marginTop: '2.6vh',
                  fontSize: 11,
                  letterSpacing: '0.24em',
                  textTransform: 'uppercase',
                  color: 'rgba(255,255,255,0.6)',
                  textDecoration: 'none',
                  borderBottom: '1px solid rgba(200,199,187,0.4)',
                  paddingBottom: 5,
                  textShadow,
                  transition: 'color 0.35s ease, border-color 0.35s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#C8C7BB';
                  e.currentTarget.style.borderColor = 'rgba(200,199,187,0.9)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'rgba(255,255,255,0.6)';
                  e.currentTarget.style.borderColor = 'rgba(200,199,187,0.4)';
                }}
              >
                {project.link.label} <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>

          {/* Cover — static poster that flips into the live demo on demand.
              Facade pattern: fast first paint, interaction on user intent. */}
          <div
            className="pd-rise"
            style={{
              ...rise(0.42),
              gridColumn: isMobile ? 'auto' : '1 / 13',
              marginTop: isMobile ? '5vh' : '6vh',
              width: '100%',
              /* let the grid track clamp the demo — nowrap rows inside the
                 alert list must not blow the track out past the viewport */
              minWidth: 0,
            }}
          >
            <div
              id="project-demo"
              ref={facadeRef}
              data-chat-hide={hasDemo ? '' : undefined}
              style={{
                position: 'relative',
                /* Demo UI is deliberately narrower than the reading column on
                   desktop; ordinary case covers keep their full-width frame. */
                maxWidth: hasDemo && !isMobile ? iCustomerDemo ? 430 : 1040 : undefined,
                marginInline: hasDemo && !isMobile ? 'auto' : undefined,
                /* The invitation overlay belongs to the same 18px stage as
                   the mounted demo, so the facade cannot square off its UI. */
                borderRadius: hasDemo ? 18 : undefined,
                /* Clip normal-cover parallax so it cannot spill onto the
                   placard meta below; demo facades stay transform-free. */
                overflow: 'hidden',
                height: frameHeight,
                transition: reducedMotion ? 'none' : 'height 0.55s var(--ease-expo)',
                boxShadow: 'var(--shd-3)',
                background: 'rgba(255,255,255,0.02)',
              }}
            >
              {/* static poster — the demo's own board as a still frame when one
                  exists, else the case's cover image; stays mounted for the fade */}
              <div
                ref={heroImgRef}
                style={
                  demoActive
                    ? { position: 'absolute', inset: 0, opacity: 0, pointerEvents: 'none', transition: 'opacity 0.4s ease', willChange: 'transform' }
                    : {
                        position: 'relative',
                        ...(demo ? {} : { aspectRatio: '16 / 10' }),
                        ...(dramaDemoInset ? { width: '80%', marginInline: 'auto' } : {}),
                        ...(iCustomerDemo ? { display: 'flex', justifyContent: 'center', padding: 18, background: '#632244' } : {}),
                        opacity: 1,
                        transition: 'opacity 0.4s ease',
                        willChange: 'transform',
                      }
                }
              >
                {demo ? (
                  <div aria-hidden="true" inert style={{ pointerEvents: 'none', userSelect: 'none' }}>
                    {demo.poster}
                  </div>
                ) : (
                  <img
                    src={publicAsset(project.image)}
                    alt={project.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                )}
              </div>

              {/* play invitation — only when the case actually has a demo */}
              {demo && !demoActive && (
                <div
                  style={{
                    position: 'absolute',
                    ...(dramaDemoInset ? { inset: '0 auto 0 10%', width: '80%' } : { inset: 0 }),
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14,
                    /* Preserve the dashboard read at the top while placing a
                       dark legibility field beneath the CTA and its guidance. */
                    background:
                      'linear-gradient(180deg, rgba(4,7,12,0.04) 12%, rgba(4,7,12,0.60) 48%, rgba(4,7,12,0.78) 70%, rgba(4,7,12,0.94) 100%)',
                  }}
                >
                  <button
                    data-demo-play
                    onClick={activateDemo}
                    aria-label={projectDetailConfig.playLabel}
                    className="font-sans-body"
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 9,
                      minHeight: 44,
                      padding: '13px 30px', borderRadius: 999,
                      border: '1px solid rgba(255,255,255,0.2)',
                      background: 'rgba(20,20,19,0.72)',
                      backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
                      color: '#ffffff', fontSize: 13, letterSpacing: '0.14em',
                      cursor: 'pointer',
                      boxShadow: '0 4px 24px rgba(0,0,0,0.35)',
                      transition: 'transform 0.3s var(--ease-expo), background-color 0.3s ease',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.05)'; e.currentTarget.style.background = 'rgba(200,199,187,0.85)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.background = 'rgba(20,20,19,0.72)'; }}
                  >
                    <Play size={13} strokeWidth={1.8} fill="currentColor" aria-hidden="true" /> {projectDetailConfig.playLabel}
                  </button>
                  <div
                    className="font-sans-body"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11.5, color: 'rgba(255,255,255,0.8)', letterSpacing: '0.05em', textShadow, padding: '0 8%', textAlign: 'center' }}
                  >
                    <MousePointerClick size={14} strokeWidth={1.5} aria-hidden="true" />
                    {demo.label}
                  </div>
                </div>
              )}

              {/* live demo — stays mounted once activated, so progress survives a collapse */}
              {demo && everActivated && (
                <div
                  style={
                    demoActive
                      ? { position: 'relative', opacity: 1, transition: 'opacity 0.4s ease 0.12s' }
                      : { position: 'absolute', inset: 0, opacity: 0, pointerEvents: 'none', transition: 'opacity 0.3s ease' }
                  }
                >
                  {demo.node}
                </div>
              )}

              {/* collapse affordance — a way back, always visible while live */}
              {demo && demoActive && (
                <button
                  onClick={collapseDemo}
                  className="font-sans-body project-demo-close"
                  style={{
                    position: 'absolute', top: 10, right: 10, zIndex: 5,
                    padding: isMobile ? '10px 16px' : '7px 14px', borderRadius: 999,
                    backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
                    fontSize: 10.5, letterSpacing: '0.12em',
                    cursor: 'pointer',
                  }}
                >
                  ✕ {projectDetailConfig.collapseLabel}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Placard — meta facts as a full-width exhibition label */}
        <div
          className="pd-rise"
          style={{
            ...rise(0.56),
            borderTop: '1px solid rgba(255,255,255,0.16)',
            display: 'grid',
            gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : `repeat(${project.meta.length}, 1fr)`,
            gap: isMobile ? '24px 20px' : 20,
            padding: isMobile ? '22px 0 5vh' : '24px 0 4.5vh',
          }}
        >
          {project.meta.map((m, i) => (
            <div
              key={m.label}
              style={
                // Vertical divider between facts: desktop separates every column,
                // mobile (2-col grid) only separates the right-hand column.
                isMobile
                  ? i % 2 === 1
                    ? { borderLeft: '1px solid rgba(255,255,255,0.14)', paddingLeft: 20 }
                    : undefined
                  : i > 0
                    ? { borderLeft: '1px solid rgba(255,255,255,0.14)', paddingLeft: 20 }
                    : undefined
              }
            >
              <div
                className="font-sans-body"
                style={{
                  color: 'rgba(255,255,255,0.6)',
                  lineHeight: 1,
                }}
              >
                <LabelGlyph label={m.label} size={16} />
              </div>
              <div
                className="font-sans-body"
                style={{
                  fontSize: 13.5,
                  letterSpacing: '0.04em',
                  color: 'rgba(255,255,255,0.92)',
                  marginTop: 9,
                  lineHeight: 1.6,
                }}
              >
                {m.value}
              </div>
            </div>
          ))}
        </div>
        {caseSummary && (
          <section aria-label={lang === 'zh' ? '案例速览' : 'Case at a glance'} style={{ borderTop: '1px solid rgba(255,255,255,0.16)', paddingTop: isMobile ? 24 : 30 }}>
            <div className="font-sans-body" style={{ fontSize: 10, letterSpacing: '0.28em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.6)', marginBottom: 18 }}>
              {lang === 'zh' ? '90 秒案例速览' : '90-second case read'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(4, 1fr)', gap: isMobile ? 18 : 22 }}>
              {([
                [lang === 'zh' ? '问题' : 'Problem', caseSummary.problem],
                [lang === 'zh' ? '行动' : 'Action', caseSummary.action],
                [lang === 'zh' ? '证据' : 'Evidence', caseSummary.evidence],
                [lang === 'zh' ? '结果' : 'Result', caseSummary.result],
              ] as const).map(([label, value], index) => (
                <div key={label} style={index > 0 && !isMobile ? { borderLeft: '1px solid rgba(255,255,255,0.14)', paddingLeft: 22 } : undefined}>
                  <div className="font-sans-body" style={{ color: 'rgba(200,199,187,0.75)', marginBottom: 10, lineHeight: 1 }}><LabelGlyph label={label} size={16} /></div>
                  <p className="font-sans-body" style={{ fontSize: 13, lineHeight: 1.7, color: 'rgba(255,255,255,0.86)', margin: 0 }}>{value}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </section>

      {project.id === 'sympo' && (
        <div id="pd-detail" style={{ padding: isMobile ? '0 6vw' : '0 5vw' }}>
          <Suspense fallback={null}>
            <SympoFlagship variant="case" />
          </Suspense>
        </div>
      )}
      {project.id === 'manufacturing-copilot' && (
        <div id="pd-walkthrough" data-chat-hide style={{ marginTop: isMobile ? '8vh' : '10vh' }}>
          <Suspense fallback={null}>
            <CopilotShowcase />
          </Suspense>
        </div>
      )}

      {/* ——— Body: sections on a 12-column editorial grid ——— */}
      <div style={{ padding: isMobile ? '11vh 6vw 0' : '14vh 5vw 0' }}>
        {project.sections.map((section, i) =>
          section.tone === 'reflection' ? (
            /* Pull-quote break, staged in the shared plate grammar —
               NOTE. prefix marks it as a reflective artifact vs a FIG. schematic */
            <section
              key={section.label}
              id={`pd-sec-${i}`}
              style={{
                maxWidth: 860,
                margin: isMobile ? '0 auto 10vh' : '0 auto 13vh',
              }}
            >
              <FigPlate
                no={String(i + 1).padStart(2, '0')}
                prefix="NOTE."
                caption={section.label}
                className="fig-plate-quote"
              >
                <div style={{ textAlign: 'center' }}>
                  {section.paragraphs.map((p, idx) => (
                    <p
                      key={idx}
                      className="font-serif-display"
                      style={{
                        fontSize: 'clamp(19px, 1.8vw, 25px)',
                        fontWeight: 520,
                        lineHeight: 1.9,
                        color: 'rgba(255,255,255,0.88)',
                        margin: idx === 0 ? 0 : '1.4em 0 0',
                        textShadow,
                      }}
                    >
                      {p}
                    </p>
                  ))}
                </div>
              </FigPlate>
            </section>
          ) : (
            /* Standard section — label column + reading column + animated figure */
            <section
              key={section.label}
              id={`pd-sec-${i}`}
              aria-labelledby={`pd-sec-${i}-title`}
              style={{
                ...grid12,
                rowGap: isMobile ? 16 : 0,
                marginBottom: isMobile ? '8.5vh' : '11.5vh',
              }}
            >
              <div
                style={{
                  gridColumn: isMobile ? 'auto' : '1 / 4',
                }}
              >
                <div
                  className="font-sans-body"
                  style={{
                    fontSize: 11,
                    letterSpacing: '0.2em',
                    color: 'rgba(255,255,255,0.6)',
                  }}
                >
                  {String(i + 1).padStart(2, '0')}
                </div>
                <div
                  style={{
                    width: 26,
                    height: 1,
                    background: 'rgba(255,255,255,0.22)',
                    margin: '12px 0',
                  }}
                />
                {/* chapter heading — a real H2 so the case has an outline */}
                <h2
                  id={`pd-sec-${i}-title`}
                  className="font-mono-label"
                  style={{
                    margin: 0,
                    fontSize: 12,
                    fontWeight: 400,
                    letterSpacing: '0.16em',
                    textTransform: 'uppercase',
                    color: 'var(--stone)',
                    textShadow,
                  }}
                >
                  {section.label}
                </h2>
              </div>
              <div style={{ gridColumn: isMobile ? 'auto' : '4 / 10' }}>
                {section.statement && (
                  <div style={{ display: 'flex', gap: 14 }}>
                    <div
                      aria-hidden="true"
                      style={{
                        flex: '0 0 auto',
                        width: 2,
                        background: 'rgba(200,199,187,0.6)',
                        borderRadius: 1,
                        margin: '6px 0',
                      }}
                    />
                    <p
                      className="font-sans-body"
                      style={{
                        flex: '1 1 0',
                        minWidth: 0,
                        fontSize: 17.5,
                        lineHeight: 1.85,
                        fontWeight: 400,
                        letterSpacing: '0.01em',
                        color: 'rgba(255,255,255,0.96)',
                        margin: 0,
                        textShadow,
                      }}
                    >
                      {section.statement}
                    </p>
                  </div>
                )}
              </div>
              {/* Animated figure — between the statement and the body copy,
                  held to the same reading column (4 / 10) so the stage never
                  outruns the text it illustrates */}
              <div
                style={{
                  gridColumn: isMobile ? 'auto' : '4 / 10',
                  marginTop: isMobile ? 26 : '3.4vh',
                  marginBottom: isMobile ? 26 : '3.4vh',
                  maxWidth: isMobile ? 340 : undefined,
                }}
              >
                <CaseFigure projectId={project.id} sectionIndex={i} caption={section.label} />
              </div>
              <div style={{ gridColumn: isMobile ? 'auto' : '4 / 10' }}>
                {section.paragraphs.map((p, idx) => (
                  <p
                    key={idx}
                    className="font-sans-body"
                    style={{
                      fontSize: 16,
                      lineHeight: 2.05,
                      fontWeight: 300,
                      color: 'rgba(255,255,255,0.84)',
                      margin: idx === 0 ? 0 : '1.6em 0 0',
                      textShadow,
                    }}
                  >
                    {p}
                  </p>
                ))}
              </div>
            </section>
          )
        )}
      </div>

      {/* ——— Design decisions: the decision register, bound in the shared
              plate grammar — LOG. continues the page's artifact sequence
              (FIG. schematics → NOTE. reflection → LOG. register) ——— */}
      {project.decisions && project.decisions.length > 0 && (
        <div id="pd-decisions" style={{ padding: isMobile ? '12vh 6vw 0' : '14vh 5vw 0' }}>
          <FigPlate
            no={String(project.sections.length + 1).padStart(2, '0')}
            prefix="LOG."
            caption={worksIndexConfig.decisionsEntryLabel}
          >
          <h2
            className="font-mono-label"
            style={{
              margin: 0,
              fontSize: 12,
              fontWeight: 400,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: 'var(--stone)',
              marginBottom: isMobile ? 30 : 40,
              textShadow,
            }}
          >
            {projectDetailConfig.decisionsLabel}
          </h2>
          <div>
            {project.decisions.map((d, i) => (
              <div
                key={d.title}
                className="pd-decision"
                style={{
                  ...grid12,
                  rowGap: isMobile ? 10 : 0,
                  padding: isMobile ? '26px 0' : '34px 0',
                  borderTop: '1px solid rgba(255,255,255,0.12)',
                  ...(i === project.decisions!.length - 1
                    ? { borderBottom: '1px solid rgba(255,255,255,0.12)' }
                    : {}),
                }}
              >
                <div
                  className="font-serif-display pd-idx"
                  style={{
                    gridColumn: isMobile ? 'auto' : '1 / 3',
                    fontSize: 'clamp(26px, 2.6vw, 40px)',
                    fontWeight: 520,
                    lineHeight: 1.1,
                    color: 'rgba(255,255,255,0.6)',
                  }}
                >
                  {String(i + 1).padStart(2, '0')}
                </div>
                <h3
                  className="font-serif-display"
                  style={{
                    margin: 0,
                    gridColumn: isMobile ? 'auto' : '3 / 7',
                    fontSize: 20,
                    fontWeight: 520,
                    letterSpacing: '-0.02em',
                    lineHeight: 1.5,
                    color: '#ffffff',
                    paddingRight: isMobile ? 0 : 24,
                    textShadow,
                  }}
                >
                  {d.title}
                </h3>
                <p
                  className="font-sans-body"
                  style={{
                    gridColumn: isMobile ? 'auto' : '7 / 12',
                    fontSize: 14,
                    lineHeight: 1.95,
                    fontWeight: 300,
                    color: 'rgba(255,255,255,0.7)',
                    margin: 0,
                    textShadow,
                  }}
                >
                  {d.rationale}
                </p>
              </div>
            ))}
          </div>
          </FigPlate>
        </div>
      )}

      {/* ——— Coda: the next case, at bookend scale ——— */}
      <div
        id="pd-next"
        style={{
          borderTop: '1px solid rgba(255,255,255,0.12)',
          marginTop: isMobile ? '12vh' : '15vh',
          padding: isMobile ? '10vh 6vw 12vh' : '12vh 5vw 14vh',
        }}
      >
        <div
          className="font-sans-body"
          style={{
            fontSize: 10,
            letterSpacing: '0.3em',
            textTransform: 'uppercase',
            color: 'rgba(255,255,255,0.6)',
            marginBottom: '3.5vh',
            textShadow,
          }}
        >
          {projectDetailConfig.nextLabel} — {nextProject.year}
        </div>
        <button
          onClick={openNext}
          className="font-serif-display pd-next"
          style={{
            display: 'block',
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            textAlign: 'left',
            fontSize: 'clamp(38px, 5.8vw, 84px)',
            fontWeight: 300,
            letterSpacing: '0.02em',
            lineHeight: 1.12,
            color: 'rgba(255,255,255,0.92)',
            textShadow,
          }}
        >
          {nextProject.title}
          <span
            className="pd-next-arrow"
            style={{ marginLeft: '0.45em', fontSize: '0.72em', color: 'rgba(200,199,187,0.9)' }}
          >
            →
          </span>
        </button>
        <button
          onClick={onBack}
          className="font-sans-body pd-back-link"
          style={{
            marginTop: '5vh',
            background: 'none',
            border: 'none',
            /* mobile tap target comes from the .pd-back-link media rule */
            padding: isMobile ? undefined : 0,
            cursor: 'pointer',
            fontSize: 12,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: 'rgba(255,255,255,0.6)',
          }}
        >
          {projectDetailConfig.backLabel}
        </button>
      </div>
    </div>
  );
}
