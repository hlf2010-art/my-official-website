import { useEffect, useRef, useState } from 'react';
import {
  Check, Download, FileText, Lock, Mic, Sparkles, Table2,
} from 'lucide-react';
import { MiniSlide } from './BriefingBoard';
import DeckBuddyLogo from './DeckBuddyLogo';
import { B, FONT, DECISION, HITL, PERSONAS, INTERACTIVE_OUTLINES } from './briefingData';
import type { Persona } from './briefingData';

/**
 * Interactive DeckBuddy — Claude-artifacts style split pane:
 *   LEFT  · live workbench — the deliverable grows here: Brief card fills in
 *           as the user answers, outline rows stream in, the flagship page's
 *           layout is chosen and stamped, export unlocks.
 *   RIGHT · agent pane — task status (澄清→生成→确认→导出) + the conversation
 *           that drives the workbench: the AI interviews YOU before drafting;
 *           a fuzzy brief is a design flaw, not a prompt.
 * Three personas ride the same pipeline at three depths of ask.
 */

const EASE_EXPO = 'cubic-bezier(0.22, 1, 0.36, 1)';

const SH_CARD = '0 1px 2px rgba(0,0,0,0.22), 0 5px 14px rgba(0,0,0,0.18)';

/* ---------- chat bubble ---------- */

function Bubble({ role, children }: { role: 'user' | 'ai'; children: React.ReactNode }) {
  const isUser = role === 'user';
  return (
    <div style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start', animation: `brix-in 0.45s ${EASE_EXPO} both` }}>
      <div
        style={{
          maxWidth: '92%',
          background: isUser ? B.accentDim : B.bgCard,
          border: `1px solid ${isUser ? B.accent + '44' : B.borderSoft}`,
          borderLeft: isUser ? undefined : `2px solid ${B.accent}66`,
          borderRadius: isUser ? '8px 8px 3px 8px' : '8px 8px 8px 3px',
          padding: '7px 12px 7px',
          fontSize: 12.5, color: B.textHi, fontFamily: FONT, lineHeight: 1.5,
          boxShadow: SH_CARD,
        }}
      >
        <div style={{
          fontFamily: `'Cormorant Garamond', serif`,
          fontSize: 11, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 3,
          color: isUser ? B.textLow : B.accent,
        }}>
          {isUser ? '我的输入' : '顾问批注'}
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------- task status helpers ---------- */

function taskText(stage: number, missing: number, allAnswered: boolean, stamped: boolean, exported: boolean, persona: Persona) {
  if (stage === 0) return allAnswered ? 'Brief 已集齐 · 可以动笔' : `澄清 Brief · 还差 ${missing} 个确认`;
  if (stage === 1) return 'AI 正在生成初稿…';
  if (stage === 2) return stamped ? '关键页版式已确认' : '初稿已生成 · 等待人工确认';
  return exported ? persona.exportDone : '可以导出交付';
}

/* ---------- main ---------- */

export default function BriefingInteractive() {
  const [persona, setPersona] = useState<Persona>(PERSONAS[1]); // Consultant — the fullest path
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [stage, setStage] = useState(0); // 0 brief · 1 outline · 2 decision · 3 export
  const [chosen, setChosen] = useState<'A' | 'B' | null>(null);
  const [stamped, setStamped] = useState(false);
  const [exported, setExported] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const wbScrollRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)); }, []);

  /* keep both panes pinned to their newest artifact / message */
  useEffect(() => {
    chatScrollRef.current?.scrollTo({ top: 99999, behavior: 'smooth' });
  }, [answers, stage, stamped, exported]);
  useEffect(() => {
    wbScrollRef.current?.scrollTo({ top: 99999, behavior: 'smooth' });
  }, [stage, stamped]);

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
  const missing = persona.questions.filter((q) => !answers[q.id]).length;

  const startGeneration = () => {
    if (!allAnswered || stage > 0) return;
    setStage(1);
    later(() => setStage(2), 1700);
  };

  const confirmLayout = () => {
    if (!chosen) return;
    setStamped(true);
    later(() => setStage(3), 700);
  };

  const outline = INTERACTIVE_OUTLINES[persona.id];
  const flagNo = outline.find((r) => r.flagship)?.no ?? '03';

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
      {/* window bar + persona switch */}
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
        <span style={{ marginLeft: 10, display: 'inline-flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap' }}>
          <DeckBuddyLogo variant="dark" size={11.5} />
          <span style={{ fontSize: 11, color: B.textMid, letterSpacing: '0.08em' }}>· 高管叙事工作台</span>
        </span>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="brix-persona-cap" style={{ fontSize: 9.5, color: B.textLow, letterSpacing: '0.1em', whiteSpace: 'nowrap' }}>你的角色</span>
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

      <div className="brix-split" style={{ display: 'flex', height: 'clamp(540px, 72vh, 680px)' }}>
        {/* ===== left: live workbench — the deck grows here ===== */}
        <div
          ref={wbScrollRef}
          className="brix-wb"
          data-lenis-prevent
          style={{
            flex: '1 1 55%', minWidth: 0, padding: 18,
            display: 'flex', flexDirection: 'column', gap: 12,
            overflowY: 'auto',
          }}
        >
          {/* ---- brief card — fills in as the conversation answers ---- */}
          <div
            style={{
              background: B.bgCard,
              border: `1px solid ${allAnswered ? B.accent + '55' : B.borderSoft}`,
              borderRadius: 12, padding: '14px 16px',
              display: 'flex', flexDirection: 'column', gap: 10,
              boxShadow: SH_CARD,
              transition: `border-color 0.35s ${EASE_EXPO}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <FileText size={13} color={B.accent} />
              <span style={{ fontSize: 12.5, color: B.textHi, fontWeight: 600 }}>Brief · {persona.label}</span>
              <span style={{ fontSize: 10, color: B.textLow }}>右侧对话的每个确认，实时落到这张卡</span>
              <span
                style={{
                  marginLeft: 'auto', fontSize: 9.5, padding: '2px 9px', borderRadius: 6, whiteSpace: 'nowrap',
                  color: stage > 0 ? '#FFFFFF' : allAnswered ? B.accent : B.textLow,
                  background: stage > 0 ? B.green : allAnswered ? B.accentDim : 'rgba(255,255,255,0.06)',
                  border: `1px solid ${stage > 0 ? B.green : allAnswered ? B.accent + '55' : B.borderSoft}`,
                  transition: `all 0.35s ${EASE_EXPO}`,
                }}
              >
                {stage > 0 ? '已动笔' : allAnswered ? '已集齐' : '澄清中'}
              </span>
            </div>
            <div style={{ fontSize: 12, color: B.textMid, lineHeight: 1.7, borderLeft: `2px solid ${B.accent}66`, paddingLeft: 10 }}>
              「{persona.request}」
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {persona.questions.map((q) => {
                const picked = answers[q.id];
                return (
                  <div key={q.id} style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        width: 15, height: 15, borderRadius: 8, flexShrink: 0,
                        background: picked ? B.accentDim : 'transparent',
                        border: `1px solid ${picked ? B.accent + '66' : B.border}`,
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        transition: `all 0.3s ${EASE_EXPO}`,
                      }}
                    >
                      {picked && <Check size={9} color={B.accent} />}
                    </span>
                    <span style={{ fontSize: 11, color: picked ? B.textMid : B.textLow, transition: `color 0.3s ${EASE_EXPO}` }}>{q.q}</span>
                    {picked && (
                      <span
                        style={{
                          marginLeft: 'auto', fontSize: 10, fontFamily: FONT, color: B.accent,
                          background: 'rgba(0,0,0,0.25)', border: `1px solid ${B.accent}33`,
                          borderRadius: 6, padding: '3px 9px', whiteSpace: 'nowrap',
                          animation: `brix-in 0.4s ${EASE_EXPO} both`,
                        }}
                      >
                        {picked}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            <button
              onClick={startGeneration}
              disabled={!allAnswered || stage > 0}
              className="brix-press"
              style={{
                alignSelf: 'flex-start',
                display: 'inline-flex', alignItems: 'center', gap: 6,
                fontSize: 11.5, fontFamily: FONT, fontWeight: 600,
                color: stage > 0 ? B.accent : allAnswered ? '#FFFFFF' : B.textLow,
                background: stage > 0 ? 'transparent' : allAnswered ? B.green : 'rgba(255,255,255,0.07)',
                border: `1px solid ${stage > 0 ? B.accent + '66' : 'transparent'}`,
                borderRadius: 10, padding: '7px 16px',
                cursor: allAnswered && stage === 0 ? 'pointer' : 'default',
                transition: `all 0.3s ${EASE_EXPO}`,
                whiteSpace: 'nowrap',
              }}
            >
              {stage > 0 ? (<><Check size={12} /> {persona.confirmCta}</>) : allAnswered ? persona.confirmCta : `还差 ${missing} 个确认 · ${persona.confirmCta}`}
            </button>
          </div>

          {/* ---- outline card — streams in once the AI starts drafting ---- */}
          {stage >= 1 && (
            <div
              style={{
                background: B.bgCard, border: `1px solid ${B.borderSoft}`, borderRadius: 12,
                padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8,
                boxShadow: SH_CARD,
                animation: `brix-in 0.5s ${EASE_EXPO} both`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12, color: B.textHi, fontWeight: 600 }}>{persona.outlineTitle}</span>
                <span style={{ fontSize: 10.5, color: B.textMid }}>{persona.outlineNote}</span>
              </div>
              {outline.map((r, i) => (
                <div
                  key={r.no}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '10px 12px', borderRadius: 10,
                    background: r.flagship ? B.bgCardHover : 'rgba(0,0,0,0.2)',
                    border: `1px solid ${r.flagship ? B.accent + '44' : B.borderSoft}`,
                    boxShadow: r.flagship ? `inset 2px 0 0 ${B.accent}99` : 'none',
                    opacity: 0,
                    animation: `brix-row-in 0.5s ${0.14 * i}s ${EASE_EXPO} forwards`,
                  }}
                >
                  <span style={{ fontSize: 15, color: B.accent, fontFamily: `'Cormorant Garamond', serif`, fontWeight: 500, minWidth: 24 }}>
                    {r.no}
                  </span>
                  <span style={{ fontSize: 12.5, color: B.textHi, fontWeight: 500 }}>{r.title}</span>
                  <span
                    className="brix-type-chip"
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

          {/* ---- flagship page — the human's call ---- */}
          {stage >= 2 && (
            <div
              style={{
                background: B.bgCard,
                border: `1px solid ${stamped ? B.green + '66' : B.accent + '55'}`,
                borderRadius: 12, padding: '14px 16px',
                boxShadow: SH_CARD,
                animation: `brix-in 0.5s ${EASE_EXPO} both`,
                transition: `border-color 0.4s ${EASE_EXPO}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12, color: B.textHi, fontWeight: 600 }}>第 {flagNo} 页 · 决策页</span>
                <span style={{ fontSize: 10.5, color: B.textMid }}>{persona.decisionLine}</span>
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
                        <span style={{ marginLeft: 'auto', fontSize: 8.5, color: B.textLow, whiteSpace: 'nowrap' }}>4:3 · v3</span>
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
              </div>

              <div className="brix-confirm-row" style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
                {stamped ? (
                  <span
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 5,
                      fontSize: 10.5, fontWeight: 600, color: B.accent,
                      border: `1.5px solid ${B.accent}`, borderRadius: 8, padding: '6px 12px',
                      transform: 'rotate(-4deg)', whiteSpace: 'nowrap',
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
                      fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap', fontFamily: FONT,
                      color: chosen ? '#FFFFFF' : B.textLow,
                      background: chosen ? B.green : 'rgba(255,255,255,0.07)',
                      border: 'none', borderRadius: 10, padding: '8px 18px',
                      cursor: chosen ? 'pointer' : 'default',
                      transition: `color 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}`,
                    }}
                  >
                    {chosen ? '确认并应用' : '选择版式后继续'}
                  </button>
                )}

                {/* source trail + citation check */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginLeft: 'auto' }}>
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
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9, color: B.textMid, whiteSpace: 'nowrap' }}>
                    <Check size={10} color={B.accent} /> {DECISION.checked}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ---- export card — unlocked only by a human stamp ---- */}
          {stage >= 2 && (
            <div
              style={{
                display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
                background: stage >= 3 ? B.accentDim : 'rgba(0,0,0,0.2)',
                border: `1px solid ${stage >= 3 ? B.accent + '55' : B.borderSoft}`,
                borderRadius: 12, padding: '12px 16px',
                boxShadow: SH_CARD,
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
                      fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', fontFamily: FONT,
                      color: '#FFFFFF', background: exported ? B.green + 'AA' : B.green,
                      border: 'none', borderRadius: 10, padding: '8px 18px',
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

        {/* ===== right: agent pane — status + the interview that drives it ===== */}
        <div
          className="brix-agent"
          style={{
            flex: '0 0 380px', minWidth: 0,
            borderLeft: `1px solid ${B.borderSoft}`,
            background: 'rgba(0,0,0,0.18)',
            display: 'flex', flexDirection: 'column',
          }}
        >
          {/* document header — a deck's identity, not a stepper */}
          <div style={{ padding: '13px 16px 12px', borderBottom: `1px solid ${B.borderSoft}`, background: 'rgba(0,0,0,0.14)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  width: 26, height: 26, borderRadius: 7, flexShrink: 0,
                  background: B.accentDim, border: `1px solid ${B.accent}44`,
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                <FileText size={12} color={B.accent} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12.5, color: B.textHi, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {({ associate: 'PL 框架页面 · 精修稿', consultant: '客户进展汇报 · 初稿', partner: '签单叙事 · 双版本对照' } as Record<Persona['id'], string>)[persona.id]}
                </div>
                <div style={{ fontSize: 10, color: B.textLow, marginTop: 2 }}>
                  {taskText(stage, missing, allAnswered, stamped, exported, persona)}
                </div>
              </div>
              <span
                style={{
                  marginLeft: 'auto', flexShrink: 0,
                  fontSize: 9, color: B.info, whiteSpace: 'nowrap',
                  background: 'rgba(127,168,224,0.1)', border: '1px solid rgba(127,168,224,0.28)',
                  borderRadius: 6, padding: '2px 8px',
                }}
              >
                模板 v3
              </span>
              {(() => {
                const st =
                  stage === 0 ? { t: '澄清中', c: B.textLow, bg: 'rgba(255,255,255,0.06)', pulse: false }
                  : stage === 1 ? { t: '起草中…', c: B.accent, bg: B.accentDim, pulse: true }
                  : stage === 2 ? { t: '待人工确认', c: B.info, bg: 'rgba(127,168,224,0.12)', pulse: true }
                  : exported ? { t: '已导出', c: '#FFFFFF', bg: B.green, pulse: false }
                  : { t: '可导出', c: B.accent, bg: B.accentDim, pulse: false };
                return (
                  <span
                    style={{
                      flexShrink: 0, fontSize: 9.5, fontWeight: 600, whiteSpace: 'nowrap',
                      color: st.c, background: st.bg, borderRadius: 6, padding: '3px 9px',
                      animation: st.pulse ? 'brix-pulse 1.2s ease-in-out infinite' : 'none',
                      transition: `all 0.4s ${EASE_EXPO}`,
                    }}
                  >
                    {st.t}
                  </span>
                );
              })()}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 11 }}>
              <div style={{ flex: 1, height: 3, borderRadius: 2, background: 'rgba(255,255,255,0.07)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${stage === 0 ? 0 : stage <= 2 ? 22 : 100}%`,
                    height: 3, borderRadius: 2,
                    background: `linear-gradient(90deg, ${B.green}, ${B.accent})`,
                    transition: `width 0.9s ${EASE_EXPO}`,
                  }}
                />
              </div>
              <span style={{ fontSize: 9, color: B.textLow, fontFamily: `'SFMono-Regular', 'Menlo', 'Consolas', monospace`, whiteSpace: 'nowrap' }}>
                {stage === 0 ? '0 / 18 页' : stage <= 2 ? '4 / 18 页 · 大纲' : '18 / 18 页 · 全稿'}
              </span>
            </div>
          </div>

          {/* conversation */}
          <div
            ref={chatScrollRef}
            className="brix-agent-scroll"
            data-lenis-prevent
            style={{
              flex: 1, minHeight: 0, overflowY: 'auto',
              display: 'flex', flexDirection: 'column', gap: 8,
              padding: '12px 14px 8px',
            }}
          >
            <Bubble role="user">{persona.request}</Bubble>
            <Bubble role="ai">{persona.askIntro}</Bubble>

            {persona.questions.map((q, qi) => {
              const picked = answers[q.id];
              return (
                <div
                  key={q.id}
                  style={{
                    background: B.bgCard, border: `1px solid ${picked ? B.accent + '44' : B.borderSoft}`,
                    borderRadius: 12, padding: '10px 13px', boxShadow: SH_CARD,
                    display: 'flex', flexDirection: 'column', gap: 7,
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
                            borderRadius: 6, padding: '5px 13px', cursor: stage === 0 ? 'pointer' : 'default',
                            letterSpacing: '0.03em',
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

            {/* brief assembled — the go cue */}
            {allAnswered && stage === 0 && (
              <Bubble role="ai">
                Brief 已集齐——{persona.questions.length} 个关键确认全部到位，每一处都已落到左侧 Brief 卡。
                <div style={{ marginTop: 8 }}>
                  <button
                    onClick={startGeneration}
                    className="brix-press"
                    style={{
                      fontSize: 11.5, fontFamily: FONT, fontWeight: 600,
                      color: '#FFFFFF', background: B.green, border: 'none',
                      borderRadius: 9, padding: '7px 16px', cursor: 'pointer',
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                    }}
                  >
                    <Sparkles size={12} /> {persona.confirmCta}
                  </button>
                </div>
              </Bubble>
            )}

            {/* generating shimmer */}
            {stage === 1 && (
              <Bubble role="ai">
                正在生成初稿——整理素材、组织叙事、套用模板…
                <span className="brix-gen-dots" style={{ display: 'inline-flex', gap: 3, marginLeft: 6 }}>
                  {[0, 1, 2].map((d) => (
                    <span
                      key={d}
                      style={{
                        width: 4, height: 4, borderRadius: 2, background: B.accent,
                        animation: `brix-pulse 1s ${0.16 * d}s ease-in-out infinite`,
                      }}
                    />
                  ))}
                </span>
              </Bubble>
            )}

            {/* draft ready → decision needed */}
            {stage >= 2 && !stamped && (
              <Bubble role="ai">
                初稿已生成——共 {outline.length} 页，每页都挂着自己的素材来源，已全部落在左侧工作台。第 {flagNo} 页是高价值页，版式由你定：在左侧两版方案里选一版并确认。
              </Bubble>
            )}
            {stamped && (
              <Bubble role="ai">
                版式已应用，并盖章「{DECISION.stamped}」。{persona.exportLine}——导出按钮已在左侧解锁。
              </Bubble>
            )}
            {exported && (
              <Bubble role="ai">{persona.exportDone}。换一个角色（右上）可以体验同一管线的另一种交付深度。</Bubble>
            )}
          </div>

          {/* deck footer — no free input in a guided flow */}
          <div style={{
            padding: '9px 16px 10px', borderTop: `1px solid ${B.borderSoft}`,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
          }}>
            <div style={{ fontSize: 9, color: B.textLow, lineHeight: 1.7, letterSpacing: '0.06em' }}>
              AI 起草 · 人定稿——回答澄清问题，在左侧确认关键页面<br />
              高价值页面未经确认不会导出
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <span style={{
                fontSize: 8, fontWeight: 700, letterSpacing: '0.16em',
                color: '#C9A45C', border: '1px solid rgba(201,164,92,0.45)',
                borderRadius: 4, padding: '2px 6px',
              }}>DRAFT</span>
              <span style={{ fontSize: 8.5, color: B.textLow, letterSpacing: '0.1em' }}>内部讨论稿</span>
            </div>
          </div>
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
          from { opacity: 0; transform: rotate(-4deg) scale(1.4); }
          to { opacity: 1; transform: rotate(-4deg) scale(1); }
        }
        @keyframes brix-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        .brix-press {
          transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .brix-press:active {
          transform: scale(0.96);
          transition-duration: 0.07s;
        }
        /* no overscroll-behavior:contain — inner panes scroll while they can,
           then hand the gesture back to the page instead of trapping it */
        .brix-wb, .brix-agent-scroll { -webkit-overflow-scrolling: touch; }
        @media (max-width: 860px) {
          .brix-split { flex-direction: column; height: auto !important; }
          .brix-agent {
            order: 1; flex: none !important;
            border-left: none !important;
            border-bottom: 1px solid rgba(255,255,255,0.07) !important;
          }
          .brix-agent-scroll { max-height: 46vh; }
          .brix-wb { order: 2; max-height: 58vh !important; }
          .brix-persona-cap { display: none; }
          .brix-note { display: none; }
        }
        @media (max-width: 520px) {
          .brix-options { flex-direction: column; }
          .brix-type-chip { display: none; }
        }
      `}</style>
    </div>
  );
}
