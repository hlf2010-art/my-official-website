import { Fragment, useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { ArrowRightLeft, ArrowUpRight, FlaskConical, Github, Globe, MessageSquareText, Network, Play, Timer, User } from 'lucide-react';
import { NameGlyph } from '../lib/labelIcons';
import { useConfigs } from '../i18n-hooks';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { publicAsset } from '../lib/publicAsset';
import { keepWords } from '../lib/keepWords';

/**
 * Sympo in two lengths.
 * home: the board, the name, the two-sentence intro and the actions, all on
 *   one centred axis. This is the first work a visitor sees. On wide screens
 *   the three key facts light up on the dimmed board itself; on narrow ones
 *   they fall back to a list under the intro.
 * case: the detail moved off the home page (the progress line, the decision
 *   panel and the orchestration), shown under the Sympo case overview. The
 *   spec sheet and the origin story are already covered by the case itself.
 * Each block rises once as it arrives; nothing scrubs.
 */
const FACT_ICON = { solo: User, days: Timer, beta: FlaskConical } as const;
/* the list drops the card's line breaks; a break between Han and Latin
   becomes the space the copy would have had (到 MVP), otherwise nothing */
const flatten = (t: string) =>
  t.replace(/([A-Za-z0-9])\n|\n([A-Za-z0-9])/g, (_, a: string | undefined, b: string | undefined) => (a ? `${a} ` : ` ${b}`)).replace(/\n/g, '');

export default function SympoFlagship({ variant = 'home' }: { variant?: 'home' | 'case' }) {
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

  /* Home: one decision (try it) and one way to read on. The outbound
     links (website, source) belong to the case page, where a reader who
     has gone deeper wants them. */
  const actions = (
    <div className="sympo-actions">
      <a className="cta-signal font-sans-body" href={c.demoHref} target="_blank" rel="noopener noreferrer">
        <Play size={14} strokeWidth={1.6} aria-hidden="true" />
        {c.demoLabel}
      </a>
      <button type="button" className="ghost-button font-sans-body" onClick={openCase}>
        {c.caseLabel}
        <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" />
      </button>
    </div>
  );
  const links = (
    <div className="sympo-actions sympo-links" data-reveal>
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
  );

  if (variant === 'home') {
    return (
      <section ref={rootRef} className="sympo sympo--home" aria-labelledby="sympo-title">
        <figure className="sympo-board" data-reveal>
          <button type="button" className="mount" onClick={openCase} aria-label={`${c.title} · ${c.caseLabel}`} data-cursor="view">
            <span className="tape tape-tl" aria-hidden="true" />
            <span className="tape tape-br" aria-hidden="true" />
            <img src={publicAsset(c.boardImage)} alt={c.boardAlt} width={2400} height={1500} loading="lazy" decoding="async" />
            <span className="board-dim" aria-hidden="true" />
          </button>
          {/* Wide screens: the board is dimmed and the three facts light up on
              it as nodes of its own canvas, set in the empty slots under the
              first two columns. Outside the button, so its label stays short
              and the facts stay readable text; clicks pass through. */}
          <ul className="board-facts font-sans-body">
            {c.keyFacts.map((k, i) => {
              const Icon = FACT_ICON[k.icon];
              return (
                <li key={k.lead} className="board-fact" style={{ '--i': i } as CSSProperties}>
                  <Icon className="board-fact-icon" strokeWidth={1.5} aria-hidden="true" />
                  <p>
                    <strong>{k.lead}</strong>
                    {k.text.split('\n').map((line, j) => (
                      <Fragment key={j}>{j > 0 && <br />}{keepWords(line)}</Fragment>
                    ))}
                  </p>
                </li>
              );
            })}
          </ul>
        </figure>
        <div className="sympo-card" data-reveal>
          <p className="font-mono-label section-eyebrow sympo-eyebrow">{c.eyebrow}<span className="exhibit-domain">{c.domain}</span></p>
          <h3 id="sympo-title" className="sympo-title font-serif-display">{c.title}</h3>
          <p className="sympo-tagline font-sans-body">{c.tagline}</p>
          <ul className="sympo-keys font-sans-body">
            {c.keyFacts.map((k) => (
              <li key={k.lead}><strong>{k.lead}</strong>{flatten(k.text)}</li>
            ))}
          </ul>
          {actions}
        </div>
      </section>
    );
  }

  return (
    <section ref={rootRef} className="sympo sympo--case" aria-label={c.title}>
      {links}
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
        {/* the origin itself is the case's first chapter; here only the
            mechanism, beside the screen that shows it */}
        <div className="sympo-lede font-sans-body">
          <p>{c.lede[c.lede.length - 1]}</p>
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
          <h2 className="sympo-h3 font-serif-display">{keepWords(c.orchTitle)}</h2>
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

    </section>
  );
}
