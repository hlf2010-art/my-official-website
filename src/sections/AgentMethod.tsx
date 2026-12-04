import { useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useConfigs, useLang } from '../i18n-hooks';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import AttentionDemo from './AttentionDemo';
import WorkflowFlow from './WorkflowFlow';

/* Design philosophy: attention orchestration. A centred head states the
 * idea once; a Sympo moment lets the reader compare two AI behaviours; the
 * five dimensions follow as a quiet list, then the line that ties them to
 * Sympo's stage contract. The AI workflow closes the page. */
export default function AgentMethod({ asPage = false }: { asPage?: boolean }) {
  /* On its own page the chapter title is the page's h1 and every heading
   * below it moves up one level. */
  const Title = asPage ? 'h1' : 'h2';
  const SubTitle = asPage ? 'h2' : 'h3';
  const { agentMethodConfig: cfg } = useConfigs();
  const { lang } = useLang();
  const reduced = usePrefersReducedMotion();
  const listRef = useRef<HTMLOListElement>(null);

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
  }, [reduced, cfg.dims.length]);

  const openSympo = (e: React.MouseEvent) => {
    e.preventDefault();
    window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: 'sympo' }));
  };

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

        <AttentionDemo cfg={cfg.attention} />

        <div className="ao-dims">
          <SubTitle className="font-mono-label ao-dims-label">{cfg.dimsLabel}</SubTitle>
          <ol ref={listRef} className="ao-dims-list">
            {cfg.dims.map((d) => (
              <li key={d.name} className="ao-dim">
                <span className="font-sans-body ao-dim-name">{d.name}</span>
                <span className="font-sans-body ao-dim-body">{d.body}</span>
              </li>
            ))}
          </ol>
          <p className="font-sans-body ao-sympo">
            {cfg.sympoLine}
            <a className="text-link ao-sympo-link" href={`/${lang}/work/sympo`} onClick={openSympo}>
              {cfg.sympoCta}
              <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
            </a>
          </p>
        </div>
      </div>

      <WorkflowFlow cfg={cfg} titleLevel={asPage ? 2 : 3} />
    </section>
  );
}
