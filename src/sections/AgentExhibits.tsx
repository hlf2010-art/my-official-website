import { useEffect, useRef } from 'react';
import { ArrowUpRight, Flag, Play } from 'lucide-react';
import { LabelGlyph } from '../lib/labelIcons';
import { useConfigs } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { publicAsset } from '../lib/publicAsset';

/**
 * Editorial exhibits for the AI products that follow the one live demo.
 * Each reads as a catalogue spread rather than a card: a mono fact column
 * (case no. / year / role / client), a serif title with the case's own
 * one-line thesis, the outcome, and two actions — play the demo in place
 * on the case page, or read the case. The product screenshot sits in a
 * registration-mark frame and drifts a few pixels on scroll.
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
        const role = meta('角色', 'Role');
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
            <div className="exhibit-facts font-mono-label">
              <span className="fig-no">
                <span className="fig-no-prefix">No.</span>
                {caseNos.get(project.id)}
                {/* the year belongs to the catalogue line, not to the client */}
                <span className="exhibit-year">{project.year}</span>
              </span>
              <dl>
                {project.domain && (
                  <div>
                    <dt><LabelGlyph label={galleryConfig.exhibitKindLabel} size={14} /></dt>
                    <dd>{project.domain}</dd>
                  </div>
                )}
                <div>
                  <dt><LabelGlyph label={galleryConfig.exhibitRoleLabel} size={14} /></dt>
                  <dd>{role}</dd>
                </div>
                <div>
                  <dt><LabelGlyph label={project.meta.find((m) => m.label === '客户' || m.label === 'Client')?.label ?? ''} size={14} /></dt>
                  <dd>{client}</dd>
                </div>
              </dl>
            </div>

            <div className="exhibit-body">
              <h3 id={`exhibit-${project.id}`} className="exhibit-title font-serif-display">
                {project.title}
              </h3>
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
              <span className="tape tape-tl" aria-hidden="true" />
              <img src={publicAsset(project.image)} alt="" loading="lazy" decoding="async" width={1024} height={640} />
            </button>
          </article>
        );
      })}
    </div>
  );
}
