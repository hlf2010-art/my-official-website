import { useEffect, useRef } from 'react';
import { ArrowRightLeft, ArrowUpRight, Github, Globe, MessageSquareText, Network, Play } from 'lucide-react';
import { LabelGlyph, NameGlyph } from '../lib/labelIcons';
import { useConfigs } from '../i18n-hooks';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { publicAsset } from '../lib/publicAsset';
import { keepWords } from '../lib/keepWords';
import Ownership from '../components/Ownership';

/**
 * The flagship room. Sympo gets the most wall: a spec placard, the story in
 * Mars's words, the board itself lit on vellum, then the four roles, the
 * rules, the decision log and the design system. Each block rises once as
 * it arrives; nothing scrubs.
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

      <div className="sympo-lede font-sans-body" data-reveal>
        {c.lede.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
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

      {/* Rules and the decision log, side by side on a wide screen */}
      <div className="sympo-two" data-reveal>
        <div>
          <p className="font-mono-label section-eyebrow">{c.rulesLabel}</p>
          <h3 className="sympo-h3 font-serif-display">{c.rulesTitle}</h3>
          <ol className="rules">
            {c.rules.map((r, i) => (
              <li key={i}>
                <span className="font-mono-label rules-no">{String(i + 1).padStart(2, '0')}</span>
                <span className="font-sans-body">{r}</span>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <p className="font-mono-label section-eyebrow">{c.logLabel}</p>
          <h3 className="sympo-h3 font-serif-display">{c.logTitle}</h3>
          <ul className="log">
            {c.log.map((l) => (
              <li key={l.title}>
                <span className="font-mono-label log-date">{l.date}</span>
                <div>
                  <h4 className="log-title font-sans-body">{l.title}</h4>
                  <p className="log-body font-sans-body">{l.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Design system */}
      <div className="sympo-system" data-reveal>
        <div>
          <p className="font-mono-label section-eyebrow">{c.systemLabel}</p>
          <h3 className="sympo-h3 font-serif-display">{c.systemTitle}</h3>
          <p className="font-sans-body section-lede">{c.systemBody}</p>
        </div>
        <dl className="stats">
          {c.systemStats.map((s) => (
            <div key={s.label}>
              <dt className="stats-value font-serif-display">{s.value}</dt>
              <dd className="stats-label font-sans-body">{s.label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
