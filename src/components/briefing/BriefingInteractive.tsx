import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp, Check, CheckCheck, Download, FileDown, Lock, RefreshCw,
} from 'lucide-react';
import StageFrame from '../StageFrame';
import DeckSlide from './DeckSlide';
import DeckBuddyLogo, { DeckBuddyMark } from './DeckBuddyLogo';
import { DECISION, GEN_STEPS, PERSONAS, INTERACTIVE_OUTLINES, BRIX_BODY_H } from './briefingData';
import type { Persona, BriefQuestion, OutlineRow } from './briefingData';
import { downloadPptx } from './makePptx';

/**
 * DeckBuddy, a working deck editor:
 *   LEFT   · page list: pages appear as the draft is written, each with status
 *   CENTER · the page itself: the brief before drafting, then the slide, its
 *            layout candidates and the human confirmation, then export
 *   RIGHT  · assistant: asks for the missing brief one question at a time
 * The same component renders the case-page poster (`poster`): the finished
 * state, inert, so the facade swap lands on identical geometry.
 */

const L = {
  bar: '#FFFFFF',
  rail: '#F7F7F4',
  canvas: '#ECECE7',
  panel: '#FFFFFF',
  line: '#E3E3DE',
  lineStrong: '#CFCFC9',
  t1: '#1D211F',
  t2: '#59605C',
  t3: '#71776F',
  brand: '#147B58',
  brandTint: '#EAF3EE',
  brandLine: '#9FCDB7',
  brandText: '#0F6247',
  amber: '#9A5B07',
  amberTint: '#FBF1E1',
  track: '#EDEDE9',
  user: '#F2F2EE',
};
const UI = `'Geist', 'Noto Sans SC', 'PingFang SC', sans-serif`;
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const TOTAL_PAGES = 18;
const BAR_H = 45;

/* ---------- small parts ---------- */

function Btn({
  children, onClick, disabled, kind = 'primary', small,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  kind?: 'primary' | 'secondary';
  small?: boolean;
}) {
  const primary = kind === 'primary';
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="dbx-btn"
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap',
        fontFamily: UI, fontSize: small ? 11.5 : 12.5, fontWeight: 600,
        height: small ? 28 : 32, padding: small ? '0 11px' : '0 14px',
        borderRadius: 6,
        color: disabled ? L.t3 : primary ? '#FFFFFF' : L.t1,
        background: disabled ? L.track : primary ? L.brand : '#FFFFFF',
        border: `1px solid ${disabled ? L.track : primary ? L.brand : L.lineStrong}`,
        cursor: disabled ? 'default' : 'pointer',
        transition: `background-color 0.2s ${EASE}, color 0.2s ${EASE}, border-color 0.2s ${EASE}`,
      }}
    >
      {children}
    </button>
  );
}

function Status({ tone, children }: { tone: 'muted' | 'amber' | 'green'; children: React.ReactNode }) {
  const c = tone === 'amber' ? L.amber : tone === 'green' ? L.brandText : L.t3;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: c, whiteSpace: 'nowrap' }}>
      {tone === 'green' ? <Check size={11} strokeWidth={2.4} /> : (
        <span style={{ width: 6, height: 6, borderRadius: 3, background: tone === 'amber' ? '#D99A2B' : L.lineStrong }} />
      )}
      {children}
    </span>
  );
}

function Spinner({ size = 11 }: { size?: number }) {
  return (
    <span
      style={{
        width: size, height: size, borderRadius: size, flexShrink: 0, boxSizing: 'border-box',
        border: `1.5px solid ${L.brand}`, borderTopColor: 'transparent',
        animation: 'dbx-spin 0.8s linear infinite', display: 'inline-block',
      }}
    />
  );
}

/* generic page thumbnail — title bar, two text lines, a chart block */
function GenericThumb({ seed }: { seed: number }) {
  const bars = [[40, 64, 52], [70, 46, 58], [36, 58, 72], [62, 40, 50]][seed % 4];
  return (
    <svg viewBox="0 0 160 90" width="100%" style={{ display: 'block' }} aria-hidden="true">
      <rect width="160" height="90" fill="#FFFFFF" />
      <rect x="10" y="9" width="104" height="6" fill="#2A2F2C" />
      <rect x="10" y="19" width="70" height="6" fill="#2A2F2C" />
      <rect x="10" y="30" width="140" height="0.8" fill="#2A2F2C" />
      <rect x="10" y="40" width="54" height="3" fill="#C9CDCA" />
      <rect x="10" y="48" width="48" height="3" fill="#C9CDCA" />
      <rect x="10" y="56" width="52" height="3" fill="#C9CDCA" />
      {bars.map((h, i) => (
        <rect key={i} x={86 + i * 20} y={78 - h * 0.5} width="12" height={h * 0.5} fill={i === 2 ? '#147B58' : '#9CCBB6'} />
      ))}
      <rect x="10" y="83" width="60" height="1.6" fill="#E3E6E4" />
    </svg>
  );
}

function Msg({ children, still }: { children: React.ReactNode; still?: boolean }) {
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', animation: still ? undefined : `dbx-in 0.35s ${EASE} both` }}>
      <span style={{ paddingTop: 1 }}><DeckBuddyMark size={16} /></span>
      <div style={{ fontSize: 12.5, color: L.t1, lineHeight: 1.6, minWidth: 0 }}>{children}</div>
    </div>
  );
}

function You({ children, still }: { children: React.ReactNode; still?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', animation: still ? undefined : `dbx-in 0.35s ${EASE} both` }}>
      <div style={{ maxWidth: '88%', background: L.user, borderRadius: 8, padding: '7px 11px', fontSize: 12.5, color: L.t1, lineHeight: 1.55 }}>{children}</div>
    </div>
  );
}

/* ---------- export deck content ---------- */

function deckFor(persona: Persona, outline: OutlineRow[], chosen: 'A' | 'B' | null) {
  const slides = [
    { title: persona.docName, subtitle: persona.request, bullets: [], footer: '讨论稿' },
    ...outline.map((r) => ({
      title: r.title,
      bullets: [r.note, `来源：${r.src}`, r.flagship ? '已人工确认' : 'AI 草稿，待复核'],
    })),
    {
      title: '第 03 页版式确认记录',
      bullets: [
        `采用版式：${chosen === 'B' ? `B，${DECISION.optionB}` : `A，${DECISION.optionA}`}`,
        DECISION.checked,
        `本页素材：${DECISION.sources.join('、')}`,
      ],
    },
  ];
  return { docTitle: persona.docName, slides };
}

/* ---------- main ---------- */

export default function BriefingInteractive({ poster = false }: { poster?: boolean }) {
  const initial = PERSONAS[1];
  const allFirst = Object.fromEntries(initial.questions.map((q) => [q.id, q.options[0]]));
  const [persona, setPersona] = useState<Persona>(initial);
  const [answers, setAnswers] = useState<Record<string, string>>(poster ? allFirst : {});
  const [visibleQ, setVisibleQ] = useState(poster ? initial.questions.length : 0);
  const [bridgeShown, setBridgeShown] = useState(poster ? initial.questions.length : 0);
  const [introShown, setIntroShown] = useState(poster);
  const [typing, setTyping] = useState(false);
  const [stage, setStage] = useState(poster ? 3 : 0); // 0 brief · 1 drafting · 2 confirm · 3 export
  const [genStep, setGenStep] = useState(poster ? GEN_STEPS.length : 0);
  const [rowsShown, setRowsShown] = useState(poster ? 4 : 0);
  const [genPages, setGenPages] = useState(poster ? TOTAL_PAGES : 0);
  const [chosen, setChosen] = useState<'A' | 'B' | null>(poster ? 'A' : null);
  const [stamped, setStamped] = useState(poster);
  const [exporting, setExporting] = useState<'idle' | 'running' | 'done'>('idle');
  const [exportPages, setExportPages] = useState(0);
  const [exported, setExported] = useState(false);
  const [fileKb, setFileKb] = useState<number | null>(null);
  const chatRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)); }, []);
  useEffect(() => {
    chatRef.current?.scrollTo({ top: 99999, behavior: poster ? 'auto' : 'smooth' });
  }, [poster, answers, visibleQ, bridgeShown, introShown, typing, stage, genStep, stamped, exporting, exported]);

  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };

  const kickOff = () => {
    if (poster) return;
    later(() => setTyping(true), 60);
    later(() => { setIntroShown(true); setTyping(true); }, 700);
    later(() => { setVisibleQ(1); setTyping(false); }, 1300);
  };

  const switchPersona = (p: Persona) => {
    timers.current.forEach((t) => window.clearTimeout(t));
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
    kickOff();
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(kickOff, []);

  const answeredCount = persona.questions.filter((q) => answers[q.id]).length;
  const allAnswered = answeredCount === persona.questions.length;

  const pick = (q: BriefQuestion, option: string) => {
    if (stage !== 0 || poster) return;
    const isRePick = Boolean(answers[q.id]);
    setAnswers((a) => ({ ...a, [q.id]: option }));
    if (isRePick) return;
    const k = persona.questions.findIndex((x) => x.id === q.id);
    later(() => setTyping(true), 300);
    later(() => setBridgeShown(k + 1), 900);
    if (k + 1 < persona.questions.length) later(() => { setVisibleQ(k + 2); setTyping(false); }, 1500);
    else later(() => setTyping(false), 1150);
  };

  const outline = INTERACTIVE_OUTLINES[persona.id];
  const flag = outline.find((r) => r.flagship) ?? outline[2];

  const startGeneration = () => {
    if (!allAnswered || stage > 0) return;
    setStage(1);
    for (let i = 1; i <= TOTAL_PAGES; i++) later(() => setGenPages(i), 120 + i * 90);
    GEN_STEPS.forEach((_, i) => later(() => setGenStep(i + 1), 600 + i * 620));
    outline.forEach((_, i) => later(() => setRowsShown(i + 1), 500 + i * 460));
    later(() => setStage(2), 500 + outline.length * 460 + 380);
  };

  const confirmLayout = () => {
    if (!chosen) return;
    setStamped(true);
    later(() => setStage(3), 500);
  };

  const runExport = () => {
    if (exporting !== 'idle') return;
    setExporting('running');
    setExportPages(0);
    if (!persona.fileName) {
      later(() => { setExporting('done'); setExported(true); }, 1400);
      return;
    }
    for (let i = 1; i <= TOTAL_PAGES; i++) later(() => setExportPages(i), 80 + i * 70);
    later(() => setExporting('done'), 80 + TOTAL_PAGES * 70 + 240);
  };

  const saveFile = () => {
    const { docTitle, slides } = deckFor(persona, outline, chosen);
    const kb = downloadPptx(persona.fileName!, docTitle, slides);
    setFileKb(kb);
    setExported(true);
  };

  const assistantStatus =
    stage === 0 ? (allAnswered ? 'Brief 已完整' : `还需确认 ${persona.questions.length - answeredCount} 项`)
    : stage === 1 ? '正在起草'
    : stage === 2 ? `等待确认第 ${flag.no} 页`
    : exported ? '已完成' : '可以导出';

  const preview: 'A' | 'B' = chosen ?? 'A';

  /* ===================== top bar ===================== */
  const topBar = (
    <div
      className="dbx-bar"
      style={{
        display: 'flex', alignItems: 'center', gap: 12, height: BAR_H, boxSizing: 'border-box',
        padding: '0 16px', background: L.bar, borderBottom: `1px solid ${L.line}`,
      }}
    >
      <DeckBuddyLogo variant="light" size={12.5} />
      <span className="dbx-doc" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minWidth: 0, paddingLeft: 12, borderLeft: `1px solid ${L.line}`, height: 20 }}>
        <span style={{ fontSize: 12.5, fontWeight: 600, color: L.t1, whiteSpace: 'nowrap' }}>{persona.docName}</span>
        <span className="dbx-saved" style={{ fontSize: 11, color: L.t3, whiteSpace: 'nowrap' }}>
          {stage === 0 ? '新建' : 'v3，已自动保存'}
        </span>
      </span>
      <div
        className="brix-persona-zone"
        aria-hidden={poster || undefined}
        style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, pointerEvents: poster ? 'none' : undefined }}
      >
        <span className="brix-persona-cap" style={{ fontSize: 11, color: L.t3, whiteSpace: 'nowrap' }}>角色</span>
        <div style={{ display: 'flex', gap: 2, background: L.track, borderRadius: 7, padding: 2 }}>
          {PERSONAS.map((p) => {
            const on = persona.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={poster ? undefined : () => switchPersona(p)}
                tabIndex={poster ? -1 : undefined}
                style={{
                  fontFamily: UI, fontSize: 11.5, fontWeight: on ? 600 : 500,
                  color: on ? L.t1 : L.t2, background: on ? '#FFFFFF' : 'transparent',
                  border: 'none', borderRadius: 5, height: 24, padding: '0 11px',
                  boxShadow: on ? '0 0 0 1px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.08)' : 'none',
                  cursor: poster ? 'default' : 'pointer', whiteSpace: 'nowrap',
                  transition: `background-color 0.2s ${EASE}, color 0.2s ${EASE}`,
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  /* ===================== page rail ===================== */
  const pageStatus = (r: OutlineRow) => {
    if (r.flagship) return stamped ? <Status tone="green">已确认</Status> : <Status tone="amber">待确认</Status>;
    return <Status tone="muted">AI 草稿</Status>;
  };
  const rail = (
    <div className="dbx-rail" style={{ width: 200, flexShrink: 0, background: L.rail, borderRight: `1px solid ${L.line}`, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, padding: '14px 14px 10px' }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: L.t1 }}>{stage === 0 ? '页面' : persona.outlineTitle}</span>
        <span style={{ fontSize: 11, color: L.t3, fontVariantNumeric: 'tabular-nums' }}>{stage === 0 ? '' : stage === 1 ? `${genPages} / ${TOTAL_PAGES}` : `${TOTAL_PAGES} 页`}</span>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', padding: '0 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {stage === 0 && (
          <div style={{ padding: '6px 6px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', opacity: 0.7 }}>
                <span style={{ width: 64, height: 36, borderRadius: 3, border: `1px dashed ${L.lineStrong}`, flexShrink: 0 }} />
                <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <span style={{ height: 6, width: '80%', borderRadius: 3, background: L.track }} />
                  <span style={{ height: 6, width: '50%', borderRadius: 3, background: L.track }} />
                </span>
              </div>
            ))}
            <span style={{ fontSize: 11, color: L.t3, lineHeight: 1.6, marginTop: 4 }}>Brief 确认后，页面会在这里逐页生成</span>
          </div>
        )}
        {stage >= 1 && outline.slice(0, rowsShown).map((r, i) => {
          const active = r.flagship && stage >= 2;
          return (
            <div
              key={r.no}
              style={{
                display: 'flex', gap: 8, alignItems: 'flex-start', padding: 6, borderRadius: 6,
                background: active ? '#FFFFFF' : 'transparent',
                boxShadow: active ? `0 0 0 1px ${L.line}, 0 1px 2px rgba(0,0,0,0.04)` : 'none',
                animation: poster ? undefined : `dbx-in 0.4s ${EASE} both`,
              }}
            >
              <span style={{ fontSize: 10.5, color: L.t3, width: 14, paddingTop: 2, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>{Number(r.no)}</span>
              <span style={{ width: 64, flexShrink: 0, borderRadius: 2, overflow: 'hidden', boxShadow: active ? `0 0 0 1.5px ${L.brand}` : `0 0 0 1px ${L.line}` }}>
                {r.flagship ? <DeckSlide variant={preview} /> : <GenericThumb seed={i} />}
              </span>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                <span style={{ fontSize: 11.5, color: L.t1, fontWeight: active ? 600 : 500, lineHeight: 1.35 }}>{r.title}</span>
                {pageStatus(r)}
              </span>
            </div>
          );
        })}
        {stage === 1 && rowsShown < outline.length && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: 6, fontSize: 11, color: L.t2 }}>
            <Spinner /> 正在生成…
          </div>
        )}
        {stage >= 2 && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '8px 6px', fontSize: 11, color: L.t3, borderTop: `1px solid ${L.line}`, marginTop: 4 }}>
            <span style={{ width: 14 }} />
            第 5—18 页：支撑材料
          </div>
        )}
      </div>
    </div>
  );

  /* ===================== center ===================== */
  const briefSheet = (
    <div style={{ width: 500, background: '#FFFFFF', borderRadius: 8, boxShadow: `0 0 0 1px ${L.line}, 0 2px 8px rgba(0,0,0,0.05)`, padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontSize: 15, fontWeight: 700, color: L.t1 }}>Brief</span>
        <span style={{ marginLeft: 'auto', fontSize: 11, color: L.t3, fontVariantNumeric: 'tabular-nums' }}>{answeredCount} / {persona.questions.length} 已确认</span>
      </div>
      <div>
        <div style={{ fontSize: 11, color: L.t3, marginBottom: 4 }}>需求</div>
        <div style={{ fontSize: 13, color: L.t1, lineHeight: 1.6 }}>{persona.request}</div>
      </div>
      <div style={{ borderTop: `1px solid ${L.line}` }}>
        {persona.questions.map((q) => {
          const a = answers[q.id];
          return (
            <div key={q.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderBottom: `1px solid ${L.line}` }}>
              <span style={{ width: 72, fontSize: 12, color: L.t2, flexShrink: 0 }}>{q.label}</span>
              {a ? (
                <span style={{ fontSize: 12.5, color: L.t1, fontWeight: 500, animation: `dbx-in 0.35s ${EASE} both` }}>{a}</span>
              ) : (
                <span style={{ fontSize: 12, color: L.t3 }}>待确认</span>
              )}
              {a && <Check size={13} color={L.brand} strokeWidth={2.4} style={{ marginLeft: 'auto' }} />}
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Btn onClick={startGeneration} disabled={!allAnswered}>{persona.confirmCta}</Btn>
        {!allAnswered && <span style={{ fontSize: 11, color: L.t3 }}>在右侧回答问题，Brief 会自动补全</span>}
      </div>
    </div>
  );

  const drafting = (
    <div style={{ width: 500, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ position: 'relative', aspectRatio: '16 / 9', background: '#FFFFFF', borderRadius: 3, boxShadow: `0 0 0 1px ${L.line}, 0 2px 10px rgba(0,0,0,0.06)`, overflow: 'hidden', padding: '7% 6%' }}>
        {[72, 48, 0, 36, 30, 34].map((w, i) => (
          w === 0 ? <div key={i} style={{ height: 1, background: L.line, margin: '12px 0 16px' }} /> : (
            <div key={i} className="dbx-shimmer" style={{ height: i < 2 ? 12 : 8, width: `${w}%`, borderRadius: 3, marginBottom: i < 2 ? 8 : 10 }} />
          )
        ))}
        <div className="dbx-shimmer" style={{ position: 'absolute', right: '6%', bottom: '14%', width: '44%', height: '40%', borderRadius: 3 }} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 12, color: L.t1, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>正在生成第 {Math.max(1, genPages)} / {TOTAL_PAGES} 页</span>
        <span style={{ flex: 1, height: 3, borderRadius: 2, background: L.track, overflow: 'hidden' }}>
          <span style={{ display: 'block', height: 3, width: `${(genPages / TOTAL_PAGES) * 100}%`, background: L.brand, transition: 'width 0.15s linear' }} />
        </span>
      </div>
    </div>
  );

  const candidates = (
    <div className="dbx-cands" style={{ width: 568, display: 'flex', alignItems: 'stretch', gap: 10 }}>
      {(['A', 'B'] as const).map((k) => {
        const on = chosen === k;
        const dim = stamped && !on;
        return (
          <button
            key={k}
            type="button"
            onClick={() => { if (!stamped && !poster) setChosen(k); }}
            tabIndex={poster ? -1 : undefined}
            style={{
              flex: 1, display: 'flex', gap: 10, alignItems: 'center', textAlign: 'left',
              padding: 8, borderRadius: 8, fontFamily: UI,
              background: on ? L.brandTint : '#FFFFFF',
              border: `1px solid ${on ? L.brandLine : L.line}`,
              opacity: dim ? 0.55 : 1,
              cursor: stamped || poster ? 'default' : 'pointer',
              transition: `background-color 0.2s ${EASE}, border-color 0.2s ${EASE}, opacity 0.2s ${EASE}`,
            }}
          >
            <span style={{ width: 92, flexShrink: 0, borderRadius: 2, overflow: 'hidden', boxShadow: `0 0 0 1px ${L.line}` }}>
              <DeckSlide variant={k} />
            </span>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 12, height: 12, borderRadius: 6, boxSizing: 'border-box', flexShrink: 0, border: on ? `4px solid ${L.brand}` : `1.5px solid ${L.lineStrong}`, background: '#FFFFFF' }} />
                <span style={{ fontSize: 12, fontWeight: 600, color: L.t1 }}>版式 {k}：{k === 'A' ? DECISION.optionA : DECISION.optionB}</span>
              </span>
              <span style={{ fontSize: 11, color: L.t2, lineHeight: 1.45, paddingLeft: 18 }}>{k === 'A' ? DECISION.reasonA : DECISION.reasonB}</span>
            </span>
          </button>
        );
      })}
    </div>
  );

  const pageView = (
    <div style={{ width: 568, display: 'flex', flexDirection: 'column', gap: 14, animation: poster ? undefined : `dbx-in 0.4s ${EASE} both` }}>
      <div style={{ borderRadius: 2, overflow: 'hidden', boxShadow: `0 0 0 1px ${L.line}, 0 2px 10px rgba(0,0,0,0.07)` }}>
        <DeckSlide variant={preview} />
      </div>
      {candidates}
    </div>
  );

  const toolbar = (
    <div className="dbx-tool" style={{ height: 44, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px', borderBottom: `1px solid ${L.line}`, background: '#FAFAF8' }}>
      {stage >= 2 ? (
        <>
          <span style={{ fontSize: 12, color: L.t3, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', flexShrink: 0 }}>第 {flag.no} 页</span>
          <span style={{ fontSize: 12.5, fontWeight: 600, color: L.t1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{flag.title}</span>
          <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
            {stamped ? <Status tone="green">已确认，{DECISION.checked}</Status> : (
              <>
                <span className="dbx-src" style={{ fontSize: 11, color: L.t2, whiteSpace: 'nowrap' }}>{persona.decisionLine}</span>
                <Btn small onClick={confirmLayout} disabled={!chosen || poster}>{chosen ? `应用版式 ${chosen}` : '选择版式'}</Btn>
              </>
            )}
          </span>
        </>
      ) : (
        <span style={{ fontSize: 12.5, fontWeight: 600, color: L.t1 }}>{stage === 0 ? 'Brief' : '起草中'}</span>
      )}
    </div>
  );

  const exportBar = (
    <div className="dbx-export" style={{ height: 52, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px', borderTop: `1px solid ${L.line}`, background: '#FFFFFF' }}>
      {stage < 3 ? (
        <>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: L.t3 }}>
            <Lock size={12} /> {stage < 2 ? '生成完成并确认关键页后可导出' : `确认第 ${flag.no} 页后可导出`}
          </span>
          <span style={{ marginLeft: 'auto' }}><Btn disabled>{persona.exportCta}</Btn></span>
        </>
      ) : exporting === 'idle' ? (
        <>
          <span style={{ fontSize: 12, color: L.t1 }}>{persona.exportLine}</span>
          <span style={{ marginLeft: 'auto' }}><Btn onClick={poster ? undefined : runExport}>{persona.exportCta} <Download size={13} /></Btn></span>
        </>
      ) : exporting === 'running' ? (
        <>
          <span style={{ fontSize: 12, color: L.t1, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
            {persona.fileName ? `正在导出第 ${exportPages} / ${TOTAL_PAGES} 页` : '正在同步至项目共享盘'}
          </span>
          <span style={{ flex: 1, height: 3, borderRadius: 2, background: L.track, overflow: 'hidden' }}>
            <span style={{ display: 'block', height: 3, width: persona.fileName ? `${(exportPages / TOTAL_PAGES) * 100}%` : '60%', background: L.brand, transition: 'width 0.12s linear' }} />
          </span>
        </>
      ) : persona.fileName ? (
        <>
          <span style={{ width: 28, height: 28, borderRadius: 6, background: L.brandTint, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <FileDown size={14} color={L.brand} />
          </span>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 0 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: L.t1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{persona.fileName}</span>
            <span style={{ fontSize: 10.5, color: L.t3 }}>{exported ? `已保存，${fileKb ?? '—'} KB` : `PPTX，${TOTAL_PAGES} 页`}</span>
          </span>
          <span style={{ marginLeft: 'auto' }}>
            <Btn kind={exported ? 'secondary' : 'primary'} onClick={saveFile}>
              {exported ? (<><RefreshCw size={12} /> 再次下载</>) : (<><Download size={13} /> 保存到本地</>)}
            </Btn>
          </span>
        </>
      ) : (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: L.brandText }}>
          <CheckCheck size={14} /> {persona.exportDone}
        </span>
      )}
    </div>
  );

  const center = (
    <div className="dbx-center" style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', background: L.canvas }}>
      {toolbar}
      <div className="dbx-stage" style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '22px 16px 16px', overflow: 'hidden' }}>
        {stage === 0 ? briefSheet : stage === 1 ? drafting : pageView}
      </div>
      {exportBar}
    </div>
  );

  /* ===================== assistant ===================== */
  const assistant = (
    <div className="dbx-assist" style={{ width: 300, flexShrink: 0, background: L.panel, borderLeft: `1px solid ${L.line}`, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ height: 44, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8, padding: '0 14px', borderBottom: `1px solid ${L.line}` }}>
        <span style={{ fontSize: 12.5, fontWeight: 600, color: L.t1 }}>助手</span>
        <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, color: stage === 2 ? L.amber : L.t3 }}>
          {(stage === 1 || exporting === 'running') && <Spinner size={10} />}
          {assistantStatus}
        </span>
      </div>
      <div
        ref={chatRef}
        className="dbx-chat"
        data-lenis-prevent
        style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, padding: '14px 14px 10px' }}
      >
        <You still={poster}>{persona.request}</You>
        {introShown && <Msg still={poster}>{persona.askIntro}</Msg>}
        {persona.questions.slice(0, visibleQ).map((q, qi) => {
          const picked = answers[q.id];
          return (
            <div key={q.id} style={{ display: 'contents' }}>
              <div style={{ border: `1px solid ${L.line}`, borderRadius: 8, padding: 10, marginLeft: 24, display: 'flex', flexDirection: 'column', gap: 6, animation: poster ? undefined : `dbx-in 0.35s ${EASE} both` }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: L.t1 }}>{q.q}</span>
                {q.options.map((o) => {
                  const sel = picked === o;
                  return (
                    <button
                      key={o}
                      type="button"
                      onClick={() => pick(q, o)}
                      tabIndex={poster ? -1 : undefined}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left', width: '100%',
                        fontFamily: UI, fontSize: 12, color: L.t1, fontWeight: sel ? 600 : 400,
                        padding: '7px 9px', borderRadius: 6,
                        background: sel ? L.brandTint : '#FFFFFF',
                        border: `1px solid ${sel ? L.brandLine : L.line}`,
                        opacity: picked && !sel ? 0.6 : 1,
                        cursor: stage === 0 && !poster ? 'pointer' : 'default',
                        transition: `background-color 0.2s ${EASE}, border-color 0.2s ${EASE}`,
                      }}
                    >
                      <span style={{ width: 12, height: 12, borderRadius: 6, boxSizing: 'border-box', flexShrink: 0, border: sel ? `4px solid ${L.brand}` : `1.5px solid ${L.lineStrong}` }} />
                      {o}
                    </button>
                  );
                })}
              </div>
              {bridgeShown > qi && persona.bridges[qi] && <Msg still={poster}>{persona.bridges[qi]}</Msg>}
            </div>
          );
        })}
        {typing && (
          <div style={{ display: 'flex', gap: 4, paddingLeft: 26 }}>
            {[0, 1, 2].map((d) => (
              <span key={d} style={{ width: 5, height: 5, borderRadius: 3, background: L.t3, animation: `dbx-dot 1s ${0.15 * d}s ease-in-out infinite` }} />
            ))}
          </div>
        )}
        {allAnswered && bridgeShown >= persona.questions.length && !typing && stage === 0 && (
          <Msg still={poster}>
            Brief 已完整，可以开始。
            <div style={{ marginTop: 8 }}><Btn small onClick={startGeneration}>{persona.confirmCta}</Btn></div>
          </Msg>
        )}
        {stage >= 1 && (
          <Msg still={poster}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {GEN_STEPS.map((s, i) => {
                if (stage === 1 && genStep < i) return null;
                const done = genStep > i;
                return (
                  <span key={s} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12, color: done ? L.t2 : L.t1 }}>
                    {done ? <Check size={12} color={L.brand} strokeWidth={2.4} /> : <Spinner />}
                    {s}
                  </span>
                );
              })}
            </div>
          </Msg>
        )}
        {stage >= 2 && <Msg still={poster}>初稿共 {TOTAL_PAGES} 页。第 {flag.no} 页是决策页，我准备了两种版式，请选择后应用。</Msg>}
        {stamped && <Msg still={poster}>已按版式 {chosen} 更新第 {flag.no} 页，{DECISION.checked}。</Msg>}
        {exported && (
          <Msg still={poster}>{persona.fileName ? '文件已保存到下载目录，可用 PowerPoint 或 WPS 继续编辑。' : persona.exportDone}</Msg>
        )}
      </div>
      <div style={{ padding: '10px 12px 12px', borderTop: `1px solid ${L.line}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, border: `1px solid ${L.line}`, borderRadius: 8, padding: '7px 7px 7px 11px', background: '#FFFFFF' }}>
          <span style={{ flex: 1, fontSize: 12, color: L.t3 }}>补充说明或修改要求</span>
          <span aria-hidden="true" style={{ width: 24, height: 24, borderRadius: 6, background: L.track, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
            <ArrowUp size={13} color={L.t3} />
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <StageFrame fullWidth>
      <div
        style={{
          fontFamily: UI,
          background: L.canvas,
          borderRadius: 20,
          overflow: 'hidden',
          contain: 'layout style',
          border: `1px solid ${L.lineStrong}`,
          boxShadow: '0 4px 12px rgba(0,0,0,0.3), 0 28px 72px rgba(0,0,0,0.4)',
          lineHeight: 1.4,
        }}
      >
        {topBar}
        <div className="dbx-split" style={{ display: 'flex', height: BRIX_BODY_H }}>
          {rail}
          {center}
          {assistant}
        </div>
        <style>{`
          @keyframes dbx-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
          @keyframes dbx-spin { to { transform: rotate(360deg); } }
          @keyframes dbx-dot { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }
          @keyframes dbx-sheen { from { background-position: 200% 0; } to { background-position: -200% 0; } }
          .dbx-shimmer {
            background: linear-gradient(90deg, ${L.track}, #F6F6F3, ${L.track});
            background-size: 200% 100%;
            animation: dbx-sheen 1.6s linear infinite;
          }
          .dbx-btn:not(:disabled):hover { filter: brightness(0.94); }
          .dbx-chat { -webkit-overflow-scrolling: touch; }
          .brix-persona-zone { margin-right: 148px; }
          @media (max-width: 767px) {
            .dbx-saved, .brix-persona-cap, .dbx-src, .dbx-rail { display: none !important; }
            .dbx-bar { flex-wrap: wrap; height: auto !important; padding: 10px 14px !important; row-gap: 10px; }
            .brix-persona-zone { flex: 1 1 100%; margin: 0 !important; }
            .dbx-split { flex-direction: column; height: auto !important; }
            .dbx-assist { order: 1; width: auto !important; border-left: none !important; border-bottom: 1px solid ${L.line}; }
            .dbx-chat { max-height: 300px; }
            .dbx-center { order: 2; }
            .dbx-stage { padding: 14px 12px !important; }
            .dbx-stage > div { width: 100% !important; }
            .dbx-cands { flex-direction: column; width: 100% !important; }
          }
          @media (prefers-reduced-motion: reduce) {
            .dbx-shimmer { animation: none; }
          }
        `}</style>
      </div>
    </StageFrame>
  );
}
