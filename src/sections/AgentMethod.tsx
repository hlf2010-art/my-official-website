import { createElement, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Plus } from 'lucide-react';
import { keepWords } from '../lib/keepWords';
import { useConfigs } from '../i18n-hooks';
import { NameGlyph } from '../lib/labelIcons';
import { iconFor } from '../lib/labelIconMap';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

/* ——— The loop ——————————————————————————————————————————————
 * Context → Propose → Decide → Learn, drawn as a ring. A single token
 * travels it. The timing is the argument: the token moves quickly through
 * the machine's steps and *waits* at Decide, the human node, the only one
 * set in the signal colour. Pauses while offscreen; static under reduced
 * motion. */
const HOLD = [1100, 1100, 2200, 1100]; // ms resting at each node — the human step holds twice as long
const TRAVEL = 900; // ms between nodes
const R = 92;
const C = 120;
const nodeAngle = (i: number) => -Math.PI / 2 + (i * Math.PI) / 2; // N, E, S, W
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function AgentLoop({ steps, label }: { steps: { key: string; detail: string }[]; label: string }) {
  const reduced = usePrefersReducedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  const tokenRef = useRef<SVGCircleElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const host = hostRef.current;
    if (!host) return;
    let raf = 0;
    let visible = false;
    let last = performance.now();
    let t = 0; // ms into the cycle
    const cycle = HOLD.reduce((a, b) => a + b, 0) + TRAVEL * 4;
    let shown = -1;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(64, now - last);
      last = now;
      if (!visible) return;
      t = (t + dt) % cycle;
      /* walk the schedule: hold at node i, then travel to i+1 */
      let acc = 0;
      let angle = nodeAngle(0);
      let at = 0;
      for (let i = 0; i < 4; i++) {
        if (t < acc + HOLD[i]) {
          angle = nodeAngle(i);
          at = i;
          break;
        }
        acc += HOLD[i];
        if (t < acc + TRAVEL) {
          const k = easeInOut((t - acc) / TRAVEL);
          angle = nodeAngle(i) + k * (Math.PI / 2);
          at = k > 0.5 ? (i + 1) % 4 : i;
          break;
        }
        acc += TRAVEL;
      }
      const tok = tokenRef.current;
      if (tok) {
        tok.setAttribute('cx', String(C + R * Math.cos(angle)));
        tok.setAttribute('cy', String(C + R * Math.sin(angle)));
      }
      if (at !== shown) {
        shown = at;
        setActive(at);
      }
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      last = performance.now();
    });
    io.observe(host);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [reduced]);

  return (
    <figure ref={hostRef} className="agent-loop" aria-label={label}>
      <svg viewBox="0 0 240 240" width="240" height="240" aria-hidden="true">
        <circle cx={C} cy={C} r={R} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
        <circle cx={C} cy={C} r={R} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="1 5" transform={`rotate(45 ${C} ${C})`} />
        {steps.map((_, i) => {
          const a = nodeAngle(i);
          const human = i === 2;
          const lit = reduced || active === i;
          return (
            <circle
              key={i}
              cx={C + R * Math.cos(a)}
              cy={C + R * Math.sin(a)}
              r={human ? 6 : 4.5}
              fill={lit ? (human ? 'var(--signal)' : 'var(--paper)') : 'var(--ink)'}
              stroke={human ? 'var(--signal)' : 'rgba(237, 234, 227,0.6)'}
              strokeWidth="1"
              style={{ transition: 'fill 0.4s var(--ease-expo)' }}
            />
          );
        })}
        {!reduced && <circle ref={tokenRef} cx={C} cy={C - R} r="2.5" fill="var(--paper)" />}
      </svg>
      <ol className="agent-loop-steps">
        {steps.map((s, i) => (
          <li key={s.key} className={`${reduced || active === i ? 'is-active' : ''}${i === 2 ? ' is-human' : ''}`}>
            <span className="agent-loop-no" aria-hidden="true">{(() => { const I = iconFor(s.key); return I ? createElement(I, { size: 15, strokeWidth: 1.5 }) : String(i + 1).padStart(2, '0'); })()}</span>
            <span className="agent-loop-key font-serif-display">{s.key}</span>
            <span className="agent-loop-detail font-sans-body">{keepWords(s.detail)}</span>
          </li>
        ))}
      </ol>
      <figcaption className="font-mono-label agent-loop-caption">{label}</figcaption>
    </figure>
  );
}

export default function AgentMethod() {
  const { agentMethodConfig: cfg, galleryConfig } = useConfigs();
  const isMobile = useIsMobile();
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
          {!isMobile && <AgentLoop steps={cfg.loop} label={cfg.loopLabel} />}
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
        {isMobile && <AgentLoop steps={cfg.loop} label={cfg.loopLabel} />}
      </div>

      {/* The workflow: four stages on one measured line, each with the tools
          used there. One line per tool; the specifics open on demand. */}
      <div className="toolkit">
        <div className="toolkit-head">
          <p className="font-mono-label section-eyebrow">{cfg.toolkitLabel}</p>
          <h3 className="font-serif-display toolkit-title">{cfg.toolkitTitle}</h3>
          <p className="font-sans-body section-lede">{cfg.toolkitIntro}</p>
        </div>
        <ol className="flow">
          {cfg.toolkit.map((st, i) => (
            <li key={st.title} className="flow-stage">
              <span className="flow-tick" aria-hidden="true" />
              <span className="font-mono-label flow-no">{String(i + 1).padStart(2, '0')}</span>
              <h4 className="font-sans-body flow-title">{st.title}</h4>
              <p className="font-sans-body flow-line">{st.line}</p>
              {st.tools.length > 0 && (
                <ul className="flow-tools">
                  {st.tools.map((t) => (
                    <li key={t.name + t.role} className="flow-tool">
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
      </div>
    </section>
  );
}
