import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import type { AgentMethodConfig } from '../config';
import { NameGlyph } from '../lib/labelIcons';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

/* ——— The workflow, told by one task ————————————————————————————
 * Four stages on one measured line. On wide screens an example task card
 * rides the line as the reader scrolls: the brief is written and stamped
 * with the two design skills, the work splits across three models, Codex
 * marks up the back end, the card *stops* while I sign off the key point,
 * three models judge independently, one objects, it is resolved, and the
 * card ships. Scroll position is the only clock, so the reader can run it
 * backwards. Narrow screens, short screens and reduced motion get the
 * finished card, still, after the stages. */

type Story = AgentMethodConfig['toolkitStory'];

/* Progress (0–1 across the runway) at which each beat lands. Stage spans:
   define 0–.2, build .2–.42, review .42–.66 (its last stretch is the
   sign-off hold: the card does not move), cross-check .66–.9, then the
   shipped card rests until the section unpins. */
const STAGE_AT = [0, 0.2, 0.42, 0.66];
const END = 0.9;
const TRAVEL = 0.05; // the card slides to the next column over this much progress
const BEATS: [string, number][] = [
  ['is-seal-1', 0.135],
  ['is-seal-2', 0.165],
  ['is-branches', 0.225],
  ['is-code', 0.46],
  ['is-note-1', 0.49],
  ['is-note-2', 0.525],
  ['is-signed', 0.57],
  ['is-verdicts', 0.7],
  ['is-dissent', 0.75],
  ['is-resolved', 0.81],
  ['is-shipped', 0.87],
];
const TYPE_SPANS: Record<string, [number, number]> = {
  brief: [0.01, 0.12],
  'branch-0': [0.25, 0.33],
  'branch-1': [0.28, 0.36],
  'branch-2': [0.31, 0.39],
};
const MIN_WIDTH = 1280; // below this the stages sit two to a row
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/* The pane on the card changes halfway through the slide to the next column. */
function stageOf(p: number) {
  let s = 0;
  for (let i = 1; i < STAGE_AT.length; i++) if (p >= STAGE_AT[i] + TRAVEL / 2) s = i;
  return s;
}

/* Column position of the card: whole columns, eased across each travel. */
function columnOf(p: number) {
  let col = 0;
  for (let i = 1; i < STAGE_AT.length; i++) col += ease(clamp01((p - STAGE_AT[i]) / TRAVEL));
  return col;
}

function useScrubbable() {
  const reduced = usePrefersReducedMotion();
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.innerWidth >= MIN_WIDTH);
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${MIN_WIDTH}px)`);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide && !reduced;
}

function TaskCard({ story, still }: { story: Story; still: boolean }) {
  return (
    <figure className={`wf-card${still ? ' is-still' : ''}`} role="img" aria-label={story.aria}>
      <div className="wf-card-sheet" aria-hidden="true">
        <header className="wf-card-head">
          <span className="font-mono-label wf-card-label">{story.label}</span>
          <span className="wf-card-task">{story.task}</span>
        </header>

        <div className="wf-panes">
          {/* 01 Define: the brief, then the two skills stamp it */}
          <div className="wf-pane wf-pane-define">
            <p className="wf-brief" data-type="brief" data-full={story.brief}>{still ? story.brief : ''}</p>
            <div className="wf-seals">
              {story.seals.map((s, i) => (
                <span key={s} className={`wf-seal wf-seal-${i + 1} font-mono-label`}>{s}</span>
              ))}
            </div>
          </div>

          {/* 02 Build: three branches, a line streaming on each */}
          <div className="wf-pane wf-pane-build">
            <ol className="wf-branches">
              {story.branches.map((b, i) => (
                <li key={b.model} className="wf-branch">
                  <span className="wf-branch-who font-mono-label"><NameGlyph name={b.model} size={12} />{b.model}<em>{b.role}</em></span>
                  <code className="wf-branch-line" data-type={`branch-${i}`} data-full={b.line}>{still ? b.line : ''}</code>
                </li>
              ))}
            </ol>
          </div>

          {/* 03 Review: red pencil on the code, then the hold for sign-off */}
          <div className="wf-pane wf-pane-review">
            <p className="wf-review-head font-mono-label"><NameGlyph name={story.reviewer} size={12} />{story.reviewHead}</p>
            <div className="wf-code">
              {story.code.map((line, i) => (
                <div key={line} className={`wf-code-line wf-code-line-${i + 1}`}>
                  <span className="wf-code-text">
                    <code>{line}</code>
                    <svg className="wf-pencil" viewBox="0 0 240 6" preserveAspectRatio="none">
                      <path d="M2 3.8 C 40 2.6, 82 4.9, 124 3.5 S 200 2.8, 238 3.9" pathLength={1} />
                    </svg>
                  </span>
                  <span className="wf-note">{story.notes[i]}</span>
                </div>
              ))}
            </div>
            <p className="wf-signoff">
              <svg className="wf-check" viewBox="0 0 20 20"><path d="M4 10.5 8.2 14.5 16 5.8" pathLength={1} /></svg>
              <span>{story.checkpoint}</span>
            </p>
          </div>

          {/* 04 Cross-check: three verdicts, one objection, resolved */}
          <div className="wf-pane wf-pane-check">
            <p className="wf-review-head font-mono-label">{story.checkHead}</p>
            <ol className="wf-verdicts">
              {story.verdicts.map((v) => (
                <li key={v.model} className={`wf-verdict${v.dissent ? ' is-dissent' : ''}`}>
                  <span className="wf-verdict-who font-mono-label"><NameGlyph name={v.model} size={12} />{v.model}</span>
                  <span className="wf-verdict-say">
                    <span className="wf-verdict-first">{v.verdict}</span>
                    {v.resolved && <span className="wf-verdict-resolved">{v.resolved}</span>}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <span className="wf-shipped font-mono-label">{story.shipped}</span>
      </div>
    </figure>
  );
}

export default function WorkflowFlow({ cfg }: { cfg: AgentMethodConfig }) {
  const scrub = useScrubbable();
  const story = cfg.toolkitStory;
  const rootRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const runwayRef = useRef<HTMLDivElement>(null);
  const flowRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const pin = pinRef.current;
    const runway = runwayRef.current;
    const flow = flowRef.current;
    if (!scrub || !root || !pin || !runway || !flow) return;
    const typed = Array.from(root.querySelectorAll<HTMLElement>('[data-type]'));
    const shown = new Map<HTMLElement, number>();
    let raf = 0;
    let lastStage = -1;

    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const h = pin.offsetHeight;
      /* Pin only when the whole stage fits; otherwise show the end state. */
      const fits = h + 88 <= vh;
      root.classList.toggle('is-pinned', fits);
      const stick = Math.max(72, (vh - h) / 2 + 16);
      if (pin.style.top !== `${stick}px`) pin.style.top = `${stick}px`;
      const r = runway.getBoundingClientRect();
      const p = fits ? clamp01((stick + h - r.top) / r.height) : 1;

      const flowW = flow.offsetWidth;
      const colW = flowW / 4;
      const cardW = Math.min(colW * 1.3, 420) - 28;
      const col = columnOf(p);
      const stage = stageOf(p);
      /* the ruler fills with the work: through each column as its stage runs */
      let fill = 0;
      for (let i = 0; i < STAGE_AT.length; i++) {
        const end = STAGE_AT[i + 1] ?? END;
        fill += clamp01((p - STAGE_AT[i]) / (end - STAGE_AT[i]));
      }
      fill = Math.min(flowW - 28, fill * colW);
      /* the card is wider than a column; it stops at the right edge, and its
         pin keeps pointing at the active column's tick */
      const tickX = col * colW;
      const cardX = Math.min(tickX, flowW - 28 - cardW);
      root.style.setProperty('--wf-x', `${cardX.toFixed(1)}px`);
      root.style.setProperty('--wf-cardw', `${cardW.toFixed(1)}px`);
      root.style.setProperty('--wf-pinx', `${(tickX - cardX).toFixed(1)}px`);
      root.style.setProperty('--wf-fill', `${fill.toFixed(1)}px`);
      if (stage !== lastStage) {
        lastStage = stage;
        root.dataset.stage = String(stage + 1);
      }
      for (const [name, at] of BEATS) root.classList.toggle(name, p >= at);
      for (const el of typed) {
        const span = TYPE_SPANS[el.dataset.type ?? ''];
        const full = el.dataset.full ?? '';
        const n = span ? Math.round(full.length * clamp01((p - span[0]) / (span[1] - span[0]))) : full.length;
        if (shown.get(el) !== n) {
          shown.set(el, n);
          el.textContent = full.slice(0, n);
          el.classList.toggle('is-typing', n > 0 && n < full.length);
        }
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [scrub, story]);

  const lit = (stage: number, name: string) => {
    if (stage === 1) return story.branches.some((b) => b.model === name) ? ' wf-lit-build' : ' wf-dim-build';
    if (stage === 2 && name === story.reviewer) return ' wf-lit-review';
    return '';
  };

  const flow = (
    <ol ref={flowRef} className="flow">
      {cfg.toolkit.map((st, i) => (
        <li key={st.title} className={`flow-stage flow-stage-${i + 1}`}>
          <span className="flow-tick" aria-hidden="true" />
          <span className="font-mono-label flow-no">{String(i + 1).padStart(2, '0')}</span>
          <h4 className="font-sans-body flow-title">{st.title}</h4>
          <p className="font-sans-body flow-line">{st.line}</p>
          {st.tools.length > 0 && (
            <ul className="flow-tools">
              {st.tools.map((t) => (
                <li key={t.name + t.role} className={`flow-tool${lit(i, t.name)}${i === 1 && t.name === story.reviewer ? ' wf-lit-review' : ''}`}>
                  {t.detail ? (
                    <details>
                      <summary>
                        <span className="font-mono-label flow-tool-name"><NameGlyph name={t.name} size={14} />{t.name}</span>
                        <span className="font-sans-body flow-tool-role">{t.role}</span>
                        <Plus className="flow-tool-more" size={13} strokeWidth={1.6} aria-hidden="true" />
                      </summary>
                      <p className="font-sans-body flow-tool-detail">{t.detail}</p>
                    </details>
                  ) : (
                    <div className="flow-tool-row">
                      <span className="font-mono-label flow-tool-name"><NameGlyph name={t.name} size={14} />{t.name}</span>
                      <span className="font-sans-body flow-tool-role">{t.role}</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );

  return (
    <div className="toolkit">
      <div className="toolkit-head">
        <p className="font-mono-label section-eyebrow">{cfg.toolkitLabel}</p>
        <h3 className="font-serif-display toolkit-title">{cfg.toolkitTitle}</h3>
        <p className="font-sans-body section-lede">{cfg.toolkitIntro}</p>
      </div>
      {scrub ? (
        <div ref={rootRef} className="wf is-scrub" data-stage="1">
          <div ref={pinRef} className="wf-pin">
            <div className="wf-lane">
              <TaskCard story={story} still={false} />
            </div>
            {flow}
          </div>
          <div ref={runwayRef} className="wf-runway" aria-hidden="true" />
        </div>
      ) : (
        <div className={`wf is-final ${BEATS.map(([name]) => name).join(' ')}`} data-stage="4">
          {flow}
          <div className="wf-final">
            <TaskCard story={story} still />
          </div>
        </div>
      )}
    </div>
  );
}
