import { useEffect, useRef, useState } from 'react';
import {
  Check, CheckCheck, Download, FileText, FileDown, Lock, Mic, RefreshCw, Sparkles, Table2,
} from 'lucide-react';
import { MiniSlide } from './BriefingBoard';
import DeckBuddyLogo from './DeckBuddyLogo';
import StageFrame from '../StageFrame';
import { B, FONT, DECISION, GEN_STEPS, HITL, PERSONAS, INTERACTIVE_OUTLINES } from './briefingData';
import type { Persona, BriefQuestion } from './briefingData';
import { downloadPptx } from './makePptx';

/**
 * Interactive DeckBuddy — Claude-artifacts style split pane:
 *   LEFT  · live workbench — the deliverable grows here: Brief card fills in
 *           as the user answers, outline rows stream in page by page, the
 *           flagship page's layout is chosen and stamped, export renders a
 *           real PPTX that lands in the visitor's downloads.
 *   RIGHT · agent pane — document status + the interview that drives the
 *           workbench: the AI asks one question at a time, acknowledges each
 *           answer, and narrates its drafting steps while the outline streams.
 * Three personas ride the same pipeline at three depths of ask.
 */

const EASE_EXPO = 'cubic-bezier(0.22, 1, 0.36, 1)';

const SH_CARD = '0 1px 2px rgba(0,0,0,0.22), 0 5px 14px rgba(0,0,0,0.18)';

const TOTAL_PAGES = 18;

const fmtTime = (t: number) => {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/* ---------- chat bubble ---------- */

function Bubble({
  role, time, children,
}: {
  role: 'user' | 'ai';
  time?: string;
  children: React.ReactNode;
}) {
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
          display: 'flex', alignItems: 'baseline', gap: 6,
        }}>
          <span>{isUser ? '我的输入' : '顾问批注'}</span>
          {time && <span style={{ fontFamily: FONT, fontSize: 8.5, fontWeight: 400, color: B.textLow, letterSpacing: '0.06em' }}>{time}</span>}
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------- AI typing indicator ---------- */

function Typing() {
  return (
    <div style={{ display: 'flex', animation: `brix-in 0.3s ${EASE_EXPO} both` }}>
      <div
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          background: B.bgCard, border: `1px solid ${B.borderSoft}`,
          borderLeft: `2px solid ${B.accent}66`, borderRadius: '8px 8px 8px 3px',
          padding: '10px 14px', boxShadow: SH_CARD,
        }}
      >
        {[0, 1, 2].map((d) => (
          <span
            key={d}
            style={{
              width: 5, height: 5, borderRadius: 3, background: B.accent,
              animation: `brix-typing 1.05s ${0.16 * d}s ease-in-out infinite`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

/* ---------- task status helpers ---------- */

function taskText(
  stage: number, missing: number, allAnswered: boolean, stamped: boolean,
  exporting: string, exported: boolean, persona: Persona,
) {
  if (stage === 0) return allAnswered ? 'Brief 已集齐 · 可以动笔' : `澄清 Brief · 还差 ${missing} 个确认`;
  if (stage === 1) return 'AI 正在起草初稿…';
  if (stage === 2) return stamped ? '关键页版式已确认' : '初稿已生成 · 等待人工确认';
  if (exporting === 'running') return persona.fileName ? '正在渲染导出文件…' : '正在同步至共享盘…';
  if (exporting === 'done' && !exported) return '文件已就绪 · 待保存';
  return exported ? persona.exportDone : '可以导出交付';
}

/* ---------- per-persona deck content for the real export ---------- */

function deckFor(persona: Persona, outline: { no: string; title: string; note: string; src: string; flagship?: boolean }[], chosen: 'A' | 'B' | null) {
  const docTitle = {
    associate: 'PL 框架页面 · 精修稿',
    consultant: '客户进展汇报 · 初稿',
    partner: '签单叙事 · 终版',
  }[persona.id];
  const slides = [
    {
      title: docTitle,
      subtitle: `「${persona.request}」`,
      bullets: [],
      footer: 'DeckBuddy 生成 · 模板 v3 · 全部页面可继续编辑',
    },
    ...outline.map((r) => ({
      title: r.title,
      bullets: [r.note, `素材来源：${r.src}`, r.flagship ? '高价值页面 · 已经人工确认' : 'AI 生成 · 待复核'],
    })),
    {
      title: '决策页 · 版式确认留痕',
      bullets: [
        `已选版式：${chosen === 'B' ? `B · ${DECISION.optionB}` : `A · ${DECISION.optionA}`}`,
        DECISION.checked,
        `本页素材：${DECISION.sources.join('、')}`,
      ],
    },
  ];
  return { docTitle, slides };
}

/* ---------- main ---------- */

export default function BriefingInteractive() {
  const [persona, setPersona] = useState<Persona>(PERSONAS[1]); // Consultant — the fullest path
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [visibleQ, setVisibleQ] = useState(0);      // question cards asked so far
  const [bridgeShown, setBridgeShown] = useState(0); // acknowledgement bubbles so far
  const [introShown, setIntroShown] = useState(false);
  const [typing, setTyping] = useState(false);
  const [stage, setStage] = useState(0); // 0 brief · 1 outline · 2 decision · 3 export
  const [genStep, setGenStep] = useState(0);   // narrated drafting steps
  const [rowsShown, setRowsShown] = useState(0); // outline rows streamed into the bench
  const [genPages, setGenPages] = useState(0);   // page counter while drafting
  const [chosen, setChosen] = useState<'A' | 'B' | null>(null);
  const [stamped, setStamped] = useState(false);
  const [exporting, setExporting] = useState<'idle' | 'running' | 'done'>('idle');
  const [exportPages, setExportPages] = useState(0);
  const [exported, setExported] = useState(false);
  const [fileKb, setFileKb] = useState<number | null>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const wbScrollRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  /* message-clock anchor — lazy initializer keeps render pure */
  const [t0, setT0] = useState(() => Date.now());

  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)); }, []);

  /* keep both panes pinned to their newest artifact / message */
  useEffect(() => {
    chatScrollRef.current?.scrollTo({ top: 99999, behavior: 'smooth' });
  }, [answers, visibleQ, bridgeShown, introShown, typing, stage, genStep, stamped, exporting, exported]);
  useEffect(() => {
    wbScrollRef.current?.scrollTo({ top: 99999, behavior: 'smooth' });
  }, [stage, rowsShown, stamped, exporting]);

  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };

  /* opening beat: typing → intro line → typing → first question.
     every step lands via a timer, so effects never set state synchronously */
  const kickOff = () => {
    later(() => setTyping(true), 60);
    later(() => { setIntroShown(true); }, 750);
    later(() => { setIntroShown(true); setTyping(true); }, 760);
    later(() => { setVisibleQ(1); setTyping(false); }, 1450);
  };

  const switchPersona = (p: Persona) => {
    timers.current.forEach((t) => window.clearTimeout(t)); // cancel in-flight stage transitions
    timers.current = [];
    setPersona(p);
    setAnswers({});
    setVisibleQ(0);
    setBridgeShown(0);
    setIntroShown(false);
    setTyping(false);
    setStage(0);
    setGenStep(0);
    setRowsShown(0);
    setGenPages(0);
    setChosen(null);
    setStamped(false);
    setExporting('idle');
    setExportPages(0);
    setExported(false);
    setFileKb(null);
    later(() => setT0(Date.now()), 0); // re-anchor the message clock off-render
    kickOff();
  };

  useEffect(kickOff, []);

  const answeredCount = persona.questions.filter((q) => answers[q.id]).length;
  const allAnswered = answeredCount === persona.questions.length;
  const missing = persona.questions.length - answeredCount;

  const pick = (q: BriefQuestion, option: string) => {
    if (stage !== 0) return;
    const isRePick = Boolean(answers[q.id]);
    setAnswers((a) => ({ ...a, [q.id]: option }));
    if (isRePick) return; // editing an earlier answer doesn't restart the interview
    const k = persona.questions.findIndex((x) => x.id === q.id);
    later(() => setTyping(true), 320);
    later(() => { setBridgeShown(k + 1); }, 950);
    if (k + 1 < persona.questions.length) {
      later(() => { setVisibleQ(k + 2); setTyping(false); }, 1650);
    } else {
      later(() => { setTyping(false); }, 1250);
    }
  };

  const outline = INTERACTIVE_OUTLINES[persona.id];
  const flagNo = outline.find((r) => r.flagship)?.no ?? '03';

  const startGeneration = () => {
    if (!allAnswered || stage > 0) return;
    setStage(1);
    setGenStep(0);
    setRowsShown(0);
    setGenPages(0);
    /* page counter sweeps 0 → 18 while the steps narrate */
    for (let i = 1; i <= TOTAL_PAGES; i++) later(() => setGenPages(i), 120 + i * 88);
    /* narrated steps + streaming outline rows keep roughly in sync */
    GEN_STEPS.forEach((_, i) => later(() => setGenStep(i + 1), 620 + i * 640));
    outline.forEach((_, i) => later(() => setRowsShown(i + 1), 520 + i * 470));
    later(() => setStage(2), 520 + outline.length * 470 + 420);
  };

  const confirmLayout = () => {
    if (!chosen) return;
    setStamped(true);
    later(() => setStage(3), 700);
  };

  const runExport = () => {
    if (exporting !== 'idle') return;
    setExporting('running');
    setExportPages(0);
    if (!persona.fileName) {
      /* associate — the deliverable syncs to the shared drive, no file */
      later(() => { setExporting('done'); setExported(true); }, 1500);
      return;
    }
    for (let i = 1; i <= TOTAL_PAGES; i++) later(() => setExportPages(i), 90 + i * 74);
    later(() => setExporting('done'), 90 + TOTAL_PAGES * 74 + 260);
  };

  const saveFile = () => {
    const { docTitle, slides } = deckFor(persona, outline, chosen);
    const kb = downloadPptx(persona.fileName!, docTitle, slides);
    setFileKb(kb);
    setExported(true);
  };

  /* progress bar + page counter in the document header */
  const progressPct =
    stage === 0 ? (answeredCount / persona.questions.length) * 14
    : stage === 1 ? 14 + (genPages / TOTAL_PAGES) * 56
    : stage === 2 ? (stamped ? 82 : 70)
    : exporting === 'done' || exported ? 100
    : exporting === 'running' ? 82 + (exportPages / TOTAL_PAGES) * 16
    : 86;
  const pagesText =
    stage === 0 ? `0 / ${TOTAL_PAGES} 页`
    : stage === 1 ? `${genPages} / ${TOTAL_PAGES} 页 · 起草中`
    : stage === 2 ? `${TOTAL_PAGES} / ${TOTAL_PAGES} 页 · 待确认`
    : `${TOTAL_PAGES} / ${TOTAL_PAGES} 页 · 全稿`;

  /* message clock — each bubble stamped one minute apart, anchored at mount */
  let msgSeq = 0;
  const nextTime = () => fmtTime(t0 + (msgSeq++) * 60000);

  return (
    <StageFrame>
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
        className="brix-bar"
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '12px 18px', borderBottom: `1px solid ${B.borderSoft}`,
          background: 'rgba(0,0,0,0.22)',
        }}
      >
        {['#E5484D', '#E8C35A', '#7BC47F'].map((c) => (
          <span key={c} style={{ width: 10, height: 10, borderRadius: 5, background: c, opacity: 0.85 }} />
        ))}
        <span className="brix-brand" style={{ marginLeft: 10, display: 'inline-flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap' }}>
          <DeckBuddyLogo variant="dark" size={11.5} />
          <span style={{ fontSize: 11, color: B.textMid, letterSpacing: '0.08em' }}>· 高管叙事工作台</span>
        </span>
        <div className="brix-persona-zone" style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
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

      <div className="brix-split" style={{ display: 'flex', height: 620 }}>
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
              <span style={{ fontSize: 10, color: B.textLow }}>对话里的每个确认，实时落到这张卡</span>
              <span
                style={{
                  marginLeft: 'auto', fontSize: 9.5, padding: '2px 9px', borderRadius: 6, whiteSpace: 'nowrap',
                  color: stage > 0 ? '#FFFFFF' : allAnswered ? B.accent : B.textLow,
                  background: stage > 0 ? B.green : allAnswered ? B.accentDim : 'rgba(255,255,255,0.06)',
                  border: `1px solid ${stage > 0 ? B.green : allAnswered ? B.accent + '55' : B.borderSoft}`,
                  transition: `all 0.35s ${EASE_EXPO}`,
                }}
              >
                {stage > 0 ? '已动笔' : allAnswered ? '已集齐' : `澄清中 ${answeredCount}/${persona.questions.length}`}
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

          {/* ---- skeleton placeholder — the bench is never a void ---- */}
          {stage === 0 && (
            <div
              style={{
                border: `1.5px dashed ${B.border}`,
                borderRadius: 12, padding: '18px 16px',
                display: 'flex', flexDirection: 'column', gap: 10,
                background: 'rgba(0,0,0,0.12)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 11, color: B.textLow }}>初稿区 · 待生成</span>
                <span style={{ marginLeft: 'auto', fontSize: 9.5, color: B.textLow, letterSpacing: '0.08em' }}>
                  {allAnswered ? 'Brief 已集齐——可以动笔了' : '确认 Brief 后，AI 在此逐页生成'}
                </span>
              </div>
              {[86, 64, 74].map((w, i) => (
                <div
                  key={i}
                  style={{
                    height: 12, width: `${w}%`, borderRadius: 6,
                    background: `linear-gradient(90deg, rgba(255,255,255,0.05), rgba(255,255,255,0.1), rgba(255,255,255,0.05))`,
                    backgroundSize: '200% 100%',
                    animation: `brix-shimmer 2.2s ${0.25 * i}s linear infinite`,
                  }}
                />
              ))}
            </div>
          )}

          {/* ---- outline card — rows stream in once the AI starts drafting ---- */}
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
                {stage === 1 && (
                  <span style={{ marginLeft: 'auto', fontSize: 9.5, color: B.accent, fontFamily: `'SFMono-Regular', 'Menlo', 'Consolas', monospace`, whiteSpace: 'nowrap' }}>
                    {genPages} / {TOTAL_PAGES} 页
                  </span>
                )}
              </div>
              {outline.slice(0, rowsShown).map((r) => (
                <div
                  key={r.no}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '10px 12px', borderRadius: 10,
                    background: r.flagship ? B.bgCardHover : 'rgba(0,0,0,0.2)',
                    border: `1px solid ${r.flagship ? B.accent + '44' : B.borderSoft}`,
                    boxShadow: r.flagship ? `inset 2px 0 0 ${B.accent}99` : 'none',
                    animation: `brix-row-in 0.5s ${EASE_EXPO} both`,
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
              {/* shimmer for rows still being drafted */}
              {stage === 1 && rowsShown < outline.length && (
                <div
                  style={{
                    height: 38, borderRadius: 10,
                    background: `linear-gradient(90deg, rgba(255,255,255,0.04), rgba(92,198,147,0.09), rgba(255,255,255,0.04))`,
                    backgroundSize: '200% 100%',
                    animation: 'brix-shimmer 1.4s linear infinite',
                    border: `1px solid ${B.borderSoft}`,
                  }}
                />
              )}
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
                      className="brix-press brix-opt"
                      style={{
                        flex: 1, position: 'relative', textAlign: 'left',
                        border: `1.5px solid ${active ? B.accent : B.borderSoft}`,
                        background: active ? B.accentDim : 'rgba(0,0,0,0.2)',
                        borderRadius: 10, padding: 6, cursor: stamped ? 'default' : 'pointer',
                        transition: `border-color 0.3s ${EASE_EXPO}, background-color 0.3s ${EASE_EXPO}`,
                      }}
                    >
                      <div className="brix-opt-zoom" style={{ transition: `transform 0.45s ${EASE_EXPO}` }}>
                        <MiniSlide variant={key} dimmed={chosen !== null && !active} />
                      </div>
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
                      <div className="brix-reason" style={{ fontSize: 9, color: B.textLow, lineHeight: 1.55, marginTop: 4, paddingLeft: 17 }}>
                        {key === 'A' ? DECISION.reasonA : DECISION.reasonB}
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
                display: 'flex', flexDirection: 'column', gap: 10,
                background: stage >= 3 ? B.accentDim : 'rgba(0,0,0,0.2)',
                border: `1px solid ${stage >= 3 ? B.accent + '55' : B.borderSoft}`,
                borderRadius: 12, padding: '12px 16px',
                boxShadow: SH_CARD,
                animation: `brix-in 0.5s ${EASE_EXPO} both`,
                transition: `background-color 0.35s ${EASE_EXPO}, border-color 0.35s ${EASE_EXPO}`,
              }}
            >
              {stage < 3 ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, color: B.textLow }}>
                  <Lock size={11} /> {HITL.exportLocked}
                </span>
              ) : (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 12, color: B.textHi }}>
                      {exported ? persona.exportDone
                        : exporting === 'running' ? (persona.fileName ? `正在渲染 · 第 ${exportPages} / ${TOTAL_PAGES} 页` : '正在同步至项目共享盘…')
                        : exporting === 'done' ? '渲染完成——文件已就绪'
                        : persona.exportLine}
                    </span>
                    {exporting === 'idle' && (
                      <button
                        onClick={runExport}
                        className="brix-press"
                        style={{
                          marginLeft: 'auto',
                          display: 'inline-flex', alignItems: 'center', gap: 6,
                          fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', fontFamily: FONT,
                          color: '#FFFFFF', background: B.green,
                          border: 'none', borderRadius: 10, padding: '8px 18px', cursor: 'pointer',
                        }}
                      >
                        {persona.exportCta} <Download size={13} />
                      </button>
                    )}
                  </div>

                  {/* render progress */}
                  {exporting === 'running' && persona.fileName && (
                    <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${(exportPages / TOTAL_PAGES) * 100}%`, height: 4, borderRadius: 2,
                          background: `linear-gradient(90deg, ${B.green}, ${B.accent})`,
                          transition: 'width 0.12s linear',
                        }}
                      />
                    </div>
                  )}
                  {exporting === 'running' && !persona.fileName && (
                    <div
                      style={{
                        height: 4, borderRadius: 2,
                        background: `linear-gradient(90deg, ${B.green}, ${B.accent}, ${B.green})`,
                        backgroundSize: '200% 100%',
                        animation: 'brix-shimmer 1.1s linear infinite',
                      }}
                    />
                  )}

                  {/* the finished file — a real download, not a toast */}
                  {exporting === 'done' && persona.fileName && (
                    <div
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
                        background: 'rgba(0,0,0,0.25)', border: `1px solid ${B.borderSoft}`,
                        borderRadius: 10, padding: '8px 12px',
                        animation: `brix-in 0.4s ${EASE_EXPO} both`,
                      }}
                    >
                      <span
                        style={{
                          width: 30, height: 30, borderRadius: 8, flexShrink: 0,
                          background: B.accentDim, border: `1px solid ${B.accent}44`,
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        }}
                      >
                        <FileDown size={14} color={B.accent} />
                      </span>
                      <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                        <span style={{ fontSize: 11.5, color: B.textHi, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {persona.fileName}
                        </span>
                        <span style={{ fontSize: 9, color: B.textLow }}>
                          {exported
                            ? `已保存到本地 · ${fileKb ?? '—'} KB · 18 页均可继续编辑`
                            : 'PPTX · 模板 v3 · 全部页面可继续编辑'}
                        </span>
                      </span>
                      <button
                        onClick={saveFile}
                        className="brix-press"
                        style={{
                          marginLeft: 'auto',
                          display: 'inline-flex', alignItems: 'center', gap: 6,
                          fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap', fontFamily: FONT,
                          color: exported ? B.accent : '#FFFFFF',
                          background: exported ? 'transparent' : B.green,
                          border: `1px solid ${exported ? B.accent + '66' : 'transparent'}`,
                          borderRadius: 9, padding: '7px 14px', cursor: 'pointer',
                          transition: `all 0.25s ${EASE_EXPO}`,
                        }}
                      >
                        {exported ? (<><RefreshCw size={12} /> 再次下载</>) : (<><Download size={12} /> 保存到本地</>)}
                      </button>
                    </div>
                  )}

                  {exported && !persona.fileName && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, color: B.accent }}>
                      <CheckCheck size={13} /> {persona.exportDone}
                    </span>
                  )}
                </>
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
                  {taskText(stage, missing, allAnswered, stamped, exporting, exported, persona)}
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
                  : exporting === 'running' ? { t: '导出中…', c: B.accent, bg: B.accentDim, pulse: true }
                  : exported ? { t: persona.fileName ? '已导出' : '已同步', c: '#FFFFFF', bg: B.green, pulse: false }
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
                    width: `${progressPct}%`,
                    height: 3, borderRadius: 2,
                    background: `linear-gradient(90deg, ${B.green}, ${B.accent})`,
                    transition: `width 0.5s ${EASE_EXPO}`,
                  }}
                />
              </div>
              <span style={{ fontSize: 9, color: B.textLow, fontFamily: `'SFMono-Regular', 'Menlo', 'Consolas', monospace`, whiteSpace: 'nowrap' }}>
                {pagesText}
              </span>
            </div>
          </div>

          {/* conversation — one question at a time, every answer acknowledged */}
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
            <Bubble role="user" time={nextTime()}>{persona.request}</Bubble>
            {introShown && <Bubble role="ai" time={nextTime()}>{persona.askIntro}</Bubble>}

            {persona.questions.slice(0, visibleQ).map((q, qi) => {
              const picked = answers[q.id];
              const isCurrent = qi === visibleQ - 1 && !picked;
              return (
                <div key={q.id} style={{ display: 'contents' }}>
                  <div
                    style={{
                      background: B.bgCard, border: `1px solid ${picked ? B.accent + '44' : B.borderSoft}`,
                      borderRadius: 12, padding: '10px 13px', boxShadow: SH_CARD,
                      display: 'flex', flexDirection: 'column', gap: 7,
                      animation: `brix-in 0.5s ${EASE_EXPO} both`,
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
                            onClick={() => pick(q, o)}
                            className="brix-press"
                            style={{
                              fontSize: 11, fontFamily: FONT, fontWeight: sel ? 600 : 400,
                              color: sel ? '#0B1210' : B.textMid,
                              background: sel ? B.accent : 'rgba(0,0,0,0.22)',
                              border: `1px solid ${sel ? B.accent : B.border}`,
                              borderRadius: 6, padding: '5px 13px',
                              cursor: stage === 0 ? 'pointer' : 'default',
                              letterSpacing: '0.03em',
                              opacity: isCurrent || picked ? 1 : 0.55,
                              transition: `color 0.22s ${EASE_EXPO}, background-color 0.22s ${EASE_EXPO}, border-color 0.22s ${EASE_EXPO}, opacity 0.3s ${EASE_EXPO}`,
                            }}
                          >
                            {o}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* the user's answer echoes in the stream, then the AI acknowledges */}
                  {picked && <Bubble role="user" time={nextTime()}>{picked}</Bubble>}
                  {bridgeShown > qi && persona.bridges[qi] && (
                    <Bubble role="ai" time={nextTime()}>{persona.bridges[qi]}</Bubble>
                  )}
                </div>
              );
            })}

            {typing && <Typing />}

            {/* brief assembled — the go cue */}
            {allAnswered && bridgeShown >= persona.questions.length && !typing && stage === 0 && (
              <Bubble role="ai" time={nextTime()}>
                Brief 已集齐——{persona.questions.length} 个关键确认全部到位，每一处都已落到 Brief 卡。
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

            {/* drafting — narrated as a checklist, synced with the streaming bench */}
            {stage >= 1 && (
              <Bubble role="ai" time={nextTime()}>
                开始起草——每一步都会落在左侧工作台：
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 7 }}>
                  {GEN_STEPS.map((s, i) => {
                    const done = genStep > i;
                    const active = stage === 1 && genStep === i;
                    if (stage === 1 && genStep < i) return null;
                    return (
                      <span
                        key={s}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 7,
                          fontSize: 11, color: done ? B.textMid : B.textHi,
                          animation: `brix-in 0.4s ${EASE_EXPO} both`,
                        }}
                      >
                        {done ? (
                          <Check size={11} color={B.accent} style={{ flexShrink: 0 }} />
                        ) : (
                          <span
                            style={{
                              width: 11, height: 11, borderRadius: 6, flexShrink: 0,
                              border: `1.5px solid ${B.accent}`, borderTopColor: 'transparent',
                              animation: 'brix-spin 0.8s linear infinite',
                              boxSizing: 'border-box',
                            }}
                          />
                        )}
                        <span style={{ opacity: active || done ? 1 : 0.6 }}>{s}</span>
                      </span>
                    );
                  })}
                </div>
              </Bubble>
            )}

            {/* draft ready → decision needed */}
            {stage >= 2 && !stamped && (
              <Bubble role="ai" time={nextTime()}>
                初稿已生成——共 {TOTAL_PAGES} 页，关键页都已落在工作台上。第 {flagNo} 页是高价值页，版式由你定：两版方案都附了推荐理由。
              </Bubble>
            )}
            {stamped && (
              <Bubble role="ai" time={nextTime()}>
                版式已应用，并盖章「{DECISION.stamped}」。{persona.exportLine}——导出已解锁。
              </Bubble>
            )}
            {exported && (
              <Bubble role="ai" time={nextTime()}>
                {persona.fileName
                  ? `${persona.fileName} 已保存到你的下载目录——用 PowerPoint 或 WPS 打开，每一页都能继续改。换一个角色（右上），可以体验同一管线的另一种交付深度。`
                  : `${persona.exportDone}。换一个角色（右上），可以体验同一管线的另一种交付深度。`}
              </Bubble>
            )}
          </div>

          {/* deck footer — no free input in a guided flow */}
          <div style={{
            padding: '9px 16px 10px', borderTop: `1px solid ${B.borderSoft}`,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
          }}>
            <div style={{ fontSize: 9, color: B.textLow, lineHeight: 1.7, letterSpacing: '0.06em' }}>
              AI 起草 · 人定稿——回答澄清问题，逐一确认关键页面<br />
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
        @keyframes brix-typing {
          0%, 100% { opacity: 0.25; transform: translateY(0); }
          40% { opacity: 1; transform: translateY(-3px); }
        }
        @keyframes brix-spin {
          to { transform: rotate(360deg); }
        }
        @keyframes brix-shimmer {
          from { background-position: 200% 0; }
          to { background-position: -200% 0; }
        }
        .brix-press {
          transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .brix-press:active {
          transform: scale(0.96);
          transition-duration: 0.07s;
        }
        /* hover zoom on layout candidates — inspect before you commit */
        .brix-opt:not(:disabled):hover .brix-opt-zoom { transform: scale(1.025); }
        /* no overscroll-behavior:contain — inner panes scroll while they can,
           then hand the gesture back to the page instead of trapping it */
        .brix-wb, .brix-agent-scroll { -webkit-overflow-scrolling: touch; }
        /* reserve clearance for the detail page's floating collapse pill
           (absolute, top:10 right:10, ~95px CN / ~135px EN) so the persona
           switch is never covered — applies at every width above 520 */
        .brix-persona-zone { margin-right: 148px; }
        @media (max-width: 767px) {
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
        @media (max-width: 767px) {
          /* !important: the brand span carries inline display:inline-flex,
             which otherwise beats this rule and pushes the persona switch
             clear out of the frame on narrow screens */
          .brix-brand { display: none !important; }
        }
        @media (max-width: 520px) {
          .brix-options { flex-direction: column; }
          .brix-type-chip { display: none; }
          .brix-reason { padding-left: 0 !important; }
          /* two-row bar — the persona switch takes row 2 so row 1's right
             side stays free for the floating collapse pill; margin-top
             pushes row 2 below the pill's ~41px-tall float zone */
          .brix-bar { flex-wrap: wrap; }
          .brix-persona-zone { flex: 1 1 100%; order: 2; margin-right: 0; margin-top: 24px; }
        }
      `}</style>
    </div>
    </StageFrame>
  );
}
