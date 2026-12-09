import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useConfigs } from '../i18n-hooks';
import { NameGlyph } from '../lib/labelIcons';
import { publicAsset } from '../lib/publicAsset';
import './workflow-stack.css';

/* ——— From a vague idea to a shipped product ————————————————————————
 * One Sympo example told on a stack of vellum sheets, the way a drawing is
 * refined by tracing over the last sheet. Scroll is the only clock, so the
 * reader can run it backwards:
 *   1  loose thoughts float at different depths; one question from ChatGPT
 *      strikes out three of them and the rest close in on the real problem;
 *   2  the problem is traced onto a requirements sheet;
 *   3  the sheet steps back and four tasks come off it, one model each, each
 *      reading only its own slice of the project context below;
 *   4  one task goes back, returns, and the work lands as the real Sympo
 *      decision panel, checked against the sheet's acceptance criteria.
 * The project context (GitHub, Notion) is the table everything rests on:
 * the brief is written into it, tasks read from it, the result is written
 * back. Each step has one focus; the ruler below keeps the other stages in
 * view. Reduced motion keeps every state and drops the movement. */

/* Progress (0–1 across the runway) at which each step begins.
   0 thoughts · 1 question · 2 struck · 3 problem · 4 sheet ·
   5–8 tasks, one lit at a time · 9 review · 10 rework · 11 shipped */
const STEP_AT = [0, 0.05, 0.11, 0.18, 0.27, 0.39, 0.46, 0.53, 0.6, 0.69, 0.77, 0.85];
const LAST = STEP_AT.length - 1;
/* the ruler stage for each step; during the rework the marker steps back */
const STAGE_OF = [0, 0, 0, 0, 1, 2, 2, 2, 2, 3, 2, 3];

type Layout = 'wide' | 'narrow';
/* Logical stage size per layout; the stage is drawn at this size and scaled. */
const SIZE: Record<Layout, { w: number; h: number }> = {
  wide: { w: 1120, h: 540 },
  narrow: { w: 360, h: 560 },
};
/* Where the loose thoughts sit: left, top, depth (px), tilt (deg). */
const SCATTER: Record<Layout, [number, number, number, number][]> = {
  wide: [
    [96, 64, -150, -3],
    [800, 112, 20, 2.5],
    [168, 372, 50, 2],
    [700, 374, -40, -2],
    [372, 162, 80, 1.5],
    [812, 248, -170, -2.5],
    [54, 230, -70, 1.5],
  ],
  narrow: [
    [8, 104, -150, -3],
    [176, 168, 20, 2.5],
    [12, 390, 50, 2],
    [150, 428, -40, -2],
    [118, 238, 80, 1.5],
    [178, 330, -170, -2.5],
    [8, 296, -70, 1.5],
  ],
};
const NARROW_MAX = 760;

function useLayout(): Layout {
  const [layout, setLayout] = useState<Layout>(() =>
    typeof window !== 'undefined' && window.innerWidth < NARROW_MAX ? 'narrow' : 'wide',
  );
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${NARROW_MAX - 1}px)`);
    const on = () => setLayout(mq.matches ? 'narrow' : 'wide');
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return layout;
}

/* A red pencil line, drawn on from the left. */
function Pencil({ className }: { className: string }) {
  return <i className={`ws-pencil ${className}`} aria-hidden="true" />;
}

function Tick({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" aria-hidden="true">
      <path d="M3.5 10.8 8 15 16.5 5.2" pathLength={1} />
    </svg>
  );
}

export default function WorkflowStack() {
  const { workflowConfig: cfg, sympoConfig } = useConfigs();
  const layout = useLayout();
  const size = SIZE[layout];
  const [step, setStep] = useState(0);
  const [scale, setScale] = useState(1);
  const rootRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLOListElement>(null);
  const runwayRef = useRef<HTMLDivElement>(null);

  /* Fit the stage to the column and to the screen height left after the
   * ruler, so the whole stage is in view while it is pinned. */
  useLayoutEffect(() => {
    const fit = () => {
      const frame = frameRef.current;
      const ruler = rulerRef.current;
      if (!frame || !ruler) return;
      const vh = window.innerHeight;
      const top = layout === 'narrow' ? 64 : 76;
      const room = vh - top - ruler.offsetHeight - (layout === 'narrow' ? 36 : 64);
      const s = Math.min(frame.clientWidth / size.w, room / size.h, layout === 'narrow' ? 1.12 : 1.08);
      setScale(Math.max(0.55, Number(s.toFixed(3))));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [layout, size.w, size.h]);

  useEffect(() => {
    const root = rootRef.current;
    const pin = pinRef.current;
    const runway = runwayRef.current;
    if (!root || !pin || !runway) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const h = pin.offsetHeight;
      const stick = Math.max(layout === 'narrow' ? 56 : 68, (vh - h) / 2 + 12);
      if (pin.style.top !== `${stick}px`) pin.style.top = `${stick}px`;
      const r = runway.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (stick + h - r.top) / r.height));
      root.style.setProperty('--ws-p', p.toFixed(4));
      let s = 0;
      for (let i = 1; i <= LAST; i++) if (p >= STEP_AT[i]) s = i;
      setStep((prev) => (prev === s ? prev : s));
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
  }, [layout]);

  const stage = STAGE_OF[step];
  const activeTask = step >= 5 && step <= 8 ? step - 5 : -1;
  const lit = new Set<number>(activeTask >= 0 ? cfg.tasks[activeTask].reads : []);
  /* the brief is written into the context, the result is written back */
  const written = step === 4 ? [0, 2] : step === LAST ? [2, 3] : [];
  const steps = Array.from({ length: step + 1 }, (_, i) => `s${i}`).join(' ');

  const product = sympoConfig.ledeImage;
  const productRatio = product.includes('-en') ? 808 / 1292 : 808 / 1216;
  const notes = sympoConfig.ledeNotes;
  const scatter = SCATTER[layout];

  return (
    <section className="ws-section" aria-labelledby="workflow-title">
      <header className="ws-head">
        <h2 id="workflow-title" className="font-serif-display section-title ws-title">
          {cfg.title}
        </h2>
        <p className="font-sans-body section-lede">{cfg.lede}</p>
      </header>

      <div
        ref={rootRef}
        className={`ws ws--${layout} ${steps}${activeTask >= 0 ? ` a${activeTask}` : ''}`}
        style={{ '--ws-scale': scale, '--ws-w': `${size.w}px`, '--ws-h': `${size.h}px`, '--ws-ratio': productRatio } as CSSProperties}
      >
        <div ref={pinRef} className="ws-pin">
          <div ref={frameRef} className="ws-frame">
            <div className="ws-stage" role="img" aria-label={cfg.aria}>
              <div className="ws-space" aria-hidden="true">
                {/* 1 — the loose thoughts and the question that sorts them */}
                {cfg.fragments.map((f, i) => {
                  const [x, y, z, r] = scatter[i] ?? scatter[scatter.length - 1];
                  return (
                    <p
                      key={f.text}
                      className={`ws-frag${f.struck ? ' is-struck' : ' is-kept'}`}
                      style={{ '--x': `${x}px`, '--y': `${y}px`, '--z': `${z}px`, '--r': `${r}deg`, '--i': i } as CSSProperties}
                    >
                      <span>{f.text}</span>
                      {f.struck && <Pencil className="ws-strike" />}
                    </p>
                  );
                })}
                <div className="ws-question">
                  <span className="ws-who font-mono-label">
                    <NameGlyph name={cfg.askedBy} size={13} />
                    {cfg.askedBy}
                  </span>
                  <p>{cfg.question}</p>
                </div>
                <div className="ws-problem">
                  <p className="font-serif-display">{cfg.problem}</p>
                  <svg className="ws-ring" viewBox="0 0 200 60" preserveAspectRatio="none">
                    <path d="M108 4 C 160 3, 197 14, 196 31 C 195 50, 150 57, 100 56 C 46 55, 4 48, 4 30 C 4 13, 48 4, 96 5 C 112 5.4, 124 7, 132 9" pathLength={1} />
                  </svg>
                </div>

                {/* 2 — the requirements sheet */}
                <div className="ws-sheet">
                  <div className="ws-sheet-head">
                    <span>{cfg.sheetTitle}</span>
                    <span className="font-mono-label">{cfg.sheetProject}</span>
                  </div>
                  <dl className="ws-rows">
                    {cfg.rows.map((row, i) => (
                      <div key={row.label} className={`ws-row${row.problem ? ' is-problem' : ''}`} style={{ '--i': i } as CSSProperties}>
                        <dt className="font-mono-label">{row.label}</dt>
                        <dd>{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                {/* 3 — one task per model; 4 — review, one sent back */}
                <ol className="ws-tasks">
                  {cfg.tasks.map((t, i) => (
                    <li
                      key={t.model}
                      className={`ws-task ws-task-${i}${i === activeTask ? ' is-active' : ''}${i === cfg.reworkTask ? ' is-rework' : ''}`}
                      style={{ '--i': i } as CSSProperties}
                    >
                      <span className="ws-task-who">
                        <NameGlyph name={t.model} size={14} />
                        {t.model}
                      </span>
                      <span className="ws-task-role font-mono-label">{t.role}</span>
                      <span className="ws-task-what">{t.task}</span>
                      {i === cfg.reworkTask && (
                        <>
                          <span className="ws-note">
                            {cfg.reviewNote}
                            <Pencil className="ws-note-line" />
                          </span>
                          <span className="ws-added">{cfg.reworkLine}</span>
                        </>
                      )}
                      <span className="ws-task-meta font-mono-label">
                        <span>
                          {cfg.depthLabel} <b>{t.depth}</b>
                        </span>
                        <span className="ws-reads">
                          {cfg.readsLabel} <b>{t.reads.map((r) => cfg.context[r]).join(layoutJoin(cfg.readsLabel))}</b>
                        </span>
                      </span>
                      <Tick className="ws-pass" />
                    </li>
                  ))}
                </ol>

                {/* 4 — what shipped, held against the acceptance criteria */}
                <figure className="ws-product">
                  <img src={publicAsset(product)} alt="" width={808} height={Math.round(808 / productRatio)} loading="lazy" decoding="async" />
                  <span className="ws-seal font-serif-display">临风</span>
                </figure>
                <ul className="ws-criteria">
                  {cfg.criteria.map((c, i) => {
                    const n = notes[i];
                    const at = n ? n.top + n.height / 2 : 60 + i * 20;
                    return (
                      <li key={c} style={{ '--at': at, '--i': i } as CSSProperties}>
                        <Tick className="ws-crit-tick" />
                        <span>{c}</span>
                        <i className="ws-leader" />
                      </li>
                    );
                  })}
                </ul>
                <p className="ws-caption font-mono-label">{cfg.productCaption}</p>
              </div>

              {/* the table under every sheet: the shared project context */}
              <div className="ws-base" aria-hidden="true">
                <p className="ws-base-label">
                  <span>{cfg.contextLabel}</span>
                  <span className="font-mono-label">{cfg.contextWhere}</span>
                </p>
                <div className="ws-table">
                  {cfg.context.map((c, i) => (
                    <i key={c} className={`ws-zone${lit.has(i) ? ' is-lit' : ''}${written.includes(i) ? ' is-written' : ''}`} />
                  ))}
                </div>
                <ol className="ws-slots">
                  {cfg.context.map((c, i) => (
                    <li key={c} className={`ws-slot${lit.has(i) ? ' is-lit' : ''}${written.includes(i) ? ' is-written' : ''}`}>
                      {c}
                    </li>
                  ))}
                </ol>
              </div>
              {layout === 'wide' && (
                <svg className="ws-threads" viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true">
                  {cfg.tasks.map((t, i) =>
                    t.reads.map((r) => {
                      const x1 = 36 + i * 274 + 118;
                      const x2 = 332 + r * 225;
                      return (
                        <path
                          key={`${i}-${r}`}
                          className={`ws-thread${i === activeTask ? ' is-on' : ''}`}
                          d={`M${x1} 382 C ${x1} 432, ${x2} 424, ${x2} 470`}
                          pathLength={1}
                        />
                      );
                    }),
                  )}
                </svg>
              )}
            </div>
          </div>

          <ol ref={rulerRef} className="ws-ruler">
            {cfg.stages.map((s, i) => (
              <li key={s.title} className={`ws-stage-item${i === stage ? ' is-on' : ''}${i < stage ? ' is-past' : ''}`} aria-current={i === stage ? 'step' : undefined}>
                <span className="ws-no font-mono-label">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="ws-stage-title">{s.title}</h3>
                <p className="ws-stage-line">{s.line}</p>
              </li>
            ))}
          </ol>
        </div>
        <div ref={runwayRef} className="ws-runway" aria-hidden="true" />
      </div>
    </section>
  );
}

/* Chinese lists take 、, English ones a comma. */
function layoutJoin(label: string) {
  return /[一-鿿]/.test(label) ? '、' : ', ';
}
