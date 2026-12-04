import { useEffect, useRef } from 'react';
import { useConfigs } from '../i18n-hooks';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import WorkflowFlow from './WorkflowFlow';

/* Design philosophy, on the page axis: a centred head, the four principles
 * as four short columns, then the AI workflow told through one task card.
 * The principles read as general; the lede says once that all four come
 * from shipped products, so no column carries its own provenance line. */
export default function AgentMethod({ asPage = false }: { asPage?: boolean }) {
  /* On its own page the chapter title is the page's h1 and every heading
   * below it moves up one level. */
  const Title = asPage ? 'h1' : 'h2';
  const ItemTitle = asPage ? 'h2' : 'h3';
  const { agentMethodConfig: cfg } = useConfigs();
  const reduced = usePrefersReducedMotion();
  const listRef = useRef<HTMLOListElement>(null);
  const principles = cfg.principles;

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

  return (
    <section className={`agent-method${asPage ? ' agent-method--page' : ''}`} aria-labelledby="method-title">
      <div className="agent-method-grid">
        <header className="agent-method-head">
          <p className="font-mono-label section-eyebrow">{cfg.eyebrow}</p>
          <Title id="method-title" className="font-serif-display section-title">
            {cfg.title}
          </Title>
          <p className="font-sans-body section-lede">{cfg.intro}</p>
        </header>

        <ol ref={listRef} className="principles">
          {principles.map((p, i) => (
            <li key={p.title} className="principle">
              <span className="font-mono-label principle-no">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <ItemTitle className="font-serif-display principle-title">{p.title}</ItemTitle>
                <p className="font-sans-body principle-body">{p.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <WorkflowFlow cfg={cfg} titleLevel={asPage ? 2 : 3} />
    </section>
  );
}
