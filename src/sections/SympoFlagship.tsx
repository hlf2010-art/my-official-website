import { useEffect, useRef } from 'react';
import { ArrowRightLeft, ArrowUpRight, Github, Globe, MessageSquareText, Network, Play } from 'lucide-react';
import { LabelGlyph, NameGlyph } from '../lib/labelIcons';
import { useConfigs } from '../i18n-hooks';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { publicAsset } from '../lib/publicAsset';
import { keepWords } from '../lib/keepWords';
import Ownership from '../components/Ownership';

/**
 * The flagship room, kept to what a visitor needs on the home page: the
 * spec placard, the progress line, the story and the orchestration. The
 * rules, decision log and design system are on the case page. Each block
 * rises once as it arrives; nothing scrubs.
 */
export default function SympoFlagship() {
  const { sympoConfig: c } = useConfigs();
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

  const openCase = () => window.dispatchEvent(new CustomEvent('linfeng-open-project', { detail: c.projectId }));

  return (
    <section ref={rootRef} className="sympo" aria-labelledby="sympo-title">
      {/* Placard: name, one line, the spec sheet, the actions */}
      <header className="sympo-head" data-reveal>
        <div>
          <p className="font-mono-label section-eyebrow sympo-eyebrow"><Ownership independent />{c.eyebrow}</p>
          <h2 id="sympo-title" className="sympo-title font-serif-display">{c.title}</h2>
          <p className="sympo-tagline font-sans-body">{c.tagline}</p>
          <div className="sympo-actions">
            <a className="cta-signal font-sans-body" href={c.demoHref} target="_blank" rel="noopener noreferrer">
              <Play size={14} strokeWidth={1.6} aria-hidden="true" />
              {c.demoLabel}
            </a>
            <button type="button" className="ghost-button font-sans-body" onClick={openCase}>
              {c.caseLabel}
              <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" />
            </button>
            {c.siteHref && (
              <a className="text-link font-sans-body" href={c.siteHref} target="_blank" rel="noopener noreferrer">
                <Globe size={14} strokeWidth={1.6} aria-hidden="true" />
                {c.siteLabel}
                <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
              </a>
            )}
            <a className="text-link font-sans-body" href={c.sourceHref} target="_blank" rel="noopener noreferrer">
              <Github size={14} strokeWidth={1.6} aria-hidden="true" />
              {c.sourceLabel}
              <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
            </a>
          </div>
        </div>
        <dl className="spec">
          {c.facts.map((f) => (
            <div key={f.label} className="spec-row">
              <dt className="font-mono-label spec-glyph"><LabelGlyph label={f.label} size={16} /></dt>
              <dd className="font-sans-body">{f.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      {/* Progress as a dimension line: ticks at each date, the span measured
          between them, and an open end where the work continues. */}
      <div className="milestones" data-reveal>
        <p className="font-mono-label section-eyebrow milestones-label">{c.milestonesLabel}</p>
        <ol className="milestones-line">
          {c.milestones.map((m) => (
            <li key={m.date} className={`milestone${m.now ? ' is-now' : ''}`}>
              <span className="milestone-tick" aria-hidden="true" />
              {m.gap && <span className="font-mono-label milestone-gap">{m.gap}</span>}
              <span className="font-mono-label milestone-date">{m.date}</span>
              <strong className="font-sans-body milestone-title">{m.title}</strong>
              {m.notes?.map((n) => (
                <span key={n} className="font-sans-body milestone-note">{n}</span>
              ))}
            </li>
          ))}
        </ol>
      </div>

      {/* The origin story, with the screen that answers it: the decision
          panel keeps the directions set aside and flags evidence that
          arrives later. Numbered brackets tie the print to the legend. */}
      <div className="sympo-origin" data-reveal>
        <div className="sympo-lede font-sans-body">
          {c.lede.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <figure className="origin-figure">
          <div className="mount origin-mount">
            <span className="tape tape-tl" aria-hidden="true" />
            <div className="origin-print">
              <img src={publicAsset(c.ledeImage)} alt={c.ledeAlt} width={808} height={1216} loading="lazy" decoding="async" />
              {c.ledeNotes.map((n, i) => (
                <span key={n.label} className="origin-mark" style={{ top: `${n.top}%`, height: `${n.height}%` }} aria-hidden="true">
                  <span className="font-mono-label origin-mark-no">{String(i + 1).padStart(2, '0')}</span>
                </span>
              ))}
            </div>
          </div>
          <figcaption className="origin-legend font-sans-body">
            <ol>
              {c.ledeNotes.map((n, i) => (
                <li key={n.label}>
                  <span className="font-mono-label origin-legend-no">{String(i + 1).padStart(2, '0')}</span>
                  {n.label}
                </li>
              ))}
            </ol>
            <span className="font-mono-label origin-source">{c.ledeCaption}</span>
          </figcaption>
        </figure>
      </div>

      {/* Orchestration: Copilot assigns, each subagent sees its own slice of the board.
          A diagram for now; orchImage swaps in the real interface once it exists. */}
      <div className="sympo-block sympo-block--orch" data-reveal>
        <div className="sympo-block-head">
          <p className="font-mono-label section-eyebrow">{c.orchLabel}</p>
          <h3 className="sympo-h3 font-serif-display">{keepWords(c.orchTitle)}</h3>
        </div>
        <figure className="orch">
          {c.orchImage ? (
            <img className="orch-shot" src={publicAsset(c.orchImage)} alt={c.orchAlt ?? ''} loading="lazy" decoding="async" />
          ) : (
            <div className="orch-diagram">
              <div className="orch-node orch-hub">
                <span className="font-mono-label orch-kicker"><Network size={14} strokeWidth={1.5} aria-hidden="true" />{c.orchHub.label}</span>
                <strong className="orch-name font-serif-display">{c.orchHub.name}</strong>
                <p className="font-sans-body">{c.orchHub.body}</p>
              </div>
              <div className="orch-roles-wrap">
                <p className="font-mono-label orch-scope-label">{c.orchScopeLabel}</p>
                <ol className="orch-roles">
                  {c.orchRoles.map((r) => {
                    const m = c.crew.find((x) => x.name === r.name);
                    return (
                    <li key={r.name} className={`orch-role${r.name === 'Critic' ? ' is-review' : ''}`}>
                      <span className="orch-role-id">
                        <span className="font-mono-label orch-role-name"><NameGlyph name={r.name} size={15} />{r.name}</span>
                        {m && <span className="font-sans-body orch-role-job">{m.job}</span>}
                      </span>
                      <span className="font-sans-body orch-scope">
                        {r.scope}
                        {r.name === 'Critic' && (
                          <span className="font-mono-label orch-tag"><ArrowRightLeft size={12} strokeWidth={1.5} aria-hidden="true" />{c.orchHandoffTag}</span>
                        )}
                      </span>
                      {m && <q className="font-serif-display orch-line">{keepWords(m.line.replace(/^[“"]|[”"]$/g, ''))}</q>}
                    </li>
                    );
                  })}
                </ol>
              </div>
              <div className="orch-node orch-out">
                <span className="font-mono-label orch-kicker"><MessageSquareText size={14} strokeWidth={1.5} aria-hidden="true" />{c.orchOut.label}</span>
                <strong className="orch-name font-serif-display">{c.orchOut.name}</strong>
                <p className="font-sans-body">{c.orchOut.body}</p>
              </div>
            </div>
          )}
          <figcaption className="orch-caption">
            <p className="font-sans-body orch-handoff">{c.orchHandoff}</p>
            <p className="font-sans-body orch-foot">{c.crewFoot} {c.orchFoot}</p>
          </figcaption>
        </figure>
      </div>

      {/* The rules, decision log and design system live on the case page;
          the home page keeps the placard, progress, story and orchestration
          so the other projects arrive sooner. */}
      <div className="sympo-more" data-reveal>
        <button type="button" className="ghost-button font-sans-body" onClick={openCase}>
          {c.caseLabel}
          <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
