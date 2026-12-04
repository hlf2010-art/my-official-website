import { useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useConfigs, useLang } from '../i18n-hooks';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import AttentionDemo from './AttentionDemo';
import WorkflowFlow from './WorkflowFlow';

/* Design philosophy: attention orchestration. The general rules come first,
 * five short columns under a centred head. Below them, one Sympo moment
 * shows the rules applied to an AI agent, then the AI workflow. */
export default function AgentMethod({ asPage = false }: { asPage?: boolean }) {
  /* On its own page the chapter title is the page's h1 and every heading
   * below it moves up one level. */
  const Title = asPage ? 'h1' : 'h2';
  const ItemTitle = asPage ? 'h2' : 'h3';
  const { agentMethodConfig: cfg } = useConfigs();
  const { lang } = useLang();
  const reduced = usePrefersReducedMotion();
  const listRef = useRef<HTMLOListElement>(null);

  /* Columns rise as they arrive — once, no scrubbing. */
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
  }, [reduced, cfg.principles.length]);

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

        <ol ref={listRef} className="principles principles--five">
          {cfg.principles.map((p, i) => (
            <li key={p.title} className="principle">
              <span className="font-mono-label principle-no">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <ItemTitle className="font-serif-display principle-title">{p.title}</ItemTitle>
                <p className="font-sans-body principle-body">{p.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="ao-scenario">
          <header className="agent-method-head ao-scenario-head">
            <p className="font-mono-label section-eyebrow">{cfg.scenarioLabel}</p>
            <ItemTitle className="font-serif-display section-title ao-scenario-title">{cfg.scenarioTitle}</ItemTitle>
            <p className="font-sans-body section-lede">{cfg.scenarioIntro}</p>
          </header>
          <AttentionDemo cfg={cfg.attention} />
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
