import { useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useConfigs } from '../i18n-hooks';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import WorkflowFlow from './WorkflowFlow';

/* Ways of working, on the page axis: a centred head, the four principles as
 * four short columns (each links to the project it came from), then the AI
 * workflow told through one task card. */
export default function AgentMethod() {
  const { agentMethodConfig: cfg, galleryConfig } = useConfigs();
  const reduced = usePrefersReducedMotion();
  const listRef = useRef<HTMLOListElement>(null);

  const principles = cfg.principles.map((p) => ({
    ...p,
    projectTitle: galleryConfig.projects.find((x) => x.id === p.projectId)?.title ?? '',
  }));

  /* Rows rise as they arrive — once, no scrubbing. */
  useEffect(() => {
    const root = listRef.current;
    if (!root) return;
    const rows = Array.from(root.children) as HTMLElement[];
    if (reduced) {
      rows.forEach((r) => r.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        }),
      { rootMargin: '0px 0px -10% 0px', threshold: 0.2 },
    );
    rows.forEach((r) => io.observe(r));
    return () => io.disconnect();
  }, [reduced, principles.length]);

  const openProject = (id: string) => window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: id }));

  return (
    <section className="agent-method" aria-labelledby="method-title">
      <div className="agent-method-grid">
        <header className="agent-method-head">
          <p className="font-mono-label section-eyebrow">{cfg.eyebrow}</p>
          <h2 id="method-title" className="font-serif-display section-title">
            {cfg.title}
          </h2>
          <p className="font-sans-body section-lede">{cfg.intro}</p>
        </header>

        <ol ref={listRef} className="principles">
          {principles.map((p, i) => (
            <li key={p.title} className="principle">
              <span className="font-mono-label principle-no">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3 className="font-serif-display principle-title">{p.title}</h3>
                <p className="font-sans-body principle-body">{p.body}</p>
                <button type="button" className="font-mono-label principle-source" onClick={() => openProject(p.projectId)}>
                  <span className="meta-pair"><span>{cfg.sourceLabel}</span><span>{p.projectTitle}</span></span>
                  <ArrowUpRight size={12} strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <WorkflowFlow cfg={cfg} />
    </section>
  );
}
