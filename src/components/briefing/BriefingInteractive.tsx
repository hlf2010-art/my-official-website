import { useEffect, useRef, useState } from 'react';
import {
  Check, Download, FileText, Lock, Mic, Sparkles, Table2,
} from 'lucide-react';
import { MiniSlide } from './BriefingBoard';
import { B, FONT, DECISION, HITL, PERSONAS, INTERACTIVE_OUTLINES } from './briefingData';
import type { Persona } from './briefingData';

/**
 * Interactive Briefing Agent — the two-layer story the homepage showcase
 * can't hold:
 *   layer 1 · 澄清层 — the AI interviews YOU before drafting (audience,
 *             argument, data); a fuzzy brief is a design flaw, not a prompt.
 *   layer 2 · 生成层 — outline, sources, layouts. AI drafts; high-value
 *             pages stay locked until a person confirms them.
 * Three personas ride the same pipeline at three depths of ask.
 */

const EASE_EXPO = 'cubic-bezier(0.22, 1, 0.36, 1)';
const ISTEPS = ['澄清 Brief', '生成初稿', '人工确认', '导出交付'];

const SH_CARD = '0 1px 2px rgba(0,0,0,0.22), 0 5px 14px rgba(0,0,0,0.18)';

/* ---------- chat bubble ---------- */

function Bubble({ role, children }: { role: 'user' | 'ai'; children: React.ReactNode }) {
  const isUser = role === 'user';
  return (
    <div style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start', animation: `brix-in 0.45s ${EASE_EXPO} both` }}>
      <div
        style={{
          maxWidth: '86%',
          background: isUser ? B.accentDim : B.bgCard,
          border: `1px solid ${isUser ? B.accent + '44' : B.borderSoft}`,
          borderRadius: isUser ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
          padding: '10px 14px',
          fontSize: 12.5, color: B.textHi, fontFamily: FONT, lineHeight: 1.7,
          boxShadow: SH_CARD,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/* ---------- main ---------- */

export default function BriefingInteractive() {
  const [persona, setPersona] = useState<Persona>(PERSONAS[1]); // Consultant — the fullest path
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [stage, setStage] = useState(0); // 0 brief · 1 outline · 2 decision · 3 export
  const [chosen, setChosen] = useState<'A' | 'B' | null>(null);
  const [stamped, setStamped] = useState(false);
  const [exported, setExported] = useState(false);
  const outlineRef = useRef<HTMLDivElement>(null);
  const decisionRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)); }, []);

  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };

  const switchPersona = (p: Persona) => {
    timers.current.forEach((t) => window.clearTimeout(t)); // cancel in-flight stage transitions
    timers.current = [];
    setPersona(p);
    setAnswers({});
    setStage(0);
    setChosen(null);
    setStamped(false);
    setExported(false);
  };

  const allAnswered = persona.questions.every((q) => answers[q.id]);

  const startGeneration = () => {
    setStage(1);
    later(() => {
      setStage(2);
      decisionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 1700);
    later(() => outlineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 120);
  };

  const confirmLayout = () => {
    if (!chosen) return;
    setStamped(true);
    later(() => {
      setStage(3);
      exportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 700);
  };

  const outline = INTERACTIVE_OUTLINES[persona.id];

  return (
    <div
      style={{
        fontFamily: FONT,
        background: `radial-gradient(120% 90% at 10% 0%, ${B.glowGreen}, transparent 55%), linear-gradient(160deg, ${B.bgDeep}, #090F0C)`,
        border: `1px solid ${B.borderSoft}`,
        borderRadius: 18,
        overflow: 'hidden',
        contain: 'layout style',
        boxShadow: '0 4px 12px rgba(0,0,0,0.32), 0 28px 72px rgba(0,0,0,0.42)',
      }}
    >
      {/* window bar */}
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '12px 18px', borderBottom: `1px solid ${B.borderSoft}`,
          background: 'rgba(0,0,0,0.22)',
        }}
      >
        {['#E5484D', '#E8C35A', '#7BC47F'].map((c) => (
          <span key={c} style={{ width: 10, height: 10, borderRadius: 5, background: c, opacity: 0.85 }} />
        ))}
        <span style={{ marginLeft: 10, fontSize: 11, color: B.textMid, letterSpacing: '0.08em' }}>
          简报智能体 · 高管叙事工作台
        </span>
        <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10, color: B.textLow, letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>
          <Sparkles size={11} color={B.accent} /> 澄清层 · 生成层
        </span>
      </div>

      <div style={{ display: 'flex' }}>
        {/* step rail */}
        <div
          className="brix-rail"
          style={{
            width: 168, flexShrink: 0, padding: '22px 16px',
            borderRight: `1px solid ${B.borderSoft}`,
            background: 'rgba(0,0,0,0.16)',
          }}
        >
          <div style={{ fontSize: 12, color: B.textHi, marginBottom: 18, letterSpacing: '0.06em' }}>初稿生产流程</div>
          {ISTEPS.map((s, i) => {
            const active = i <= stage;
            const done = i < stage || (i === 3 && exported);
            return (
              <div key={s} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', position: 'relative', paddingBottom: 22 }}>
                {i < ISTEPS.length - 1 && (
                  <span style={{ position: 'absolute', left: 11, top: 26, bottom: 0, width: 1, background: active ? B.accent + '55' : B.borderSoft }} />
                )}
                <span
                  style={{
                    width: 22, height: 22, borderRadius: 11, flexShrink: 0,
                    border: `1.5px solid ${active ? B.accent : B.border}`,
                    background: active ? B.accentDim : 'transparent',
                    color: active ? B.accent : B.textLow,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 10.5, transition: `color 0.3s ${EASE_EXPO}, background-color 0.3s ${EASE_EXPO}, border-color 0.3s ${EASE_EXPO}`,
                  }}
                >
                  {done ? <Check size={11} /> : i + 1}
                </span>
                <span style={{ fontSize: 12, color: active ? B.textHi : B.textLow, paddingTop: 3, transition: `color 0.3s ${EASE_EXPO}` }}>{s}</span>
              </div>
            );
          })}
          {/* HITL creed — the boundary, stated on the chrome */}
          <div style={{ marginTop: 8, paddingTop: 14, borderTop: `1px solid ${B.borderSoft}`, fontSize: 10, color: B.textLow, lineHeight: 1.8 }}>
            AI 起草，人做判断。<br />高价值页面未经确认，<br />不会进入导出。
          </div>
        </div>

        {/* main */}
        <div style={{ flex: 1, padding: '22px 22px 20px', display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          {/* header + persona switch */}
          <div className="brix-head" style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
            <div>
              <div style={{ fontSize: 'clamp(16px, 1.8vw, 22px)', color: B.textHi, fontWeight: 600, letterSpacing: '0.02em' }}>
                先说清楚，再让 AI 动笔
              </div>
              <div style={{ fontSize: 12.5, color: B.textMid, marginTop: 6 }}>
                澄清 Brief → 生成初稿 → 关键页面永远由人确认
              </div>
            </div>
            <div style={{ marginLeft: 'auto', flexShrink: 0 }}>
              <div style={{ fontSize: 9.5, color: B.textLow, letterSpacing: '0.1em', marginBottom: 6, textAlign: 'right' }}>你的角色</div>
              <div style={{ display: 'flex', gap: 2, background: 'rgba(0,0,0,0.28)', borderRadius: 10, padding: 2, border: `1px solid ${B.borderSoft}` }}>
                {PERSONAS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => switchPersona(p)}
                    style={{
                      fontSize: 10.5, fontFamily: FONT, fontWeight: persona.id === p.id ? 600 : 400,
                      color: persona.id === p.id ? '#FFFFFF' : B.textMid,
                      background: persona.id === p.id ? B.green : 'transparent',
                      border: 'none', borderRadius: 8, padding: '5px 12px', cursor: 'pointer',
                      transition: `color 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}`, whiteSpace: 'nowrap',
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ======== stage 0 · the clarification layer ======== */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Bubble role="user">{persona.request}</Bubble>
            <Bubble role="ai">{persona.askIntro}</Bubble>

            {persona.questions.map((q, qi) => {
              const picked = answers[q.id];
              return (
                <div
                  key={q.id}
                  style={{
                    background: B.bgCard, border: `1px solid ${picked ? B.accent + '44' : B.borderSoft}`,
                    borderRadius: 12, padding: '12px 14px', boxShadow: SH_CARD,
                    display: 'flex', flexDirection: 'column', gap: 9,
                    animation: `brix-in 0.5s ${0.08 * qi}s ${EASE_EXPO} both`,
                    transition: `border-color 0.3s ${EASE_EXPO}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 10, color: B.accent, fontFamily: `'Cormorant Garamond', serif`, fontWeight: 600, minWidth: 20 }}>
                      Q{qi + 1}
                    </span>
                    <span style={{ fontSize: 12.5, color: B.textHi }}>{q.q}</span>
                    {picked && (
                    <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9.5, color: B.accent, whiteSpace: 'nowrap' }}>
                      <Check size={10} /> 已确认
                    </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {q.options.map((o) => {
                      const sel = picked === o;
                      return (
                        <button
                          key={o}
                          onClick={() => { if (stage === 0) setAnswers((a) => ({ ...a, [q.id]: o })); }}
                          className="brix-press"
                          style={{
                            fontSize: 11, fontFamily: FONT, fontWeight: sel ? 600 : 400,
                            color: sel ? '#0B1210' : B.textMid,
                            background: sel ? B.accent : 'rgba(0,0,0,0.22)',
                            border: `1px solid ${sel ? B.accent : B.border}`,
                            borderRadius: 14, padding: '6px 14px', cursor: 'pointer',
                            transition: `color 0.22s ${EASE_EXPO}, background-color 0.22s ${EASE_EXPO}, border-color 0.22s ${EASE_EXPO}`,
                          }}
                        >
                          {o}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* assembled brief → generation trigger */}
            <div
              style={{
                display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
                background: allAnswered ? B.accentDim : 'rgba(0,0,0,0.2)',
                border: `1px solid ${allAnswered ? B.accent + '55' : B.borderSoft}`,
                borderRadius: 12, padding: '11px 14px',
                transition: `background-color 0.35s ${EASE_EXPO}, border-color 0.35s ${EASE_EXPO}`,
              }}
            >
              <span style={{ fontSize: 10, color: B.textLow, letterSpacing: '0.1em', whiteSpace: 'nowrap' }}>BRIEF</span>
              {allAnswered ? (
                persona.questions.map((q) => (
                  <span
                    key={q.id}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      fontSize: 10, fontFamily: FONT, color: B.accent,
                      background: 'rgba(0,0,0,0.25)', border: `1px solid ${B.accent}33`,
                      borderRadius: 6, padding: '3px 9px', whiteSpace: 'nowrap',
                      animation: `brix-in 0.4s ${EASE_EXPO} both`,
                    }}
                  >
                    <Check size={9} /> {answers[q.id]}
                  </span>
                ))
              ) : (
                <span style={{ fontSize: 10.5, color: B.textLow }}>
                  还差 {persona.questions.filter((q) => !answers[q.id]).length} 个确认——AI 不会在需求模糊时动笔
                </span>
              )}
              <button
                onClick={startGeneration}
                disabled={!allAnswered || stage > 0}
                className="brix-press"
                style={{
                  marginLeft: 'auto',
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  fontSize: 11.5, fontFamily: FONT, fontWeight: 600,
                  color: allAnswered && stage === 0 ? '#FFFFFF' : B.textLow,
                  background: allAnswered && stage === 0 ? B.green : 'rgba(255,255,255,0.07)',
                  border: 'none', borderRadius: 10, padding: '7px 16px',
                  cursor: allAnswered && stage === 0 ? 'pointer' : 'default',
                  transition: `color 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}`,
                  whiteSpace: 'nowrap',
                }}
              >
                {stage > 0 ? (<><Check size={12} /> {persona.confirmCta}</>) : persona.confirmCta}
              </button>
            </div>
          </div>

          {/* ======== stage 1+ · the generation layer ======== */}
          {stage >= 1 && (
            <div ref={outlineRef} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, animation: `brix-in 0.4s ${EASE_EXPO} both` }}>
                <span style={{ fontSize: 10.5, color: B.textLow, fontFamily: FONT, letterSpacing: '0.1em' }}>{persona.outlineTitle}</span>
                <span style={{ fontSize: 10.5, color: B.textMid, fontFamily: FONT }}>{persona.outlineNote}</span>
              </div>
              {outline.map((r, i) => (
                <div
                  key={r.no}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 14,
                    padding: '10px 14px', borderRadius: 10,
                    background: r.flagship ? B.bgCardHover : B.bgCard,
                    border: `1px solid ${r.flagship ? B.accent + '44' : B.borderSoft}`,
                    boxShadow: `${r.flagship ? `inset 2px 0 0 ${B.accent}99, ` : ''}${SH_CARD}`,
                    opacity: 0,
                    animation: `brix-row-in 0.5s ${0.14 * i}s ${EASE_EXPO} forwards`,
                  }}
                >
                  <span style={{ fontSize: 15, color: B.accent, fontFamily: `'Cormorant Garamond', serif`, fontWeight: 500, minWidth: 26 }}>
                    {r.no}
                  </span>
                  <span style={{ fontSize: 13, color: B.textHi, fontWeight: 500 }}>{r.title}</span>
                  <span
                    style={{
                      fontSize: 9.5, padding: '2px 8px', borderRadius: 6, whiteSpace: 'nowrap',
                      color: B.info, background: 'rgba(127,168,224,0.12)', border: '1px solid rgba(127,168,224,0.3)',
                    }}
                  >
                    {r.type}
                  </span>
                  {r.flagship && (
                    <span
                      style={{
                        fontSize: 9.5, padding: '2px 8px', borderRadius: 6, whiteSpace: 'nowrap',
                        color: B.accent, background: B.accentDim, border: `1px solid ${B.accent}66`,
                        animation: 'brix-pulse 1.2s ease-in-out infinite',
                      }}
                    >
                      {DECISION.badge}
                    </span>
                  )}
                  <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    <span className="brix-note" style={{ fontSize: 10, color: B.textLow, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {r.note}
                    </span>
                    <span
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0,
                        fontSize: 9, color: B.accent, background: B.accentDim, border: `1px solid ${B.accent}33`,
                        borderRadius: 6, padding: '2px 7px', whiteSpace: 'nowrap',
                      }}
                    >
                      <FileText size={9} /> {r.src}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* ======== stage 2 · human decision on the flagship page ======== */}
          {stage >= 2 && (
            <div
              ref={decisionRef}
              style={{
                marginTop: 4,
                background: B.bgCard,
                border: `1px solid ${stamped ? B.green + '66' : B.accent + '55'}`,
                borderRadius: 12, padding: '12px 14px',
                animation: `brix-in 0.5s ${EASE_EXPO} both`,
                transition: `border-color 0.4s ${EASE_EXPO}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11.5, color: B.textHi, fontWeight: 600 }}>第 03 页 · 决策页</span>
                <span style={{ fontSize: 10, color: B.textMid }}>{persona.decisionLine}</span>
                <span
                  style={{
                    marginLeft: 'auto', fontSize: 9, padding: '2px 8px', borderRadius: 6, whiteSpace: 'nowrap',
                    color: B.info, background: 'rgba(127,168,224,0.1)', border: '1px solid rgba(127,168,224,0.28)',
                  }}
                >
                  {HITL.aiNote}
                </span>
              </div>

              <div className="brix-options" style={{ display: 'flex', gap: 10, alignItems: 'stretch' }}>
                {(['A', 'B'] as const).map((key) => {
                  const active = chosen === key;
                  return (
                    <button
                      key={key}
                      onClick={() => { if (!stamped) setChosen(key); }}
                      className="brix-press"
                      style={{
                        flex: 1, position: 'relative', textAlign: 'left',
                        border: `1.5px solid ${active ? B.accent : B.borderSoft}`,
                        background: active ? B.accentDim : 'rgba(0,0,0,0.2)',
                        borderRadius: 10, padding: 6, cursor: stamped ? 'default' : 'pointer',
                        transition: `border-color 0.3s ${EASE_EXPO}, background-color 0.3s ${EASE_EXPO}`,
                      }}
                    >
                      <MiniSlide variant={key} dimmed={chosen !== null && !active} />
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
                        <span
                          style={{
                            width: 11, height: 11, borderRadius: 6, flexShrink: 0,
                            border: `1.5px solid ${active ? B.accent : B.textLow}`,
                            background: active ? B.accent : 'transparent',
                            transition: `border-color 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}`,
                          }}
                        />
                        <span style={{ fontSize: 10, color: active ? B.textHi : B.textMid }}>
                          {key} · {key === 'A' ? DECISION.optionA : DECISION.optionB}
                        </span>
                        <span style={{ marginLeft: 'auto', fontSize: 8.5, color: B.textLow, whiteSpace: 'nowrap' }}>16:9 · v3</span>
                      </div>
                      {active && stamped && (
                        <span
                          style={{
                            position: 'absolute', top: -8, right: 10,
                            fontSize: 9, fontWeight: 600, color: '#FFFFFF', background: B.green,
                            borderRadius: 6, padding: '2px 8px',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.32), 0 5px 14px rgba(0,0,0,0.3)',
                          }}
                        >
                          当前版式
                        </span>
                      )}
                    </button>
                  );
                })}

                {/* confirm column */}
                <div className="brix-confirm" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 104 }}>
                  {stamped ? (
                    <span
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                        fontSize: 10.5, fontWeight: 600, color: B.accent,
                        border: `1.5px solid ${B.accent}`, borderRadius: 8, padding: '6px 12px',
                        transform: 'rotate(-7deg)', whiteSpace: 'nowrap',
                        animation: `brix-stamp-in 0.4s ${EASE_EXPO} both`,
                      }}
                    >
                      <Check size={12} /> {DECISION.stamped}
                    </span>
                  ) : (
                    <button
                      onClick={confirmLayout}
                      disabled={!chosen}
                      className="brix-press"
                      style={{
                        fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap',
                        color: chosen ? '#FFFFFF' : B.textLow,
                        background: chosen ? B.green : 'rgba(255,255,255,0.07)',
                        border: 'none', borderRadius: 16, padding: '7px 16px',
                        cursor: chosen ? 'pointer' : 'default',
                        transition: `color 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}`,
                      }}
                    >
                      {chosen ? '确认并应用' : '选择版式后继续'}
                    </button>
                  )}
                </div>
              </div>

              {/* source trail + citation check */}
              <div
                style={{
                  display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap',
                  marginTop: 10, paddingTop: 10, borderTop: `1px solid ${B.borderSoft}`,
                }}
              >
                <span style={{ fontSize: 9, color: B.textLow, letterSpacing: '0.1em' }}>本页素材来源</span>
                {DECISION.sources.map((s, i) => {
                  const SrcIcon = [FileText, Table2, Mic][i];
                  return (
                    <span
                      key={s}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 4,
                        fontSize: 9, color: B.accent, background: B.accentDim, border: `1px solid ${B.accent}33`,
                        borderRadius: 6, padding: '2px 7px', whiteSpace: 'nowrap',
                      }}
                    >
                      <SrcIcon size={9} /> {s}
                    </span>
                  );
                })}
                <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9, color: B.textMid, whiteSpace: 'nowrap' }}>
                  <Check size={10} color={B.accent} /> {DECISION.checked}
                </span>
              </div>
            </div>
          )}

          {/* ======== stage 3 · export, unlocked only by a human stamp ======== */}
          {stage >= 2 && (
            <div
              ref={exportRef}
              style={{
                marginTop: 2,
                display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
                background: stage >= 3 ? B.accentDim : 'rgba(0,0,0,0.2)',
                border: `1px solid ${stage >= 3 ? B.accent + '55' : B.borderSoft}`,
                borderRadius: 12, padding: '11px 16px',
                animation: `brix-in 0.5s ${EASE_EXPO} both`,
                transition: `background-color 0.35s ${EASE_EXPO}, border-color 0.35s ${EASE_EXPO}`,
              }}
            >
              {stage >= 3 ? (
                <>
                  <span style={{ fontSize: 12, color: B.textHi }}>{persona.exportLine}</span>
                  <button
                    onClick={() => setExported(true)}
                    disabled={exported}
                    className="brix-press"
                    style={{
                      marginLeft: 'auto',
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap',
                      color: '#FFFFFF', background: exported ? B.green + 'AA' : B.green,
                      border: 'none', borderRadius: 10, padding: '7px 16px',
                      cursor: exported ? 'default' : 'pointer',
                      transition: `background-color 0.25s ${EASE_EXPO}`,
                    }}
                  >
                    {exported ? (<><Check size={13} /> {persona.exportDone}</>) : (<>{DECISION.exportCta} <Download size={13} /></>)}
                  </button>
                </>
              ) : (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, color: B.textLow }}>
                  <Lock size={11} /> {HITL.exportLocked}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes brix-in {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes brix-row-in {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes brix-stamp-in {
          from { opacity: 0; transform: rotate(-7deg) scale(1.4); }
          to { opacity: 1; transform: rotate(-7deg) scale(1); }
        }
        @keyframes brix-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.55; }
        }
        .brix-press {
          transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .brix-press:active {
          transform: scale(0.96);
          transition-duration: 0.07s;
        }
        @media (max-width: 720px) {
          .brix-rail { display: none; }
          .brix-head { flex-direction: column; align-items: stretch !important; gap: 10px !important; }
          .brix-head > div:last-child { margin-left: 0 !important; }
          .brix-head > div:last-child > div:first-child { text-align: left !important; }
          .brix-options { flex-direction: column; }
          .brix-confirm { min-height: 52px; }
          .brix-note { display: none; }
        }
      `}</style>
    </div>
  );
}
