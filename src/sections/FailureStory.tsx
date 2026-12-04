import { useEffect, useRef } from 'react';
import { ArrowUpRight, Play } from 'lucide-react';
import { useConfigs } from '../i18n-hooks';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { keepWords } from '../lib/keepWords';

/**
 * The one that didn't ship, told on its own instead of as the third case in
 * a list. Four beats on one line (found, funded, designed, stopped), the
 * line ending in a closed tick where the others continue; then the judgement
 * Mars took from it, and the way into the full retrospective.
 */
export default function FailureStory() {
  const { failureConfig: c } = useConfigs();
  const reduced = usePrefersReducedMotion();
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const blocks = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (reduced) {
      blocks.forEach((b) => b.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }),
      { rootMargin: '0px 0px -12% 0px', threshold: 0.12 },
    );
    blocks.forEach((b) => io.observe(b));
    return () => io.disconnect();
  }, [reduced]);

  const open = (hash?: string) =>
    window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: hash ? { id: c.projectId, hash } : c.projectId }));

  return (
    <section ref={rootRef} id="unshipped" className="unshipped" aria-labelledby="unshipped-title">
      <header className="unshipped-head" data-reveal>
        <p className="font-mono-label section-eyebrow">{c.eyebrow}</p>
        <h2 id="unshipped-title" className="unshipped-title font-serif-display">{keepWords(c.title)}</h2>
        <p className="unshipped-lede font-sans-body">{keepWords(c.lede)}</p>
      </header>

      <ol className="unshipped-beats" data-reveal>
        {c.beats.map((b, i) => (
          <li key={b.label} className={`unshipped-beat${i === c.beats.length - 1 ? ' is-end' : ''}`}>
            <span className="unshipped-tick" aria-hidden="true" />
            <span className="font-mono-label unshipped-beat-label">
              {String(i + 1).padStart(2, '0')} · {b.label}
            </span>
            <p className="font-sans-body unshipped-beat-text">{keepWords(b.text)}</p>
          </li>
        ))}
      </ol>

      <figure className="unshipped-takeaway" data-reveal>
        <figcaption className="font-mono-label unshipped-takeaway-label">{c.takeawayLabel}</figcaption>
        <blockquote className="font-serif-display">{keepWords(c.takeaway)}</blockquote>
      </figure>

      <div className="unshipped-actions" data-reveal>
        <button type="button" className="ghost-button font-sans-body" onClick={() => open('#project-demo')}>
          <Play size={13} strokeWidth={1.6} aria-hidden="true" />
          {c.demoLabel}
        </button>
        <button type="button" className="cta-signal font-sans-body" onClick={() => open()}>
          {c.readLabel}
          <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
