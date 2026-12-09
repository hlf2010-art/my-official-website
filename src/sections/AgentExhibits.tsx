import { useEffect, useRef } from 'react';
import { ArrowUpRight, Flag, Play } from 'lucide-react';
import { useConfigs } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { publicAsset } from '../lib/publicAsset';
import { srcSetFor } from '../lib/responsiveImage';

/**
 * Editorial exhibits for the AI products that follow the one live demo.
 * Each reads as a catalogue spread: a serif title, one mono catalogue line
 * (no. / year / field / client), the case's one-line thesis, the outcome,
 * and two actions: play the demo on the case page, or read the case. The
 * product screenshot is the spread's focus.
 */
export default function AgentExhibits() {
  const { galleryConfig } = useConfigs();
  const isMobile = useIsMobile();
  const reduced = usePrefersReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const caseNos = new Map(galleryConfig.projects.map((p, idx) => [p.id, String(idx + 1).padStart(2, '0')]));
  const exhibits = galleryConfig.exhibitIds
    .map((id) => galleryConfig.projects.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  /* Reveal: each spread rises once as it enters. Plain IO + CSS classes —
     no scroll-scrubbing, so it costs nothing while reading. */
  useEffect(() => {
    const root = listRef.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>('.exhibit'));
    if (reduced) {
      items.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.15 },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [reduced, exhibits.length]);

  const open = (id: string, hash?: string) =>
    window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: hash ? { id, hash } : id }));

  if (exhibits.length === 0) return null;

  return (
    <div ref={listRef} className="exhibits" style={{ padding: isMobile ? '0 6vw' : '0 6vw' }}>
      {exhibits.map((project, i) => {
        const meta = (zh: string, en: string) =>
          project.meta.find((m) => m.label === zh || m.label === en)?.value ?? '';
        const client = meta('客户', 'Client');
        const outcome = meta('成果', 'Outcome');
        const flip = !isMobile && i % 2 === 1;
        return (
          <article
            key={project.id}
            id={`case-${project.id}`}
            className={`exhibit${flip ? ' exhibit-flip' : ''}`}
            aria-labelledby={`exhibit-${project.id}`}
          >
            <div className="exhibit-body">
              <h3 id={`exhibit-${project.id}`} className="exhibit-title font-serif-display">
                {project.title}
              </h3>
              {/* one catalogue line: number, year, field, client */}
              <p className="exhibit-meta font-mono-label">
                <span>No. {caseNos.get(project.id)}</span>
                <span>{project.year}</span>
                {project.domain && <span>{project.domain}</span>}
                {client && <span>{client}</span>}
              </p>
              <p className="exhibit-thesis font-serif-display">{project.subtitle}</p>
              {outcome && (
                <p className="exhibit-outcome font-sans-body">
                  <Flag size={14} strokeWidth={1.5} aria-hidden="true" />
                  {outcome}
                </p>
              )}
              <div className="exhibit-actions">
                <button type="button" className="exhibit-play font-sans-body" onClick={() => open(project.id, '#project-demo')}>
                  <Play size={13} strokeWidth={1.6} aria-hidden="true" />
                  {galleryConfig.exhibitDemoLabel}
                </button>
                <button type="button" className="exhibit-read font-sans-body" onClick={() => open(project.id)}>
                  {galleryConfig.exhibitReadLabel}
                  <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            </div>

            <button
              type="button"
              className="exhibit-plate"
              onClick={() => open(project.id, '#project-demo')}
              aria-label={`${galleryConfig.exhibitDemoLabel} · ${project.title}`}
              data-cursor="view"
            >
              <img src={publicAsset(project.image)} srcSet={srcSetFor(project.image)} sizes="(max-width: 767px) 92vw, 720px" alt="" loading="lazy" decoding="async" width={1024} height={640} />
            </button>
          </article>
        );
      })}
    </div>
  );
}
