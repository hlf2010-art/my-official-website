import { useEffect, useMemo, useRef, useState } from 'react';
import { SendHorizonal, ChevronRight, Check, MousePointer2, Package, History, ScanSearch, ClipboardList, CalendarClock, Factory, GitCompareArrows, LockKeyhole, Sparkles, CircleAlert, RefreshCw, LayoutGrid, Wrench, Activity, Route, ArrowUpRight, ShieldCheck, Users } from 'lucide-react';
import { useIsMobile } from '../../hooks/useIsMobile';
import StageFrame from '../StageFrame';
import { C, FONT, card, ALERTS, STEPS, FLOWS, SUGGESTIONS, SHOWCASE, REJECT_REASON_CHIPS } from './copilotData';
import type { ChatMsg, RiskAlert } from './copilotData';

/* ---------- helpers ---------- */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/* Apple-like deceleration for UI transitions */
const EASE_EXPO = 'cubic-bezier(0.22, 1, 0.36, 1)';

/* simulated cursor — glides to 「去解決」 (left workbench, first alert row)
   then to 「採納建議」 (right agent pane, action chips), with clicks */
const CURSOR_KEYS = [
  { p: 0.3, x: 74, y: 92, o: 0 },
  { p: 0.345, x: 62, y: 72, o: 1 },
  { p: 0.4, x: 58, y: 55, o: 1 },
  { p: 0.43, x: 58, y: 55, o: 1 },
  { p: 0.48, x: 70, y: 80, o: 0 },
  { p: 0.9, x: 80, y: 94, o: 0 },
  { p: 0.935, x: 70, y: 84, o: 1 },
  { p: 0.952, x: 70, y: 84, o: 1 },
  { p: 0.964, x: 70, y: 84, o: 1 },
  { p: 0.99, x: 78, y: 68, o: 0 },
  { p: 1.01, x: 78, y: 68, o: 0 },
];

/* first-click target — measured from the real 「去解決」 button at runtime
   (percentages alone drift with layout); this is only the pre-measure fallback */
const SOLVE_FALLBACK = { x: 56, y: 36 };

function cursorAt(p: number, anchor?: { x: number; y: number } | null) {
  const tgt = anchor ?? SOLVE_FALLBACK;
  for (let i = 0; i < CURSOR_KEYS.length - 1; i++) {
    const a = CURSOR_KEYS[i];
    const b = CURSOR_KEYS[i + 1];
    /* click point on 「去解決」 tracks the measured button, not the keyframe */
    const ax = a.x === 58 && a.y === 55 ? tgt.x : a.x;
    const ay = a.x === 58 && a.y === 55 ? tgt.y : a.y;
    const bx = b.x === 58 && b.y === 55 ? tgt.x : b.x;
    const by = b.x === 58 && b.y === 55 ? tgt.y : b.y;
    if (p <= b.p) {
      const t = ease(clamp01((p - a.p) / (b.p - a.p)));
      return { x: lerp(ax, bx, t), y: lerp(ay, by, t), o: lerp(a.o, b.o, t) };
    }
  }
  return CURSOR_KEYS[CURSOR_KEYS.length - 1];
}

function levelColor(l: string) {
  return l === '高' ? C.danger : l === '中' ? C.warn : C.teal;
}

/* ---------- alert status strip ----------
   Full-width instrument read: compact ring + title + level chips, with a
   micro distribution bar along the bottom edge. Kept out of the alert grid
   so its height never gets stretched by the cards beside it. */
function StatusStrip({ progress }: { progress: number }) {
  const total = 18;
  const counts = [
    { v: 1, color: C.danger, label: '高風險' },
    { v: 5, color: C.warn, label: '中風險' },
    { v: 12, color: C.teal, label: '低風險' },
  ];
  const r = 54;
  const circ = 2 * Math.PI * r;
  let acc = 0;
  const shown = Math.round(total * ease(progress));
  return (
    <div
      className="copilot-status-strip"
      style={{
        position: 'relative', overflow: 'hidden',
        background: C.bgCard, border: `1px solid ${C.borderSoft}`, borderRadius: 12,
        padding: '12px 16px 16px',
        display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', rowGap: 10,
        boxShadow: '0 1px 2px rgba(0,0,0,0.22), 0 6px 16px rgba(0,0,0,0.16)',
      }}
    >
      <svg width={52} height={52} viewBox="0 0 140 140" style={{ flexShrink: 0 }}>
        <circle cx="70" cy="70" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="15" />
        {counts.map((s, i) => {
          const start = acc / total;
          acc += s.v;
          const len = (s.v / total) * circ * ease(progress);
          const offset = -start * circ;
          return (
            <circle
              key={i}
              cx="70" cy="70" r={r} fill="none"
              stroke={s.color} strokeWidth="15" strokeLinecap="round"
              strokeDasharray={`${Math.max(0, len - 3)} ${circ}`}
              strokeDashoffset={offset}
              transform="rotate(-90 70 70)"
            />
          );
        })}
        <text x="70" y="80" textAnchor="middle" fill={C.textHi} fontSize="36" fontWeight="600" fontFamily={FONT}>
          {shown}
        </text>
      </svg>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
        <span style={{ fontSize: 13, color: C.textHi, fontWeight: 600, whiteSpace: 'nowrap' }}>系統預警狀態中心</span>
        <span style={{ fontSize: 10.5, color: C.textLow, whiteSpace: 'nowrap' }}>2023-12-22 15:22 更新</span>
      </div>

      <div style={{ display: 'flex', gap: 8, marginLeft: 'auto', flexWrap: 'wrap' }}>
        {counts.map((s) => (
          <div
            key={s.label}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'rgba(0,0,0,0.26)', borderRadius: 8, padding: '7px 12px',
              opacity: seg(progress, 0.55, 0.95),
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: 3, background: s.color, flexShrink: 0 }} />
            <span style={{ fontSize: 10.5, color: C.textMid, fontFamily: FONT, whiteSpace: 'nowrap' }}>{s.label}</span>
            <span style={{ fontSize: 13.5, color: s.color, fontFamily: FONT, fontWeight: 600 }}>
              {Math.round(s.v * ease(progress))}
            </span>
          </div>
        ))}
      </div>

      {/* andon micro-bar — level mix readable at a glance along the edge */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, display: 'flex', gap: 2 }}>
        {counts.map((s) => (
          <span
            key={s.label}
            style={{ width: `${((s.v / total) * 100 * ease(progress)).toFixed(2)}%`, background: s.color, opacity: 0.85 }}
          />
        ))}
      </div>
    </div>
  );
}

/* ---------- alert queue header ---------- */

type LevelFilter = '全部' | '高' | '中' | '低';

const FILTER_CHIPS: { key: LevelFilter; color?: string }[] = [
  { key: '全部' },
  { key: '高', color: C.danger },
  { key: '中', color: C.warn },
  { key: '低', color: C.teal },
];

function QueueHead({
  opacity = 1, filter = '全部', onFilter, pending,
}: {
  opacity?: number;
  filter?: LevelFilter;
  onFilter?: (f: LevelFilter) => void;
  pending?: number; // live 「待處理」count; falls back to total alerts
}) {
  const counts: Record<LevelFilter, number> = {
    '全部': ALERTS.length,
    '高': ALERTS.filter((a) => a.level === '高').length,
    '中': ALERTS.filter((a) => a.level === '中').length,
    '低': ALERTS.filter((a) => a.level === '低').length,
  };
  return (
    <div
      className="copilot-queue-head"
      style={{
        display: 'flex', alignItems: 'center', gap: 10, rowGap: 8, flexWrap: 'wrap',
        opacity, padding: '0 2px', minWidth: 0,
      }}
    >
      <span
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 7, flexShrink: 0,
          fontFamily: "'SFMono-Regular', Menlo, Consolas, monospace",
          fontSize: 9.5, letterSpacing: '0.12em', color: C.warn, whiteSpace: 'nowrap',
        }}
      >
        <span style={{ width: 6, height: 6, background: C.warn, flexShrink: 0 }} />
        優先預警 · {pending ?? counts['全部']} 條待處理
      </span>

      {/* level filter — functional in the live demo, presentational in showcase */}
      <span
        style={{
          marginLeft: 'auto', display: 'inline-flex', gap: 2, flexShrink: 0,
          background: 'rgba(0,0,0,0.28)', border: `1px solid ${C.borderSoft}`,
          borderRadius: 8, padding: 2,
        }}
      >
        {FILTER_CHIPS.map((chip) => {
          const active = filter === chip.key;
          const tone = chip.color ?? C.textHi;
          const style: React.CSSProperties = {
            fontSize: 10.5, fontFamily: FONT, whiteSpace: 'nowrap',
            padding: '4px 10px', borderRadius: 6, border: 'none',
            color: active ? tone : C.textMid,
            background: active ? (chip.color ? `${chip.color}24` : 'rgba(255,255,255,0.10)') : 'transparent',
            fontWeight: active ? 600 : 400,
            cursor: onFilter ? 'pointer' : 'default',
            transition: `color 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}`,
          };
          const label = (
            <>
              {chip.key}
              <span style={{ marginLeft: 5, opacity: active ? 0.9 : 0.55 }}>{counts[chip.key]}</span>
            </>
          );
          return onFilter ? (
            <button
              key={chip.key}
              onClick={() => onFilter(chip.key)}
              style={style}
              onMouseEnter={(e) => { if (!active) e.currentTarget.style.color = C.textHi; }}
              onMouseLeave={(e) => { if (!active) e.currentTarget.style.color = C.textMid; }}
            >
              {label}
            </button>
          ) : (
            <span key={chip.key} style={style}>{label}</span>
          );
        })}
      </span>
    </div>
  );
}

/* ---------- alert list ----------
   The queue as scannable rows inside one container — level chip, issue,
   meta, action. No per-item charts: evidence belongs to the drill-down,
   not the queue. */

function AlertRow({
  alert, appear, interactive, solved = false, onSolve, spotlight = 0, className, actionRef,
}: {
  alert: RiskAlert; appear: number; interactive: boolean; solved?: boolean;
  onSolve?: (a: RiskAlert) => void; spotlight?: number; className?: string;
  /* lets the showcase measure the real 「去解決」 position for the cursor */
  actionRef?: React.Ref<HTMLButtonElement>;
}) {
  const [hover, setHover] = useState(false);
  const lc = levelColor(alert.level);
  const t = ease(appear);
  const sp = spotlight;
  return (
    <div
      className={className}
      onMouseEnter={() => interactive && setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '10px 14px',
        background: sp > 0.3 ? 'rgba(47,212,167,0.07)' : hover ? C.bgCardHover : 'transparent',
        boxShadow: sp > 0.05 ? `inset 2px 0 0 ${C.teal}` : 'none',
        opacity: t,
        transform: `translateY(${(1 - t) * 14}px)`,
        transition: `background 0.3s ${EASE_EXPO}, box-shadow 0.35s ${EASE_EXPO}`,
      }}
    >
      <span style={{
        width: 22, height: 22, borderRadius: 6, flexShrink: 0,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 11, fontWeight: 600, fontFamily: FONT,
        color: lc, background: `${lc}1F`, border: `1px solid ${lc}55`,
      }}>
        {alert.level}
      </span>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <span style={{
          fontSize: 12.5, color: C.textHi, fontFamily: FONT,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>
          {alert.issue}
        </span>
        <span style={{
          fontSize: 10.5, color: C.textLow, fontFamily: FONT,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>
          {alert.date}&nbsp;·&nbsp;{alert.kind}&nbsp;·&nbsp;上報人&nbsp;{alert.reporter}
        </span>
      </div>

      {solved && (
        <span style={{
          fontSize: 10, color: C.teal, background: C.tealDim, flexShrink: 0,
          padding: '2px 8px', borderRadius: 6, border: `1px solid ${C.teal}44`,
        }}>已處理</span>
      )}

      {/* 去解決 — gracefully bows out once the alert is handled:
          fades, drifts, then collapses so 已處理 takes the edge */}
      <span
        style={{
          display: 'inline-flex', overflow: 'hidden', flexShrink: 0,
          maxWidth: solved ? 0 : 120,
          opacity: solved ? 0 : 1,
          transform: solved ? 'translateX(8px)' : 'none',
          pointerEvents: solved ? 'none' : 'auto',
          transition: `max-width 0.5s ${EASE_EXPO}, opacity 0.4s ${EASE_EXPO}, transform 0.5s ${EASE_EXPO}`,
        }}
      >
        <button
          ref={actionRef}
          onClick={() => interactive && onSolve?.(alert)}
          style={{
            fontSize: 11, fontFamily: FONT, color: C.danger, flexShrink: 0,
            background: C.dangerDim, border: `1px solid ${C.danger}55`,
            borderRadius: 8, padding: '5px 14px', whiteSpace: 'nowrap',
            cursor: interactive ? 'pointer' : 'default',
            display: 'inline-flex', alignItems: 'center', gap: 4,
            transition: `transform 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}`,
            transform: hover ? 'translateX(2px)' : 'none',
            animation: sp > 0.4 ? 'copilot-pulse 0.9s ease-in-out infinite' : 'none',
          }}
        >
          去解決 <ChevronRight size={12} />
        </button>
      </span>
    </div>
  );
}

function AlertList({ children, opacity = 1 }: { children: React.ReactNode; opacity?: number }) {
  return (
    <div
      className="copilot-alert-list"
      style={{
        background: C.bgCard, border: `1px solid ${C.borderSoft}`, borderRadius: 12,
        overflow: 'hidden', opacity, minWidth: 0,
        boxShadow: '0 1px 2px rgba(0,0,0,0.22), 0 6px 16px rgba(0,0,0,0.16)',
      }}
    >
      {children}
    </div>
  );
}

/* ---------- chat message ---------- */

function MsgBubble({
  msg, onAction, pressed = false, stepsShown, caret = false, logNo, actionsGone = false,
}: {
  msg: ChatMsg; onAction?: (a: string) => void; pressed?: boolean; stepsShown?: number; caret?: boolean; logNo?: number;
  /* true once one of this bubble's action chips has been clicked */
  actionsGone?: boolean;
}) {
  const isUser = msg.role === 'user';
  return (
    <div style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start', animation: 'copilot-msg-in 0.45s cubic-bezier(0.22,1,0.36,1) both' }}>
      <div style={{
        maxWidth: '82%',
        background: isUser ? C.tealDim : C.bgCard,
        border: `1px solid ${isUser ? C.teal + '44' : C.borderSoft}`,
        borderLeft: isUser ? undefined : `2px solid ${C.teal}55`,
        borderRadius: isUser ? '9px 9px 3px 9px' : '9px 9px 9px 3px',
        padding: '7px 12px 7px',
      }}>
        <div style={{
          fontFamily: "'SFMono-Regular', Menlo, Consolas, monospace",
          fontSize: 8.5, letterSpacing: '0.14em', marginBottom: 3,
          color: isUser ? C.textLow : C.teal,
        }}>
          {isUser ? 'OPERATOR · 班長' : `COPILOT · LOG ${String(logNo ?? 0).padStart(2, '0')}`}
        </div>
        <div style={{ fontSize: 12.5, color: C.textHi, fontFamily: FONT, lineHeight: 1.5 }}>
          {msg.text}
          {caret && <span className="copilot-caret" style={{ color: C.teal, marginLeft: 1 }}>▍</span>}
        </div>
        {msg.steps && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6 }}>
            {msg.steps.slice(0, stepsShown ?? msg.steps.length).map((s) => (
              <div
                key={s}
                style={{
                  display: 'flex', alignItems: 'center', gap: 7,
                  animation: 'copilot-msg-in 0.45s cubic-bezier(0.22, 1, 0.36, 1) both',
                }}
              >
                <span style={{
                  width: 13, height: 13, borderRadius: 7, flexShrink: 0,
                  background: C.tealDim, border: `1px solid ${C.teal}66`,
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Check size={8} color={C.teal} />
                </span>
                <span style={{ fontSize: 11, color: C.textMid, fontFamily: FONT }}>{s}</span>
              </div>
            ))}
          </div>
        )}
        {msg.params && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6 }}>
            {msg.params.map((p) => (
              <div key={p.label} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                background: 'rgba(0,0,0,0.25)', borderRadius: 7, padding: '4px 9px',
              }}>
                <span style={{ fontSize: 11, color: C.textMid, fontFamily: FONT, minWidth: 64 }}>{p.label}</span>
                <span style={{ fontSize: 12, color: C.textLow, fontFamily: FONT, textDecoration: 'line-through' }}>{p.from}</span>
                <span style={{ fontSize: 12, color: C.teal, fontFamily: FONT }}>→</span>
                <span style={{ fontSize: 12.5, color: C.teal, fontFamily: FONT, fontWeight: 600 }}>{p.to}</span>
              </div>
            ))}
          </div>
        )}
        {msg.note && (
          <div style={{ fontSize: 11, color: C.textMid, fontFamily: FONT, lineHeight: 1.5, marginTop: 6, borderLeft: `2px solid ${C.warn}66`, paddingLeft: 10 }}>
            {msg.note}
          </div>
        )}
        {msg.impact && (
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 6,
            fontSize: 10.5, fontFamily: FONT, color: C.warn,
            background: C.warnDim, border: `1px solid ${C.warn}44`,
            borderRadius: 7, padding: '3px 9px',
          }}>
            <Package size={11} />
            影響批次&nbsp;{msg.impact.batch}&nbsp;·&nbsp;{msg.impact.scope}
          </div>
        )}
        {msg.record && (
          <div style={{
            marginTop: 6, background: 'rgba(0,0,0,0.28)',
            border: `1px solid ${C.teal}33`, borderRadius: 8, padding: '6px 10px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: C.teal, fontFamily: FONT, letterSpacing: '0.08em' }}>
              <History size={11} /> 決策留痕&nbsp;·&nbsp;{msg.record.id}
            </div>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 4, fontSize: 10.5, color: C.textMid, fontFamily: FONT }}>
              <span>決策人&nbsp;{msg.record.operator}</span>
              <span>時間&nbsp;{msg.record.time}</span>
              <span>影響批次&nbsp;{msg.record.batch}</span>
            </div>
          </div>
        )}
        {msg.actions && (onAction || pressed !== undefined) && (
          /* single-shot options: after a click the whole set fades and
             collapses out of the bubble — the decision is already history */
          <div
            className="copilot-msg-actions"
            style={{
              display: 'flex', gap: 8, flexWrap: 'wrap', overflow: 'hidden',
              marginTop: actionsGone ? 0 : 8,
              maxHeight: actionsGone ? 0 : 64,
              opacity: actionsGone ? 0 : 1,
              pointerEvents: actionsGone ? 'none' : 'auto',
              transition: `max-height 0.45s ${EASE_EXPO}, opacity 0.3s ${EASE_EXPO}, margin-top 0.45s ${EASE_EXPO}`,
            }}
          >
            {msg.actions.map((a, i) => (
              <button
                key={a}
                onClick={() => !actionsGone && onAction?.(a)}
                style={{
                  fontSize: 11, fontFamily: FONT, cursor: onAction ? 'pointer' : 'default',
                  padding: '5px 13px', borderRadius: 14,
                  color: i === 0 ? '#0B1210' : C.teal,
                  background: i === 0 ? C.teal : 'transparent',
                  border: `1px solid ${C.teal}${i === 0 ? '' : '66'}`,
                  fontWeight: i === 0 ? 600 : 400,
                  transform: pressed && i === 0 ? 'scale(0.96)' : 'scale(1)',
                  filter: pressed && i === 0 ? 'brightness(1.18)' : 'none',
                  transition: `transform 0.24s ${EASE_EXPO}, filter 0.24s ${EASE_EXPO}`,
                }}
              >
                {a}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- AI thinking status ----------
   Shown before the actual reply bubble: a short, legible multi-step pipeline
   (understand → retrieve → synthesize → advise) so the response feels
   worked-for rather than instant. */
const THINK_STEPS = ['理解問題意圖', '檢索歷史案例與工藝數據', '整合分析結果', '生成調參建議'];
const THINK_STEP_MS = 620;

function ThinkStatus({ step }: { step: number }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-start', animation: `copilot-msg-in 0.45s ${EASE_EXPO} both` }}>
      <div style={{
        maxWidth: '82%', background: C.bgCard,
        border: `1px solid ${C.borderSoft}`, borderLeft: `2px solid ${C.teal}55`,
        borderRadius: '9px 9px 9px 3px', padding: '8px 12px 9px',
      }}>
        <div style={{
          fontFamily: "'SFMono-Regular', Menlo, Consolas, monospace",
          fontSize: 8.5, letterSpacing: '0.14em', marginBottom: 6, color: C.teal,
        }}>
          COPILOT · THINKING
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {THINK_STEPS.map((s, i) => (
            <div
              key={s}
              style={{
                display: 'flex', alignItems: 'center', gap: 7,
                opacity: i <= step ? 1 : 0.38,
                transition: `opacity 0.35s ${EASE_EXPO}`,
              }}
            >
              {i < step ? (
                <span style={{
                  width: 13, height: 13, borderRadius: 7, flexShrink: 0,
                  background: C.tealDim, border: `1px solid ${C.teal}66`,
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Check size={8} color={C.teal} />
                </span>
              ) : i === step ? (
                <span style={{ width: 13, height: 13, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ width: 7, height: 7, borderRadius: 4, background: C.teal, animation: 'copilot-pulse-dot 1.1s ease-in-out infinite' }} />
                </span>
              ) : (
                <span style={{ width: 13, height: 13, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ width: 6, height: 6, borderRadius: 3, border: `1px solid ${C.border}` }} />
                </span>
              )}
              <span style={{ fontSize: 11, fontFamily: FONT, color: i <= step ? C.textMid : C.textLow }}>
                {s}{i === step ? '…' : ''}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- main dashboard ---------- */

/* live workbench state — mirrors the agent conversation into the artifact
   pane: alert under investigation → proposed plan → decision record */
interface WbState {
  alert: RiskAlert | null;
  plan: {
    params: { label: string; from: string; to: string }[];
    note?: string;
    impact?: { batch: string; scope: string };
  } | null;
  record: { id: string; operator: string; time: string; batch: string } | null;
  status: 'idle' | 'investigating' | 'proposed' | 'accepted' | 'rejected' | 'rolledback';
  reason?: string;
}

interface Props {
  mode: 'showcase' | 'interactive';
  progress?: number; // 0..1, showcase only
}

/* Single source of truth for the stage's vertical geometry: the window bar
   (45) + this body height + the board border (2) lock the desktop canvas at
   1120×667. Poster and live stage MUST reference this constant — never a
   local literal — so the facade swap always lands at zero height delta. */
const BODY_H = 620;

/** Shared window bar — poster and live stage render the exact same chrome.
    Height is pinned to 45px on desktop (auto on mobile where the bar may
    wrap), so the two stages can never drift apart. */
function CopilotWindowBar() {
  const isMobile = useIsMobile();
  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        height: isMobile ? undefined : 45, boxSizing: 'border-box',
        padding: isMobile ? '12px 18px' : '0 18px',
        borderBottom: `1px solid ${C.borderSoft}`,
        background: 'rgba(0,0,0,0.22)',
      }}
    >
      {['#E5484D', '#E8C35A', '#2FD4A7'].map((c) => (
        <span key={c} style={{ width: 10, height: 10, borderRadius: 5, background: c, opacity: 0.85 }} />
      ))}
      <span className="copilot-brand" style={{ marginLeft: 10, fontSize: 11, color: C.textMid, letterSpacing: '0.08em' }}>
        智造 AI Copilot<span className="copilot-brand-cap"> · 生產智能工作台</span>
      </span>
      <span className="copilot-systime-board copilot-systime" style={{ marginLeft: 'auto', fontSize: 10, color: C.textLow, letterSpacing: '0.08em' }}>
        系統時間：2023-12-22, 15:22
      </span>
    </div>
  );
}

type Workspace = 'tuning' | 'scheduling' | 'center';

function WorkspaceTabs({ active, onChange }: { active: Workspace; onChange: (workspace: Workspace) => void }) {
  const tabs: { id: Workspace; label: string; caption: string }[] = [
    { id: 'center', label: '應用中心', caption: '發現與管理能力' },
    { id: 'tuning', label: '智能調參', caption: '穩定單機工藝' },
    { id: 'scheduling', label: '智能排產', caption: '平衡交期與產能' },
  ];
  return (
    <div
      role="tablist"
      aria-label="生產智能工作台"
      className="copilot-workspace-tabs"
      style={{
        display: 'flex', alignItems: 'stretch', gap: 4, padding: '8px 18px',
        borderBottom: `1px solid ${C.borderSoft}`, background: 'rgba(0,0,0,0.12)',
      }}
    >
      {tabs.map((tab) => {
        const selected = active === tab.id;
        return (
          <button
            key={tab.id}
            id={`copilot-${tab.id}-tab`}
            role="tab"
            type="button"
            aria-selected={selected}
            aria-controls={`copilot-${tab.id}-panel`}
            onClick={() => onChange(tab.id)}
            style={{
              display: 'flex', alignItems: 'baseline', gap: 8, padding: '7px 12px',
              borderRadius: 8, border: `1px solid ${selected ? `${C.teal}66` : 'transparent'}`,
              background: selected ? C.tealDim : 'transparent', color: selected ? C.textHi : C.textMid,
              fontFamily: FONT, fontSize: 12, cursor: 'pointer', transition: `color 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}, border-color 0.25s ${EASE_EXPO}`,
            }}
          >
            <span style={{ fontWeight: selected ? 700 : 500 }}>{tab.label}</span>
            <span className="copilot-tab-caption" style={{ fontSize: 10, color: selected ? C.teal : C.textLow }}>{tab.caption}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function CopilotDashboard({ mode, progress = 1 }: Props) {
  const interactive = mode === 'interactive';
  const isMobile = useIsMobile();
  const p = progress;

  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  /* -1 = idle; 0..THINK_STEPS.length-1 = thinking pipeline in progress */
  const [thinkStep, setThinkStep] = useState(-1);
  const [, setStep] = useState(0);
  const [solved, setSolved] = useState<Set<string>>(new Set());
  const [wb, setWb] = useState<WbState>({ alert: null, plan: null, record: null, status: 'idle' });
  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const thinkTimerRef = useRef<number | null>(null);

  /* showcase cursor target — measure the real first 「去解決」 button so the
     simulated click lands on row 1 regardless of layout/window size */
  const boardRef = useRef<HTMLDivElement>(null);
  const firstSolveRef = useRef<HTMLButtonElement>(null);
  const [solveAnchor, setSolveAnchor] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (interactive) return;
    const measure = () => {
      const btn = firstSolveRef.current;
      const board = boardRef.current;
      if (!btn || !board) return;
      const b = btn.getBoundingClientRect();
      const c = board.getBoundingClientRect();
      if (c.width === 0 || c.height === 0) return;
      setSolveAnchor({
        x: ((b.left + b.width / 2 - c.left) / c.width) * 100,
        y: ((b.top + b.height / 2 - c.top) / c.height) * 100,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (boardRef.current) ro.observe(boardRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [interactive]);

  /* scripted conversation choreography — full multi-round resolution story:
     spotlight → user asks → analysis steps tick off → diagnosis → params
     stagger → evidence → operator pushback (typed + sent, just like the
     first question) → risk answer → press → done */
  const chatP = seg(p, 0.42, 0.5); // user question types out
  const demoTyped = SHOWCASE.userQuestion.slice(0, Math.round(SHOWCASE.userQuestion.length * chatP));
  const stepsP = seg(p, 0.5, 0.62); // analysis steps tick off one by one
  const diagP = seg(p, 0.62, 0.72); // diagnosis text types out
  const paramsP = seg(p, 0.7, 0.8); // param rows stagger in
  const noteP = seg(p, 0.79, 0.84); // evidence note fades in
  const fuTypeP = seg(p, 0.845, 0.878); // follow-up types into the input bar
  const fuTyped = SHOWCASE.followUp.user.slice(0, Math.round(SHOWCASE.followUp.user.length * fuTypeP));
  const fuP = seg(p, 0.878, 0.89); // send → draft clears, pushback bubble lands
  const riskP = seg(p, 0.89, 0.938); // ai risk answer types out
  const actP = seg(p, 0.928, 0.95); // action buttons appear
  const pressP = seg(p, 0.95, 0.964); // "採納建議" pressed
  const doneP = seg(p, 0.962, 1); // accepted msg + badge + stepper completes
  /* the draft mirrors whatever is being typed right now; each message clears
     the box (and resets the send button) the moment it is "sent" */
  const draftText = chatP < 1 ? demoTyped : fuP > 0 ? '' : fuTyped;
  const spotP = seg(p, 0.36, 0.42) * (1 - seg(p, 0.948, 0.962)); // a1 card spotlight
  const demoStep = p > 0.958 ? 3 : p > 0.68 ? 2 : p > 0.34 ? 1 : 0;
  const stepsShown = Math.floor(stepsP * (SHOWCASE.analysisSteps.length + 0.999));

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 99999, behavior: interactive ? 'smooth' : 'auto' });
  }, [msgs, typing, thinkStep, p, interactive]);

  useEffect(() => () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (thinkTimerRef.current) window.clearInterval(thinkTimerRef.current);
  }, []);

  const pushAi = (full: ChatMsg) => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (thinkTimerRef.current) window.clearInterval(thinkTimerRef.current);
    setTyping(true);
    /* phase 1: thinking pipeline — status steps tick off before any bubble */
    setThinkStep(0);
    let s = 0;
    thinkTimerRef.current = window.setInterval(() => {
      s += 1;
      if (s < THINK_STEPS.length) {
        setThinkStep(s);
        return;
      }
      if (thinkTimerRef.current) window.clearInterval(thinkTimerRef.current);
      setThinkStep(-1);
      /* phase 2: the actual reply types out */
      let i = 0;
      setMsgs((m) => [...m, { ...full, text: '', params: undefined, note: undefined, actions: undefined }]);
      timerRef.current = window.setInterval(() => {
        i += 2;
        const done = i >= full.text.length;
        setMsgs((m) => {
          const copy = [...m];
          copy[copy.length - 1] = done ? full : { ...full, text: full.text.slice(0, i), params: undefined, note: undefined, actions: undefined };
          return copy;
        });
        if (done) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          setTyping(false);
          /* mirror the finished message into the workbench artifact pane */
          if (full.params) {
            setWb((w) => ({
              ...w,
              plan: { params: full.params!, note: full.note, impact: full.impact },
              status: 'proposed',
              reason: undefined,
            }));
          }
          if (full.record) setWb((w) => ({ ...w, record: full.record! }));
        }
      }, 24);
    }, THINK_STEP_MS);
  };

  const runFlow = (key: string) => {
    const flow = FLOWS[key];
    if (!flow) return;
    const [u, ai] = flow;
    setMsgs((m) => [...m, u]);
    window.setTimeout(() => pushAi(ai), 350);
  };

  const handleSolve = (a: RiskAlert) => {
    if (typing) return;
    setStep(1);
    setWb({ alert: a, plan: null, record: null, status: 'investigating' });
    runFlow(FLOWS[a.id] ? a.id : 'generic_alerts');
  };

  /* action chips are single-shot: once one is clicked, that bubble's whole
     option set is history — it collapses away instead of lingering.
     Decision-type actions (also reachable from the workbench artifact)
     consume every outstanding option set, not just one bubble's. */
  const [acted, setActed] = useState<Set<number>>(new Set());

  const handleAction = (a: string, msgIndex?: number) => {
    if (typing) return;
    if (['採納建議', '否決建議', '一鍵回滾'].includes(a) || REJECT_REASON_CHIPS.includes(a)) {
      setActed((s) => new Set([...s, ...msgs.keys()]));
    } else if (msgIndex !== undefined) {
      setActed((s) => new Set(s).add(msgIndex));
    }
    if (a === '採納建議') {
      setStep(3);
      setWb((w) => ({ ...w, status: 'accepted' }));
      setMsgs((m) => [...m, { role: 'user', text: '採納建議' }]);
      window.setTimeout(() => pushAi(FLOWS.accepted[0]), 300);
    } else if (a === '一鍵回滾') {
      setWb((w) => ({ ...w, status: 'rolledback' }));
      setMsgs((m) => [...m, { role: 'user', text: '一鍵回滾' }]);
      window.setTimeout(() => pushAi(FLOWS.rollback[0]), 300);
    } else if (a === '查看發送記錄') {
      setMsgs((m) => [...m, { role: 'user', text: '查看發送記錄' }]);
      window.setTimeout(() => pushAi(FLOWS.records[0]), 300);
    } else if (a === '處理高風險預警') {
      handleSolve(ALERTS[0]);
    } else if (a === '否決建議') {
      setMsgs((m) => [...m, { role: 'user', text: a }]);
      window.setTimeout(() => pushAi(FLOWS.rejecting[0]), 300);
    } else if (REJECT_REASON_CHIPS.includes(a)) {
      setWb((w) => ({ ...w, status: 'rejected', reason: a }));
      setMsgs((m) => [...m, { role: 'user', text: a }]);
      window.setTimeout(() => pushAi(FLOWS.rejected[0]), 300);
    } else if (a === '重新生成一版') {
      setMsgs((m) => [...m, { role: 'user', text: a }]);
      window.setTimeout(() => pushAi(FLOWS.generic_plan[1]), 300);
    } else {
      setMsgs((m) => [...m, { role: 'user', text: a }]);
      window.setTimeout(() => pushAi(FLOWS.fallback[0]), 300);
    }
  };

  const handleSend = (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || typing) return;
    setInput('');
    setMsgs((m) => [...m, { role: 'user', text }]);
    let key = 'fallback';
    if (/飛邊|933008/.test(text)) key = 'a1';
    else if (/長度|933010|排查/.test(text)) key = 'a2';
    else if (/方案|調參|生成/.test(text)) key = 'generic_plan';
    else if (/高風險|預警|警報/.test(text)) key = 'generic_alerts';
    window.setTimeout(() => pushAi(FLOWS[key][1] ?? FLOWS.fallback[0]), 350);
  };

  const showcaseMsgs = useMemo<ChatMsg[]>(() => {
    if (interactive) return [];
    const out: ChatMsg[] = [];
    if (chatP > 0.03) out.push({ role: 'user', text: demoTyped });
    if (stepsP > 0.02) {
      out.push({ role: 'ai', text: SHOWCASE.analysisIntro, steps: SHOWCASE.analysisSteps });
    }
    if (diagP > 0) {
      const full = SHOWCASE.diagnosis;
      out.push({
        role: 'ai',
        text: full.text.slice(0, Math.round(full.text.length * ease(diagP))),
        params: full.params.slice(0, Math.floor(paramsP * (full.params.length + 0.999))),
        note: noteP > 0.4 ? full.note : undefined,
        impact: noteP > 0.7 ? full.impact : undefined,
      });
    }
    if (fuP > 0.4) out.push({ role: 'user', text: SHOWCASE.followUp.user });
    if (riskP > 0) {
      const full = SHOWCASE.followUp;
      out.push({
        role: 'ai',
        text: full.ai.slice(0, Math.round(full.ai.length * ease(riskP))),
        actions: actP > 0.5 ? full.actions : undefined,
      });
    }
    if (pressP > 0.55) out.push({ role: 'user', text: SHOWCASE.acceptUser });
    if (doneP > 0.25) {
      out.push({
        role: 'ai',
        text: SHOWCASE.accepted.text,
        record: SHOWCASE.accepted.record,
        actions: doneP > 0.6 ? SHOWCASE.accepted.actions : undefined,
      });
    }
    return out;
  }, [interactive, chatP, stepsP, diagP, paramsP, noteP, fuP, riskP, actP, pressP, doneP, demoTyped]);

  const shownMsgs = interactive ? msgs : showcaseMsgs;
  const cardP = (i: number) => seg(p, 0.2 + i * 0.04, 0.3 + i * 0.04);
  const donutP = seg(p, 0.08, 0.2);
  const frameP = ease(seg(p, 0, 0.08));

  /* interactive mode — Claude-artifacts style split pane:
     live workbench on the left, agent conversation on the right */
  if (interactive) {
    return (
      <StageFrame fullWidth>
      <InteractiveCopilot
        msgs={msgs}
        thinkStep={thinkStep}
        acted={acted}
        input={input}
        setInput={setInput}
        onSend={handleSend}
        onAction={handleAction}
        onSolve={(al) => { setSolved((s) => new Set(s).add(al.id)); handleSolve(al); }}
        solved={solved}
        wb={wb}
        scrollRef={scrollRef}
      />
      </StageFrame>
    );
  }

  return (
    <StageFrame fullWidth>
    <div
      ref={boardRef}
      style={{
        position: 'relative',
        fontFamily: FONT,
        background: `radial-gradient(120% 90% at 8% 0%, ${C.glowOrange}, transparent 55%), radial-gradient(100% 80% at 100% 100%, ${C.glowTeal}, transparent 55%), linear-gradient(160deg, ${C.bgDeep}, #0E1220)`,
        border: `1px solid ${C.borderSoft}`,
        borderRadius: 18,
        overflow: 'hidden',
        contain: 'layout style',
        opacity: interactive ? 1 : frameP,
        transform: interactive ? 'none' : `translateY(${(1 - frameP) * 40}px) scale(${0.96 + frameP * 0.04})`,
        boxShadow: '0 4px 12px rgba(0,0,0,0.32), 0 28px 72px rgba(0,0,0,0.42)',
      }}
    >
      {/* window bar — shared chrome with the live stage */}
      <CopilotWindowBar />

      <div className="copilot-body" style={{ display: 'flex', minHeight: 460, height: isMobile ? undefined : BODY_H }}>
        {/* stepper rail */}
        <div
          className="copilot-rail"
          style={{
            width: 168, flexShrink: 0, padding: '22px 16px',
            borderRight: `1px solid ${C.borderSoft}`,
            background: 'rgba(0,0,0,0.16)',
          }}
        >
          <div style={{ fontSize: 12, color: C.textHi, marginBottom: 18, letterSpacing: '0.06em' }}>質檢調參流程</div>
          {STEPS.map((s, i) => {
            const active = i <= demoStep;
            return (
              <div key={s} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', position: 'relative', paddingBottom: 22 }}>
                {i < STEPS.length - 1 && (
                  <span style={{ position: 'absolute', left: 11, top: 26, bottom: 0, width: 1, background: active ? C.teal + '55' : C.borderSoft }} />
                )}
                <span style={{
                  width: 22, height: 22, borderRadius: 11, flexShrink: 0,
                  border: `1.5px solid ${active ? C.teal : C.border}`,
                  background: active ? C.tealDim : 'transparent',
                  color: active ? C.teal : C.textLow,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 10.5, transition: `color 0.3s ${EASE_EXPO}, background-color 0.3s ${EASE_EXPO}, border-color 0.3s ${EASE_EXPO}`,
                }}>
                  {i < demoStep ? <Check size={11} /> : i + 1}
                </span>
                <span style={{ fontSize: 12, color: active ? C.textHi : C.textLow, paddingTop: 3, transition: `color 0.3s ${EASE_EXPO}` }}>{s}</span>
              </div>
            );
          })}
        </div>

        {/* left: alert workbench — status strip + priority queue, top-aligned;
            the conversation lives in its own pane so the queue can
            never occlude it */}
        <div
          className="copilot-wb-col"
          style={{
            flex: 1, minWidth: 0, padding: '22px 22px 18px',
            display: 'flex', flexDirection: 'column', gap: 12, justifyContent: 'flex-start',
          }}
        >
          <StatusStrip progress={donutP} />
          <QueueHead opacity={seg(p, 0.16, 0.24)} />
          <AlertList opacity={seg(p, 0.2, 0.26)}>
            {ALERTS.map((a, i) => (
              <AlertRow
                key={a.id}
                className={i >= 2 ? 'copilot-alert-opt' : undefined}
                alert={a}
                appear={cardP(i)}
                interactive={false}
                solved={a.id === 'a1' && doneP > 0.25}
                spotlight={a.id === 'a1' ? spotP : 0}
                actionRef={i === 0 ? firstSolveRef : undefined}
              />
            ))}
          </AlertList>
        </div>

        {/* right: agent conversation — artifact-style full-height pane */}
        <div
          className="copilot-chat-col"
          style={{
            flex: '0 0 400px', minWidth: 0,
            borderLeft: `1px solid ${C.borderSoft}`,
            background: 'rgba(0,0,0,0.18)',
            display: 'flex', flexDirection: 'column',
          }}
        >
          <div
            ref={scrollRef}
            className="copilot-chat-scroll"
            tabIndex={0}
            role="log"
            aria-label="Copilot 對話記錄"
            style={{
              flex: 1, minHeight: 0, overflowY: 'auto',
              display: 'flex', flexDirection: 'column', gap: 8,
              padding: '16px 14px 8px',
            }}
          >
            {shownMsgs.length === 0 ? (
              <div style={{ opacity: seg(p, 0.04, 0.12), padding: '6px 2px' }}>
                <div style={{ fontSize: 16, color: C.textHi, fontWeight: 600, letterSpacing: '0.02em' }}>
                  您好，我是成型智能調參 AI 助手
                </div>
                <div style={{ fontSize: 12, color: C.textMid, marginTop: 8, lineHeight: 1.8 }}>
                  您可將調參需求描述給我，系統將快速生成調參方案。
                </div>
              </div>
            ) : (
              shownMsgs.map((m, i) => (
                <MsgBubble
                  key={i}
                  msg={m}
                  logNo={i + 1}
                  pressed={i === 4 && pressP > 0.5 && doneP <= 0.25}
                  stepsShown={i === 1 ? stepsShown : undefined}
                  caret={
                    (i === 0 && chatP > 0.03 && chatP < 1) ||
                    (i === 2 && diagP > 0 && diagP < 1) ||
                    (i === 4 && riskP > 0 && riskP < 1)
                  }
                />
              ))
            )}
            {typing && (
              <div style={{ fontSize: 11, color: C.textLow, paddingLeft: 6 }}>AI 正在輸入…</div>
            )}
          </div>

          {/* chat bar */}
          <div style={{ padding: '10px 12px 14px', borderTop: `1px solid ${C.borderSoft}` }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10,
              background: 'rgba(0,0,0,0.3)',
              border: `1px solid ${C.teal}44`,
              borderRadius: 8, padding: '8px 8px 8px 16px',
            }}>
              <input
                value={draftText}
                readOnly
                placeholder="描述調參需求…"
                style={{
                  flex: 1, background: 'transparent', border: 'none', outline: 'none',
                  color: C.textHi, fontSize: 12.5, fontFamily: FONT, minWidth: 0,
                }}
              />
              <ScanSearch size={16} color={C.textLow} style={{ flexShrink: 0 }} />
              <button
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  /* inactive until something is typed — muted, not the go-green */
                  background: draftText.length > 0 ? C.teal : 'rgba(255,255,255,0.06)',
                  color: draftText.length > 0 ? '#0B1210' : C.textLow,
                  border: draftText.length > 0 ? 'none' : `1px solid ${C.borderSoft}`,
                  borderRadius: 8, padding: '8px 18px', letterSpacing: '0.08em',
                  fontSize: 12.5, fontFamily: FONT, fontWeight: 700,
                  cursor: 'default',
                  transition: `background-color 0.35s ${EASE_EXPO}, color 0.35s ${EASE_EXPO}, border-color 0.35s ${EASE_EXPO}`,
                }}
              >
                送出 <SendHorizonal size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* simulated cursor + click ripples — showcase only, hidden on mobile
          where the stacked layout makes absolute positions unreliable */}
      {!interactive && !isMobile &&
        [
          { r: seg(p, 0.405, 0.448), ...(solveAnchor ?? SOLVE_FALLBACK) },
          { r: seg(p, 0.952, 0.99), x: 70, y: 84 },
        ].map(
          (rip, i) =>
            rip.r > 0 &&
            rip.r < 1 && (
              <span
                key={i}
                style={{
                  position: 'absolute', left: `${rip.x}%`, top: `${rip.y}%`,
                  width: 20, height: 20, borderRadius: 10,
                  border: `1.5px solid ${C.teal}`,
                  transform: `translate(-50%, -50%) scale(${(0.4 + rip.r * 1.8).toFixed(3)})`,
                  opacity: 1 - rip.r,
                  pointerEvents: 'none', zIndex: 5,
                }}
              />
            )
        )}
      {!interactive && !isMobile &&
        (() => {
          const cur = cursorAt(p, solveAnchor);
          const clicking = (p >= 0.405 && p < 0.43) || (p >= 0.952 && p < 0.964);
          return cur.o > 0.01 ? (
            <div
              style={{
                position: 'absolute', left: `${cur.x}%`, top: `${cur.y}%`,
                opacity: cur.o,
                transform: `scale(${clicking ? 0.74 : 1})`,
                transformOrigin: 'top left',
                transition: `transform 0.16s ${EASE_EXPO}`,
                pointerEvents: 'none', zIndex: 6,
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.6))',
              }}
            >
              <MousePointer2 size={17} color="#0E1220" fill="#FFFFFF" />
            </div>
          ) : null;
        })()}

      <style>{`
        @keyframes copilot-msg-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes copilot-caret-blink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
        .copilot-caret {
          display: inline-block;
          animation: copilot-caret-blink 0.9s step-end infinite;
        }
        @keyframes copilot-pulse {
          0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(229,72,77,0.5); }
          50% { transform: scale(1.07); box-shadow: 0 0 0 7px rgba(229,72,77,0); }
        }
        .copilot-alert-list > * + * { border-top: 1px solid rgba(255,255,255,0.06); }
        /* tier switch matches useIsMobile (768) so the StageFrame canvas,
           JS branches, and CSS rules always agree on the layout mode */
        @media (max-width: 767px) {
          .copilot-rail { display: none; }
          /* !important: these components carry inline display/padding, which
             would otherwise beat the stylesheet and stay visible on mobile */
          .copilot-status-strip, .copilot-queue-head { display: none !important; }
          .copilot-alert-opt { display: none !important; }
          /* stacked: alert workbench on top, agent pane below */
          .copilot-body { flex-direction: column; }
          .copilot-wb-col { padding: 16px 14px 8px !important; justify-content: flex-start !important; }
          .copilot-chat-col {
            flex: none !important;
            border-left: none !important;
            border-top: 1px solid rgba(255,255,255,0.07);
            height: 430px;
          }
          /* narrow canvases: drop the bar's suffix + clock so the brand
             never clips against the frame edge */
          .copilot-brand-cap { display: none; }
          .copilot-systime-board { display: none; }
        }
      `}</style>
    </div>
    </StageFrame>
  );
}

/* ---------- interactive split-pane: workbench (left) + agent (right) ---------- */

const TASK_STEPS = ['排查', '方案', '決策', '留痕'];

/* andon lamp color — factory status lights, not UI chrome */
function wbLampColor(status: WbState['status']) {
  switch (status) {
    case 'proposed':
    case 'rolledback': return C.warn;
    case 'rejected': return C.danger;
    case 'idle': return C.textLow;
    default: return C.teal;
  }
}

function wbStepIndex(status: WbState['status']) {
  switch (status) {
    case 'investigating': return 0;
    case 'proposed': return 1;
    case 'rolledback': return 2;
    case 'accepted':
    case 'rejected': return 3;
    default: return -1;
  }
}

function wbTaskText(wb: WbState) {
  switch (wb.status) {
    case 'idle': return '選擇一條預警，開始排查';
    case 'investigating': return `排查中 · 機臺 ${wb.alert?.machine ?? ''}`;
    case 'proposed': return '方案已生成 · 等待您的決策';
    case 'accepted': return '已採納 · 進入發送記錄';
    case 'rejected': return '已否決 · 理由已歸檔';
    case 'rolledback': return '已回滾至原參數';
  }
}

function InteractiveCopilot({
  msgs, thinkStep, acted, input, setInput, onSend, onAction, onSolve, solved, wb, scrollRef,
}: {
  msgs: ChatMsg[];
  thinkStep: number;
  acted: Set<number>;
  input: string;
  setInput: (v: string) => void;
  onSend: (raw?: string) => void;
  onAction: (a: string, msgIndex?: number) => void;
  onSolve: (a: RiskAlert) => void;
  solved: Set<string>;
  wb: WbState;
  scrollRef: { current: HTMLDivElement | null };
}) {
  const stepIdx = wbStepIndex(wb.status);
  const investigating = wb.status === 'investigating';
  const [filter, setFilter] = useState<LevelFilter>('全部');
  const [workspace, setWorkspace] = useState<Workspace>('tuning');
  const [scheduleHandoff, setScheduleHandoff] = useState(false);
  const visibleAlerts = filter === '全部' ? ALERTS : ALERTS.filter((a) => a.level === filter);
  const pendingCount = visibleAlerts.filter((a) => !solved.has(a.id)).length;
  const stamp =
    wb.status === 'accepted' ? { t: '已採納', c: C.teal }
    : wb.status === 'rejected' ? { t: `已否決${wb.reason ? ` · ${wb.reason}` : ''}`, c: C.danger }
    : wb.status === 'rolledback' ? { t: '已回滾', c: C.warn }
    : null;

  return (
    <div
      style={{
        position: 'relative',
        fontFamily: FONT,
        background: `radial-gradient(120% 90% at 8% 0%, ${C.glowOrange}, transparent 55%), radial-gradient(100% 80% at 100% 100%, ${C.glowTeal}, transparent 55%), linear-gradient(160deg, ${C.bgDeep}, #0E1220)`,
        border: `1px solid ${C.borderSoft}`,
        borderRadius: 18,
        overflow: 'hidden',
        contain: 'layout style',
        boxShadow: '0 4px 12px rgba(0,0,0,0.32), 0 28px 72px rgba(0,0,0,0.42)',
      }}
    >
      {/* window bar — shared chrome with the poster */}
      <CopilotWindowBar />
      <WorkspaceTabs
        active={workspace}
        onChange={(next) => {
          setWorkspace(next);
          if (next !== 'tuning') setScheduleHandoff(false);
        }}
      />

      {workspace === 'center' ? (
        <ProductionAppCenter
          onOpen={(target) => {
            setScheduleHandoff(false);
            setWorkspace(target);
          }}
        />
      ) : workspace === 'scheduling' ? (
        <SchedulingWorkbench handoff={scheduleHandoff} />
      ) : (
      <div id="copilot-tuning-panel" role="tabpanel" aria-labelledby="copilot-tuning-tab" className="copilot-split" style={{ display: 'flex', height: BODY_H }}>
        {/* ===== left: live workbench ===== */}
        <div
          className="copilot-wb"
          data-lenis-prevent
          style={{
            flex: '1 1 55%', minWidth: 0, padding: 18,
            display: 'flex', flexDirection: 'column', gap: 12,
            overflowY: 'auto',
          }}
        >
          {/* alert zone — status strip + priority queue, two distinct levels */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
            <StatusStrip progress={1} />
            <QueueHead filter={filter} onFilter={setFilter} pending={pendingCount} />
            <AlertList>
              {visibleAlerts.length === 0 ? (
                <div
                  style={{
                    padding: '16px 14px', textAlign: 'center',
                    fontSize: 11, color: C.textLow, fontFamily: FONT,
                    animation: `copilot-msg-in 0.4s ${EASE_EXPO} both`,
                  }}
                >
                  該級別暫無待處理預警 · 系統持續監控中
                </div>
              ) : (
                visibleAlerts.map((a) => {
                  const activeCard = wb.alert?.id === a.id && (investigating || wb.status === 'proposed');
                  return (
                    <AlertRow
                      key={a.id}
                      alert={a}
                      appear={1}
                      interactive
                      solved={solved.has(a.id)}
                      spotlight={activeCard ? 0.35 : 0}
                      onSolve={onSolve}
                    />
                  );
                })
              )}
            </AlertList>
          </div>

          {/* investigation artifact */}
          {wb.alert && (investigating || wb.plan) && (
            <div style={{
              background: C.bgCard, border: `1px solid ${C.borderSoft}`, borderRadius: 12,
              padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10,
              animation: `copilot-msg-in 0.5s ${EASE_EXPO} both`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ScanSearch size={13} color={C.teal} />
                <span style={{ fontSize: 12.5, color: C.textHi, fontWeight: 600 }}>
                  {investigating ? '排查中' : '排查完成'} · 機臺 {wb.alert.machine}
                </span>
                {investigating && (
                  <span style={{
                    width: 7, height: 7, borderRadius: 4, background: C.teal,
                    animation: 'copilot-pulse-dot 1.1s ease-in-out infinite',
                  }} />
                )}
                <span style={{ marginLeft: 'auto', fontSize: 10, color: C.textLow }}>任務 {wb.alert.task}</span>
              </div>
              <div style={{ fontSize: 11.5, color: C.textMid, lineHeight: 1.7 }}>{wb.alert.issue}</div>
              {wb.alert.chart === 'trend' && (
                <svg width="100%" height="46" viewBox="0 0 260 46" preserveAspectRatio="none">
                  <line x1="0" y1="10" x2="260" y2="10" stroke={C.danger} strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />
                  <line x1="0" y1="38" x2="260" y2="38" stroke={C.warn} strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />
                  <polyline points="0,16 40,15 80,18 120,17 160,22 200,27 230,31 260,34" fill="none" stroke={C.teal} strokeWidth="2" />
                  <rect x="196" y="18" width="34" height="18" fill={C.warn} opacity="0.18" rx="3" />
                </svg>
              )}
              {wb.alert.chart === 'bars' && (
                <div style={{ position: 'relative', height: 46 }}>
                  <svg width="100%" height="46" viewBox="0 0 260 46" preserveAspectRatio="none" aria-hidden="true" style={{ display: 'block' }}>
                    <line x1="0" y1="28.8" x2="260" y2="28.8" stroke={C.warn} strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />
                    {[0, 1, 0, 1, 5].map((v, i) => {
                      const x = 16 + i * 50;
                      const h = v * 5.6;
                      const last = i === 4;
                      return <rect key={i} x={x} y={40 - h} width="30" height={Math.max(h, 1.5)} rx="2" fill={last ? C.danger : C.teal} opacity={last ? 0.95 : 0.5} />;
                    })}
                    <line x1="0" y1="40" x2="260" y2="40" stroke={C.borderSoft} strokeWidth="1" />
                  </svg>
                  <span style={{
                    position: 'absolute', left: '88.85%', top: -1, transform: 'translateX(-50%)',
                    color: C.danger, fontSize: 10, fontWeight: 600, fontFamily: FONT,
                    lineHeight: 1, pointerEvents: 'none', whiteSpace: 'nowrap',
                  }}>5 件</span>
                </div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {SHOWCASE.analysisSteps.map((s, i) => (
                  <div
                    key={s}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      animation: investigating ? `copilot-msg-in 0.45s ${EASE_EXPO} both` : 'none',
                      animationDelay: investigating ? `${0.25 + i * 0.5}s` : '0s',
                    }}
                  >
                    <span style={{
                      width: 15, height: 15, borderRadius: 8, flexShrink: 0,
                      background: C.tealDim, border: `1px solid ${C.teal}66`,
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Check size={9} color={C.teal} />
                    </span>
                    <span style={{ fontSize: 11.5, color: C.textMid }}>{s}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* plan artifact */}
          {wb.plan && (
            <div style={{
              background: C.bgCard,
              border: `1px solid ${wb.status === 'proposed' ? C.teal + '55' : C.borderSoft}`,
              borderRadius: 12, padding: '14px 16px',
              display: 'flex', flexDirection: 'column', gap: 10,
              animation: `copilot-msg-in 0.5s ${EASE_EXPO} both`,
              transition: `border-color 0.4s ${EASE_EXPO}`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <ClipboardList size={13} color={C.teal} />
                <span style={{ fontSize: 12.5, color: C.textHi, fontWeight: 600 }}>
                  調參方案{wb.plan.impact ? ` · ${wb.plan.impact.batch}` : ''}
                </span>
                <span style={{ fontSize: 10, color: C.textLow }}>AI 生成 · 不會自動執行</span>
                {stamp && (
                  <span style={{
                    marginLeft: 'auto', fontSize: 10.5, fontFamily: FONT,
                    color: stamp.c, background: `${stamp.c}1F`, border: `1px solid ${stamp.c}55`,
                    borderRadius: 7, padding: '3px 10px', whiteSpace: 'nowrap',
                  }}>
                    {stamp.t}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {wb.plan.params.map((pr) => (
                  <div key={pr.label} style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    background: 'rgba(0,0,0,0.25)', borderRadius: 8, padding: '9px 12px',
                  }}>
                    <span style={{ fontSize: 11.5, color: C.textMid, minWidth: 68 }}>{pr.label}</span>
                    <span style={{ fontSize: 12.5, color: C.textLow, textDecoration: 'line-through' }}>{pr.from}</span>
                    <span style={{ fontSize: 12.5, color: C.teal }}>→</span>
                    <span style={{ fontSize: 13, color: C.teal, fontWeight: 600 }}>{pr.to}</span>
                  </div>
                ))}
              </div>
              {wb.plan.note && (
                <div style={{ fontSize: 11, color: C.textMid, lineHeight: 1.7, borderLeft: `2px solid ${C.warn}66`, paddingLeft: 10 }}>
                  {wb.plan.note}
                </div>
              )}
              {wb.plan.impact && (
                <div style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6, alignSelf: 'flex-start',
                  fontSize: 10.5, color: C.warn, background: C.warnDim,
                  border: `1px solid ${C.warn}44`, borderRadius: 8, padding: '4px 10px',
                }}>
                  <Package size={11} />
                  影響批次&nbsp;{wb.plan.impact.batch}&nbsp;·&nbsp;{wb.plan.impact.scope}
                </div>
              )}
              {wb.status === 'proposed' && (
                <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
                  <button
                    onClick={() => onAction('採納建議')}
                    style={{
                      fontSize: 12, fontFamily: FONT, fontWeight: 600, cursor: 'pointer',
                      background: C.teal, color: '#0B1210', border: 'none',
                      borderRadius: 9, padding: '8px 20px',
                      transition: `filter 0.25s ${EASE_EXPO}, transform 0.25s ${EASE_EXPO}`,
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.filter = 'brightness(1.15)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.filter = 'none'; }}
                  >
                    採納建議
                  </button>
                  <button
                    onClick={() => onAction('否決建議')}
                    style={{
                      fontSize: 12, fontFamily: FONT, cursor: 'pointer',
                      background: 'transparent', color: C.danger,
                      border: `1px solid ${C.danger}66`, borderRadius: 9, padding: '8px 20px',
                      transition: `background-color 0.25s ${EASE_EXPO}`,
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = C.dangerDim; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                  >
                    否決建議
                  </button>
                  {wb.plan.impact && (
                    <button
                      onClick={() => { setScheduleHandoff(true); setWorkspace('scheduling'); }}
                      style={{
                        fontSize: 12, fontFamily: FONT, cursor: 'pointer', marginLeft: 'auto',
                        background: 'rgba(91,141,239,0.14)', color: C.info,
                        border: `1px solid ${C.info}66`, borderRadius: 9, padding: '8px 14px',
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                      }}
                    >
                      <CalendarClock size={13} /> 轉智能排產
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* decision record artifact */}
          {wb.record && (
            <div style={{
              background: 'rgba(0,0,0,0.28)', border: `1px solid ${C.teal}33`,
              borderRadius: 12, padding: '12px 16px',
              animation: `copilot-msg-in 0.5s ${EASE_EXPO} both`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, color: C.teal, letterSpacing: '0.08em', flexWrap: 'wrap' }}>
                <History size={11} /> 決策留痕&nbsp;·&nbsp;{wb.record.id}
                {wb.status === 'rolledback' && (
                  <span style={{
                    fontSize: 10, color: C.warn, background: C.warnDim,
                    border: `1px solid ${C.warn}55`, borderRadius: 6, padding: '2px 8px',
                  }}>已撤銷</span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 8, fontSize: 10.5, color: C.textMid }}>
                <span>決策人&nbsp;{wb.record.operator}</span>
                <span>時間&nbsp;{wb.record.time}</span>
                <span>影響批次&nbsp;{wb.record.batch}</span>
              </div>
            </div>
          )}
        </div>

        {/* ===== right: agent pane ===== */}
        <div
          className="copilot-agent"
          style={{
            flex: '0 0 380px', minWidth: 0,
            borderLeft: `1px solid ${C.borderSoft}`,
            background: 'rgba(0,0,0,0.18)',
            display: 'flex', flexDirection: 'column',
          }}
        >
          {/* andon console strip */}
          <div style={{ padding: '13px 16px 13px', borderBottom: `1px solid ${C.borderSoft}`, background: 'rgba(255,255,255,0.015)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{
                width: 10, height: 10, borderRadius: 5, flexShrink: 0,
                background: wbLampColor(wb.status),
                boxShadow: `0 0 10px ${wbLampColor(wb.status)}AA, inset 0 1px 1px rgba(255,255,255,0.35)`,
                animation: wb.status === 'investigating' || wb.status === 'proposed'
                  ? 'copilot-pulse-dot 1.1s ease-in-out infinite' : 'none',
                transition: 'background 0.4s ease',
              }} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{
                  fontSize: 12.5, color: C.textHi, fontWeight: 600, letterSpacing: '0.02em',
                  fontFamily: "'SFMono-Regular', Menlo, Consolas, monospace",
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                }}>
                  {wb.alert ? `工單 ${wb.alert.task} · 機臺 ${wb.alert.machine}` : '— 待辦工單 —'}
                </div>
                <div style={{ fontSize: 11, color: C.textMid, lineHeight: 1.5, marginTop: 3, minHeight: 16 }}>{wbTaskText(wb)}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
              {TASK_STEPS.map((s, i) => (
                <div key={s} style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    height: 3, borderRadius: 2,
                    background: i <= stepIdx ? C.teal : 'rgba(255,255,255,0.09)',
                    boxShadow: i === stepIdx ? `0 0 8px ${C.teal}88` : 'none',
                    transition: `background 0.45s ${EASE_EXPO}, box-shadow 0.45s ${EASE_EXPO}`,
                  }} />
                  <div style={{
                    fontSize: 9, letterSpacing: '0.1em', marginTop: 6,
                    color: i <= stepIdx ? C.textHi : C.textLow,
                    transition: `color 0.45s ${EASE_EXPO}`,
                  }}>{s}</div>
                </div>
              ))}
            </div>
          </div>

          {/* conversation */}
          <div
            ref={scrollRef}
            className="copilot-agent-scroll"
            data-lenis-prevent
            style={{
              flex: 1, minHeight: 0, overflowY: 'auto',
              display: 'flex', flexDirection: 'column', gap: 8,
              padding: '14px 14px 8px',
            }}
          >
            {msgs.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '6px 2px' }}>
                <div>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10,
                    fontFamily: "'SFMono-Regular', Menlo, Consolas, monospace",
                    fontSize: 9.5, color: C.teal, letterSpacing: '0.12em',
                  }}>
                    <span style={{ width: 6, height: 6, background: C.teal, flexShrink: 0, animation: 'copilot-pulse-dot 1.4s ease-in-out infinite' }} />
                    SYS READY · 產線 7 · 12 台機臺在線
                  </div>
                  <div style={{ fontSize: 16, color: C.textHi, fontWeight: 600, letterSpacing: '0.02em' }}>
                    您好，我是成型智能調參 AI 助手
                  </div>
                  <div style={{ fontSize: 12, color: C.textMid, marginTop: 8, lineHeight: 1.8 }}>
                    描述調參需求，或點擊預警消息的「去解決」——我會排查並給出可解釋的調參方案，最終決策權始終在您手上。
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => onSend(s)}
                      style={{
                        fontSize: 10.5, color: C.textMid, background: 'rgba(0,0,0,0.25)',
                        border: `1px solid ${C.border}`, borderRadius: 6,
                        padding: '6px 11px', cursor: 'pointer',
                        fontFamily: "'SFMono-Regular', Menlo, Consolas, monospace", letterSpacing: '0.02em',
                        transition: `color 0.25s ${EASE_EXPO}, border-color 0.25s ${EASE_EXPO}, transform 0.25s ${EASE_EXPO}`,
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = C.teal; e.currentTarget.style.borderColor = `${C.teal}66`; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = C.textMid; e.currentTarget.style.borderColor = C.border; e.currentTarget.style.transform = 'none'; }}
                    >
                      <span style={{ color: C.teal, marginRight: 6 }}>»</span>{s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              msgs.map((m, i) => (
                <MsgBubble key={i} msg={m} logNo={i + 1} onAction={(a) => onAction(a, i)} actionsGone={acted.has(i)} />
              ))
            )}
            {thinkStep >= 0 && <ThinkStatus step={thinkStep} />}
          </div>

          {/* input */}
          <div style={{ padding: '10px 12px 14px', borderTop: `1px solid ${C.borderSoft}` }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10,
              background: 'rgba(0,0,0,0.3)',
              border: `1px solid ${C.teal}44`,
              borderRadius: 8, padding: '8px 8px 8px 16px',
            }}>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && onSend()}
                placeholder="描述調參需求，或點擊預警消息…"
                style={{
                  flex: 1, background: 'transparent', border: 'none', outline: 'none',
                  color: C.textHi, fontSize: 12.5, fontFamily: FONT, minWidth: 0,
                }}
              />
              <ScanSearch size={16} color={C.textLow} style={{ flexShrink: 0, cursor: 'pointer' }} />
              <button
                onClick={() => onSend()}
                disabled={input.trim().length === 0}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  /* inactive until something is typed — muted, not the go-green */
                  background: input.trim().length > 0 ? C.teal : 'rgba(255,255,255,0.06)',
                  color: input.trim().length > 0 ? '#0B1210' : C.textLow,
                  border: input.trim().length > 0 ? 'none' : `1px solid ${C.borderSoft}`,
                  borderRadius: 8, padding: '8px 18px', letterSpacing: '0.08em',
                  fontSize: 12.5, fontFamily: FONT, fontWeight: 700,
                  cursor: input.trim().length > 0 ? 'pointer' : 'default',
                  transition: `background-color 0.35s ${EASE_EXPO}, color 0.35s ${EASE_EXPO}, border-color 0.35s ${EASE_EXPO}`,
                }}
              >
                送出 <SendHorizonal size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>
      )}

      <style>{`
        @keyframes copilot-msg-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes copilot-caret-blink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
        .copilot-caret {
          display: inline-block;
          animation: copilot-caret-blink 0.9s step-end infinite;
        }
        @keyframes copilot-pulse {
          0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(229,72,77,0.5); }
          50% { transform: scale(1.07); box-shadow: 0 0 0 7px rgba(229,72,77,0); }
        }
        @keyframes copilot-pulse-dot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.35; transform: scale(0.72); }
        }
        /* no overscroll-behavior:contain — inner panes scroll while they can,
           then hand the gesture back to the page instead of trapping it */
        .copilot-wb, .copilot-agent-scroll { -webkit-overflow-scrolling: touch; }
        .copilot-alert-list > * + * { border-top: 1px solid rgba(255,255,255,0.06); }
        .copilot-workspace-tabs { overflow-x: auto; scrollbar-width: none; }
        .copilot-workspace-tabs::-webkit-scrollbar { display: none; }
        @media (max-width: 767px) {
          .copilot-split { flex-direction: column; height: auto !important; }
          .copilot-agent {
            order: 1; flex: none !important;
            border-left: none !important;
            border-bottom: 1px solid rgba(255,255,255,0.07) !important;
          }
          .copilot-agent-scroll { max-height: 46vh; }
          .copilot-wb { order: 2; max-height: 58vh !important; }
          .copilot-systime { display: none; }
        }
        /* reserve clearance for the detail page's floating collapse pill
           (absolute, top:10 right:10, ~95px CN / ~135px EN) so the clock
           is never covered */
        @media (min-width: 768px) {
          .copilot-systime { margin-right: 148px; }
        }
        @media (max-width: 767px) {
          .copilot-brand-cap { display: none; }
        }
        @media (max-width: 520px) {
          /* leave the bar to the traffic lights so nothing slides under
             the floating collapse pill */
          .copilot-brand { display: none; }
        }
        @media (max-width: 640px) {
          .copilot-tab-caption { display: none; }
          .copilot-workspace-tabs { padding-inline: 10px !important; }
          .copilot-app-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}

type SchedulePlanId = 'delivery' | 'changeover';
type ScheduleChat = { role: 'user' | 'ai'; text: string };

const SCHEDULE_PLANS: Record<SchedulePlanId, {
  name: string;
  caption: string;
  delivery: string;
  changeovers: string;
  overtime: string;
  risk: string;
  explanation: string;
}> = {
  delivery: {
    name: '方案 A · 交期優先', caption: '將急單插入產線 4，並延後 1 張低優先級工單',
    delivery: '96%', changeovers: '7 次', overtime: '2.5 h', risk: '1 張',
    explanation: '保留關鍵客戶訂單的交期；代價是增加一次跨線與 2.5 小時加班。',
  },
  changeover: {
    name: '方案 B · 換模最少', caption: '維持同模具波次，將急單延後至下一可用窗口',
    delivery: '91%', changeovers: '4 次', overtime: '0 h', risk: '2 張',
    explanation: '換模最少、負荷更平穩；代價是急單交期風險上升。',
  },
};

type ScheduleBlock = { left: string; width: string; label: string; tone: string; change?: 'moved' | 'risk' | 'protected' };
type ScheduleRow = { machine: string; state: string; blocks: ScheduleBlock[] };
type ScheduleChange = {
  order: string;
  from: string;
  to: string;
  note: string;
  tone: string;
  machine: string;
  constraint: string;
  status: string;
  statusTone: string;
  owner: string;
};

/* Candidate plans change both the schedule board and the evidence shown beneath
   it. This keeps the planner's choice tied to visible operational consequences,
   rather than treating the timeline as decorative background. */
const SCHEDULE_ROWS: Record<SchedulePlanId, ScheduleRow[]> = {
  delivery: [
    { machine: '產線 7 · NO.933008', state: '設備降速', blocks: [{ left: '3%', width: '22%', label: 'PE_96624', tone: C.danger }, { left: '28%', width: '18%', label: '維護緩衝', tone: C.warn, change: 'protected' }, { left: '50%', width: '36%', label: 'PE_96802', tone: C.info }] },
    { machine: '產線 4 · NO.577469', state: '跨線承接', blocks: [{ left: '4%', width: '22%', label: 'PP_84350', tone: C.teal }, { left: '29%', width: '22%', label: 'SO-240122', tone: C.info, change: 'moved' }, { left: '55%', width: '27%', label: 'PP_84410', tone: C.teal, change: 'moved' }] },
    { machine: '產線 2 · NO.933010', state: '模具 M-17', blocks: [{ left: '5%', width: '36%', label: 'ABS_82230', tone: C.warn }, { left: '46%', width: '19%', label: '換模', tone: C.warn }, { left: '69%', width: '22%', label: 'PE_96631', tone: C.info }] },
  ],
  changeover: [
    { machine: '產線 7 · NO.933008', state: '設備降速', blocks: [{ left: '3%', width: '22%', label: 'PE_96624', tone: C.danger }, { left: '28%', width: '18%', label: '維護緩衝', tone: C.warn, change: 'protected' }, { left: '50%', width: '36%', label: 'PE_96802', tone: C.info }] },
    { machine: '產線 4 · NO.577469', state: '換模最少', blocks: [{ left: '4%', width: '28%', label: 'PP_84350', tone: C.teal }, { left: '36%', width: '27%', label: 'PP_84410', tone: C.teal, change: 'moved' }, { left: '72%', width: '18%', label: 'SO-240122', tone: C.danger, change: 'risk' }] },
    { machine: '產線 2 · NO.933010', state: '模具 M-17', blocks: [{ left: '5%', width: '36%', label: 'ABS_82230', tone: C.warn }, { left: '46%', width: '19%', label: '換模', tone: C.warn }, { left: '69%', width: '22%', label: 'PE_96631', tone: C.info }] },
  ],
};

const SCHEDULE_CHANGES: Record<SchedulePlanId, ScheduleChange[]> = {
  delivery: [
    { order: 'SO-240122', from: '待排窗口', to: '產線 4 · 12:30', note: '急單已承接', tone: C.teal, machine: '產線 4 · NO.577469', constraint: '最晚交期 18:00 · 已滿足', status: '可按計畫執行', statusTone: C.teal, owner: '計畫員 · 生產經理' },
    { order: 'PP_84410', from: '產線 4 · 14:00', to: '產線 4 · 16:30', note: '延後 2.5 h', tone: C.warn, machine: '產線 4 · NO.577469', constraint: '低優先級工單 · 可延後至 18:30', status: '需要通知客戶服務', statusTone: C.warn, owner: '計畫員 · 客服協同' },
    { order: 'NO.933008', from: '維護窗口', to: '維護窗口保留', note: '硬約束不變', tone: C.info, machine: '產線 7 · NO.933008', constraint: '設備維護緩衝 4 h · 不可占用', status: '硬約束已保留', statusTone: C.info, owner: '設備工程師' },
  ],
  changeover: [
    { order: 'PP_84410', from: '產線 4 · 16:30', to: '產線 4 · 13:30', note: '維持同模具波次', tone: C.teal, machine: '產線 4 · NO.577469', constraint: '同模具連續生產 · 已滿足', status: '換模次數減少', statusTone: C.teal, owner: '計畫員 · 工藝工程師' },
    { order: 'SO-240122', from: '產線 4 · 12:30', to: '產線 4 · 20:00', note: '急單延誤風險', tone: C.danger, machine: '產線 4 · NO.577469', constraint: '最晚交期 18:00 · 未滿足 2 h', status: '需人工確認與客戶溝通', statusTone: C.danger, owner: '生產經理 · 客服協同' },
    { order: 'NO.933008', from: '維護窗口', to: '維護窗口保留', note: '硬約束不變', tone: C.info, machine: '產線 7 · NO.933008', constraint: '設備維護緩衝 4 h · 不可占用', status: '硬約束已保留', statusTone: C.info, owner: '設備工程師' },
  ],
};

function SchedulingWorkbench({ handoff }: { handoff: boolean }) {
  const [planId, setPlanId] = useState<SchedulePlanId>('delivery');
  const [locked, setLocked] = useState(false);
  const [published, setPublished] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [riskAcknowledged, setRiskAcknowledged] = useState(false);
  const [selectedChange, setSelectedChange] = useState<ScheduleChange | null>(null);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ScheduleChat[]>([]);
  const selectedPlan = SCHEDULE_PLANS[planId];
  const activeSchedule = SCHEDULE_ROWS[planId];
  const activeChanges = SCHEDULE_CHANGES[planId];
  const requiresRiskAcknowledgement = planId === 'changeover';
  const canFinalizePublish = !requiresRiskAcknowledgement || riskAcknowledged;
  const stage = published ? 3 : locked ? 2 : 1;
  const reply = (question: string) => {
    const text = question.trim();
    if (!text) return;
    let answer = '我會以交期、設備負荷、換模與物料到位時間重新推演，所有方案都需要您確認後才會發布。';
    if (/約束|硬/.test(text)) answer = '硬約束包含：模具 M-17 在產線 2 的窗口、SO-240122 的最晚交期、NO.933008 的維護緩衝，以及已鎖定的關鍵客戶訂單。這些條件不會被 AI 自動突破。';
    else if (/A|方案|交期/.test(text)) answer = selectedPlan.explanation;
    else if (/風險|影響|延/.test(text)) answer = '目前 6 張工單受到連鎖影響；若不調整，急單與 2 張低優先級工單將進入延誤風險。時間軸中的高亮區域就是需要人工確認的移動。';
    setMessages((current) => [...current, { role: 'user', text }, { role: 'ai', text: answer }]);
    setInput('');
  };

  return (
    <div id="copilot-scheduling-panel" role="tabpanel" aria-labelledby="copilot-scheduling-tab" className="copilot-split" style={{ position: 'relative', display: 'flex', height: BODY_H }}>
      <div className="copilot-wb" data-lenis-prevent style={{ flex: '1 1 55%', minWidth: 0, padding: 18, display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto' }}>
        {handoff && (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, background: 'rgba(91,141,239,0.12)', border: `1px solid ${C.info}55`, borderRadius: 12, padding: '11px 13px' }}>
            <CalendarClock size={15} color={C.info} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <div style={{ fontSize: 12, color: C.textHi, fontWeight: 600 }}>排產接力單 · 已承接調參影響</div>
              <div style={{ fontSize: 10.5, color: C.textMid, marginTop: 4, lineHeight: 1.55 }}>NO.933008 的節拍風險已傳入。受影響工單、維護緩衝與原調參決策一併帶入本次推演。</div>
            </div>
          </div>
        )}

        <div style={{ ...card, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ width: 42, height: 42, borderRadius: 10, background: C.warnDim, border: `1px solid ${C.warn}55`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><CircleAlert size={19} color={C.warn} /></span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 12.5, color: C.textHi, fontWeight: 600 }}>未來 72 小時 · 排產擾動</div>
            <div style={{ fontSize: 10.5, color: C.textMid, marginTop: 3 }}>急單 SO-240122 插入 · NO.933008 維護緩衝 4 小時</div>
          </div>
          {[
            ['受影響工單', '6', C.warn], ['產能缺口', '4.2 h', C.danger], ['交期風險', '2', C.info],
          ].map(([label, value, tone]) => (
            <div key={label} style={{ minWidth: 64 }}>
              <div style={{ fontSize: 9.5, color: C.textLow }}>{label}</div>
              <div style={{ color: tone, fontSize: 15, fontFamily: FONT, fontWeight: 700, marginTop: 2 }}>{value}</div>
            </div>
          ))}
        </div>

        <div style={{ ...card, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: C.textHi, fontSize: 12.5, fontWeight: 600 }}><Factory size={14} color={C.teal} /> 產線 × 時間 · 基準計畫與 AI 建議</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ color: C.teal, fontSize: 9.5, fontWeight: 700 }}>{selectedPlan.name} · {activeChanges.length} 項調整</span><span style={{ color: C.textLow, fontSize: 10 }}>72 h · 左右滑動查看</span></div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['硬約束 · 模具 M-17', '硬約束 · 急單交期', '軟偏好 · 換模最少'].map((constraint, index) => (
              <span key={constraint} style={{ fontSize: 10, color: index < 2 ? C.warn : C.textMid, border: `1px solid ${index < 2 ? `${C.warn}44` : C.borderSoft}`, background: index < 2 ? C.warnDim : 'rgba(0,0,0,0.16)', borderRadius: 999, padding: '3px 8px' }}>{constraint}</span>
            ))}
          </div>
          <div className="copilot-timeline-scroll" data-lenis-prevent role="region" tabIndex={0} aria-label="72 小時產線排程時間軸，可左右滑動查看後續排產" style={{ overflowX: 'auto', overflowY: 'hidden', paddingBottom: 5, scrollbarColor: `${C.teal} ${C.bgDeep}`, WebkitOverflowScrolling: 'touch' }}>
            <div style={{ minWidth: 930, display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '118px minmax(760px, 1fr)', gap: 10, alignItems: 'end' }}>
                <div style={{ position: 'sticky', left: 0, zIndex: 3, padding: '3px 6px 3px 0', background: C.bgCard, color: C.textLow, fontSize: 9.5 }}>產線 / 機臺</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(9, 1fr)', color: C.textLow, fontSize: 9.5 }}>
                  {['今日 08', '12:00', '16:00', '20:00', '00:00', '明日 04', '08:00', '12:00', '16:00'].map((time) => <span key={time} style={{ whiteSpace: 'nowrap' }}>{time}</span>)}
                </div>
              </div>
              {activeSchedule.map((row) => (
                <div key={row.machine} style={{ display: 'grid', gridTemplateColumns: '118px minmax(760px, 1fr)', gap: 10, alignItems: 'center' }}>
                  <div style={{ position: 'sticky', left: 0, zIndex: 3, minWidth: 0, padding: '3px 8px 3px 0', background: C.bgCard, boxShadow: '10px 0 12px rgba(17,24,40,0.6)' }}><div style={{ fontSize: 10.5, color: C.textHi, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.machine}</div><div style={{ fontSize: 9.5, color: row.state === '設備降速' ? C.danger : C.textLow, marginTop: 2 }}>{row.state}</div></div>
                  <div style={{ position: 'relative', height: 30, borderRadius: 6, overflow: 'hidden', background: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.04) 0, rgba(255,255,255,0.04) 1px, rgba(255,255,255,0.01) 1px, rgba(255,255,255,0.01) 12.5%)', border: `1px solid ${C.borderSoft}` }}>
                    {row.blocks.map((block) => <span key={block.label} title={block.change === 'risk' ? `${block.label}：交期風險` : block.change === 'moved' ? `${block.label}：已移動` : block.change === 'protected' ? `${block.label}：硬約束保留` : block.label} style={{ position: 'absolute', left: block.left, width: block.width, top: 4, bottom: 4, borderRadius: 4, display: 'flex', alignItems: 'center', padding: '0 6px', color: '#07120F', background: block.tone, boxShadow: block.change === 'risk' ? `0 0 0 1px ${C.danger}, 0 0 12px ${C.danger}55` : block.change === 'moved' ? `0 0 0 1px ${C.teal}AA` : undefined, fontSize: 9.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{block.label}</span>)}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div style={{ borderTop: `1px solid ${C.borderSoft}`, paddingTop: 9, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: C.textLow }}><GitCompareArrows size={11} color={C.teal} /> 相對基準計畫的可核對變更</div>
            {activeChanges.map((change) => <button key={change.order} type="button" aria-label={`查看 ${change.order} 的變更詳情`} onClick={() => setSelectedChange(change)} style={{ display: 'grid', gridTemplateColumns: '78px minmax(0, 1fr) auto auto', alignItems: 'center', gap: 7, width: '100%', padding: '3px 0', color: C.textMid, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: FONT, fontSize: 9.5 }}><span style={{ color: change.tone, fontWeight: 700 }}>{change.order}</span><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{change.from} <span style={{ color: C.textLow }}>→</span> {change.to}</span><span style={{ color: change.tone }}>{change.note}</span><ChevronRight size={12} color={C.textLow} /></button>)}
          </div>
        </div>

        <div style={{ ...card, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: C.textHi, fontSize: 12.5, fontWeight: 600 }}><GitCompareArrows size={14} color={C.teal} /> 候選方案 · 請比較後決定</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
            {(Object.keys(SCHEDULE_PLANS) as SchedulePlanId[]).map((id) => {
              const plan = SCHEDULE_PLANS[id]; const active = id === planId;
              return <button key={id} onClick={() => { setPlanId(id); setPublished(false); setReviewOpen(false); setRiskAcknowledged(false); setSelectedChange(null); }} style={{ textAlign: 'left', borderRadius: 9, padding: 11, cursor: 'pointer', fontFamily: FONT, border: `1px solid ${active ? `${C.teal}88` : C.borderSoft}`, background: active ? C.tealDim : 'rgba(0,0,0,0.17)', color: C.textHi }}>
                <div style={{ fontSize: 11.5, fontWeight: 700 }}>{plan.name}</div><div style={{ marginTop: 4, minHeight: 30, fontSize: 9.5, color: C.textMid, lineHeight: 1.5 }}>{plan.caption}</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 5, marginTop: 8, fontSize: 9.5 }}><span style={{ color: C.teal }}>交付 {plan.delivery}</span><span style={{ color: C.textMid }}>換模 {plan.changeovers}</span><span style={{ color: C.textMid }}>加班 {plan.overtime}</span><span style={{ color: plan.risk === '1 張' ? C.teal : C.warn }}>風險 {plan.risk}</span></div>
              </button>;
            })}
          </div>
          <div style={{ fontSize: 10.5, color: C.textMid, lineHeight: 1.6, borderLeft: `2px solid ${C.info}88`, paddingLeft: 10 }}>{selectedPlan.explanation}</div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => { setLocked((value) => !value); setPublished(false); setReviewOpen(false); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: locked ? C.tealDim : 'transparent', color: locked ? C.teal : C.textMid, border: `1px solid ${locked ? `${C.teal}66` : C.border}`, borderRadius: 8, padding: '7px 10px', fontSize: 11, cursor: 'pointer', fontFamily: FONT }}><LockKeyhole size={12} /> {locked ? '已鎖定 SO-240122' : '鎖定關鍵訂單'}</button>
            <button onClick={() => { setPublished(false); setPlanId('delivery'); setLocked(false); setReviewOpen(false); setRiskAcknowledged(false); setSelectedChange(null); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'transparent', color: C.textMid, border: `1px solid ${C.border}`, borderRadius: 8, padding: '7px 10px', fontSize: 11, cursor: 'pointer', fontFamily: FONT }}><RefreshCw size={12} /> 重新推演</button>
            <button disabled={!locked || published} onClick={() => setReviewOpen(true)} style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, background: locked && !published ? C.teal : 'rgba(255,255,255,0.06)', color: locked && !published ? '#0B1210' : C.textLow, border: 'none', borderRadius: 8, padding: '8px 13px', fontSize: 11.5, fontWeight: 700, cursor: locked && !published ? 'pointer' : 'default', fontFamily: FONT }}><ClipboardList size={13} /> {published ? '已發布 · SCH-20231222-021' : '發布前校驗'}</button>
          </div>
        </div>
      </div>

      <div className="copilot-agent" style={{ flex: '0 0 380px', minWidth: 0, borderLeft: `1px solid ${C.borderSoft}`, background: 'rgba(0,0,0,0.18)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '13px 16px', borderBottom: `1px solid ${C.borderSoft}`, background: 'rgba(255,255,255,0.015)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ width: 10, height: 10, borderRadius: 5, background: published ? C.teal : C.info, boxShadow: `0 0 10px ${published ? C.teal : C.info}AA` }} /><div><div style={{ fontSize: 12.5, color: C.textHi, fontWeight: 600, fontFamily: "'SFMono-Regular', Menlo, Consolas, monospace" }}>{published ? '方案已發布 · SCH-20231222-021' : 'SO-240122 · 智能排產推演'}</div><div style={{ fontSize: 11, color: C.textMid, marginTop: 3 }}>{published ? '已建立版本與人工確認記錄' : '比較候選方案，等待您的決策'}</div></div></div>
          <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>{['影響', '推演', '決策', '發布'].map((label, index) => <div key={label} style={{ flex: 1 }}><div style={{ height: 3, borderRadius: 2, background: index <= stage ? C.teal : 'rgba(255,255,255,0.09)' }} /><div style={{ fontSize: 9, letterSpacing: '0.08em', marginTop: 6, color: index <= stage ? C.textHi : C.textLow }}>{label}</div></div>)}</div>
        </div>
        <div className="copilot-agent-scroll" data-lenis-prevent style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, padding: '14px 14px 8px' }}>
          {messages.length === 0 ? <div style={{ padding: '6px 2px' }}><div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 9.5, color: C.teal, letterSpacing: '0.12em' }}><Sparkles size={11} /> SYS READY · 已整合訂單、設備與物料約束</div><div style={{ fontSize: 16, color: C.textHi, fontWeight: 600, marginTop: 12 }}>您好，我是智能排產 AI 助手</div><div style={{ color: C.textMid, fontSize: 12, lineHeight: 1.8, marginTop: 8 }}>我會解釋每個方案的取捨與不可違反的約束；計畫不會自動改寫，最終發布權仍在您手上。</div><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 13 }}>{['目前有哪些硬約束？', '為什麼推薦方案 A？', '哪些訂單有延誤風險？'].map((question) => <button key={question} onClick={() => reply(question)} style={{ background: 'rgba(0,0,0,0.25)', border: `1px solid ${C.border}`, borderRadius: 6, color: C.textMid, fontSize: 10.5, padding: '6px 10px', cursor: 'pointer', fontFamily: FONT }}><span style={{ color: C.teal, marginRight: 5 }}>»</span>{question}</button>)}</div></div> : messages.map((message, index) => <div key={`${message.role}-${index}`} style={{ alignSelf: message.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '88%', background: message.role === 'user' ? C.tealDim : C.bgCard, border: `1px solid ${message.role === 'user' ? `${C.teal}44` : C.borderSoft}`, borderLeft: message.role === 'ai' ? `2px solid ${C.teal}55` : undefined, borderRadius: message.role === 'user' ? '9px 9px 3px 9px' : '9px 9px 9px 3px', padding: '8px 11px' }}><div style={{ fontSize: 8.5, letterSpacing: '0.12em', color: message.role === 'user' ? C.textLow : C.teal, marginBottom: 4 }}>{message.role === 'user' ? 'PLANNER · 計畫員' : `COPILOT · LOG ${String(index + 1).padStart(2, '0')}`}</div><div style={{ fontSize: 12, color: C.textHi, lineHeight: 1.6 }}>{message.text}</div></div>)}</div>
        <div style={{ padding: '10px 12px 14px', borderTop: `1px solid ${C.borderSoft}` }}><div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(0,0,0,0.3)', border: `1px solid ${C.teal}44`, borderRadius: 8, padding: '8px 8px 8px 13px' }}><input value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') reply(input); }} placeholder="詢問約束、方案或影響…" style={{ flex: 1, minWidth: 0, background: 'transparent', border: 'none', outline: 'none', color: C.textHi, fontSize: 12, fontFamily: FONT }} /><button onClick={() => reply(input)} disabled={!input.trim()} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: input.trim() ? C.teal : 'rgba(255,255,255,0.06)', color: input.trim() ? '#0B1210' : C.textLow, border: 'none', borderRadius: 7, padding: '7px 11px', fontSize: 11, fontWeight: 700, cursor: input.trim() ? 'pointer' : 'default', fontFamily: FONT }}>送出 <SendHorizonal size={12} /></button></div></div>
      </div>

      {reviewOpen && (
        <div role="dialog" aria-modal="true" aria-label="發布前校驗" style={{ position: 'absolute', zIndex: 10, inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 18, background: 'rgba(6,9,16,0.72)', backdropFilter: 'blur(6px)' }}>
          <div style={{ width: 'min(590px, 100%)', maxHeight: '100%', overflowY: 'auto', background: '#151C2D', border: `1px solid ${C.teal}66`, borderRadius: 14, boxShadow: '0 24px 64px rgba(0,0,0,0.5)', padding: 18, display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}><span style={{ width: 34, height: 34, borderRadius: 9, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: C.teal, background: C.tealDim, border: `1px solid ${C.teal}55` }}><ClipboardList size={17} /></span><div style={{ minWidth: 0, flex: 1 }}><div style={{ color: C.textHi, fontSize: 14, fontWeight: 700 }}>發布前校驗</div><div style={{ color: C.textMid, fontSize: 10.5, marginTop: 3 }}>方案 {planId === 'delivery' ? 'A' : 'B'} · 版本 SCH-DRAFT-20231222-021 · 決策人 李師傅</div></div><button type="button" onClick={() => setReviewOpen(false)} style={{ background: 'transparent', color: C.textLow, border: 'none', cursor: 'pointer', fontFamily: FONT, fontSize: 12 }}>返回修改</button></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {[
                ['模具 M-17', '產線 2 · 12:30–15:00 窗口已保留', C.teal],
                ['NO.933008 維護', '4 小時緩衝未被候選方案占用', C.teal],
                planId === 'delivery' ? ['SO-240122 交期', '已排入產線 4 · 12:30，交期可守住', C.teal] : ['SO-240122 交期', '延至 20:00 · 2 張訂單進入延誤風險', C.danger],
              ].map(([label, detail, tone]) => <div key={String(label)} style={{ display: 'flex', alignItems: 'center', gap: 9, border: `1px solid ${tone === C.danger ? `${C.danger}55` : C.borderSoft}`, borderRadius: 8, padding: '8px 10px', background: tone === C.danger ? 'rgba(229,72,77,0.08)' : 'rgba(0,0,0,0.14)' }}><Check size={13} color={tone as string} /><div style={{ minWidth: 0 }}><div style={{ color: C.textHi, fontSize: 10.5, fontWeight: 700 }}>{label}</div><div style={{ marginTop: 2, color: C.textMid, fontSize: 10 }}>{detail}</div></div></div>)}
            </div>
            <div style={{ ...card, padding: '10px 11px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}><div><div style={{ color: C.textHi, fontSize: 10.5, fontWeight: 700 }}>本次版本影響</div><div style={{ color: C.textMid, fontSize: 10, marginTop: 3 }}>受影響工單 6 · 產能缺口 4.2 h · {planId === 'delivery' ? '交期風險 1 張' : '交期風險 2 張'}</div></div><span style={{ color: C.info, fontSize: 10 }}>保留可回溯版本</span></div>
            {requiresRiskAcknowledgement && <button type="button" aria-pressed={riskAcknowledged} onClick={() => setRiskAcknowledged((value) => !value)} style={{ display: 'flex', alignItems: 'center', gap: 7, textAlign: 'left', padding: '8px 10px', color: riskAcknowledged ? C.teal : C.warn, background: riskAcknowledged ? C.tealDim : C.warnDim, border: `1px solid ${riskAcknowledged ? `${C.teal}66` : `${C.warn}66`}`, borderRadius: 8, cursor: 'pointer', fontFamily: FONT, fontSize: 10.5 }}><span style={{ width: 14, height: 14, borderRadius: 3, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${riskAcknowledged ? C.teal : C.warn}` }}>{riskAcknowledged && <Check size={10} />}</span>我已确认方案 B 的 2 张订单交期风险</button>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, alignItems: 'center' }}><button type="button" onClick={() => setReviewOpen(false)} style={{ background: 'transparent', color: C.textMid, border: `1px solid ${C.border}`, borderRadius: 8, padding: '8px 11px', cursor: 'pointer', fontFamily: FONT, fontSize: 10.5 }}>继续修改</button><button type="button" disabled={!canFinalizePublish} onClick={() => { setPublished(true); setReviewOpen(false); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: canFinalizePublish ? C.teal : 'rgba(255,255,255,0.06)', color: canFinalizePublish ? '#0B1210' : C.textLow, border: 'none', borderRadius: 8, padding: '8px 12px', fontSize: 10.5, fontWeight: 700, cursor: canFinalizePublish ? 'pointer' : 'default', fontFamily: FONT }}><Check size={12} />确认发布</button></div>
          </div>
        </div>
      )}

      {selectedChange && !reviewOpen && (
        <div role="dialog" aria-modal="true" aria-label={`${selectedChange.order} 變更詳情`} style={{ position: 'absolute', zIndex: 9, inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 18, background: 'rgba(6,9,16,0.72)', backdropFilter: 'blur(6px)' }}>
          <div style={{ width: 'min(520px, 100%)', maxHeight: '100%', overflowY: 'auto', background: '#151C2D', border: `1px solid ${selectedChange.tone}88`, borderRadius: 14, boxShadow: '0 24px 64px rgba(0,0,0,0.5)', padding: 18, display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}><span style={{ width: 34, height: 34, borderRadius: 9, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: selectedChange.tone, background: `${selectedChange.tone}18`, border: `1px solid ${selectedChange.tone}55` }}><History size={17} /></span><div style={{ minWidth: 0, flex: 1 }}><div style={{ color: C.textHi, fontSize: 14, fontWeight: 700 }}>{selectedChange.order} · 變更詳情</div><div style={{ color: C.textMid, fontSize: 10.5, marginTop: 3 }}>{selectedPlan.name} · {selectedChange.machine}</div></div><button type="button" onClick={() => setSelectedChange(null)} style={{ background: 'transparent', color: C.textLow, border: 'none', cursor: 'pointer', fontFamily: FONT, fontSize: 12 }}>關閉</button></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 20px 1fr', alignItems: 'stretch', gap: 8 }}><div style={{ ...card, padding: 10 }}><div style={{ color: C.textLow, fontSize: 9.5 }}>基準計畫</div><div style={{ color: C.textHi, fontSize: 12, fontWeight: 700, marginTop: 4 }}>{selectedChange.from}</div></div><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: selectedChange.tone }}>→</div><div style={{ ...card, padding: 10, borderColor: `${selectedChange.tone}55`, background: `${selectedChange.tone}12` }}><div style={{ color: C.textLow, fontSize: 9.5 }}>新計畫</div><div style={{ color: C.textHi, fontSize: 12, fontWeight: 700, marginTop: 4 }}>{selectedChange.to}</div></div></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>{[["變更原因", selectedChange.note], ["約束核對", selectedChange.constraint], ["責任角色", selectedChange.owner]].map(([label, value]) => <div key={label} style={{ display: 'grid', gridTemplateColumns: '72px minmax(0, 1fr)', gap: 9, padding: '8px 10px', borderRadius: 8, background: 'rgba(0,0,0,0.14)', border: `1px solid ${C.borderSoft}` }}><span style={{ color: C.textLow, fontSize: 10 }}>{label}</span><span style={{ color: C.textMid, fontSize: 10.5 }}>{value}</span></div>)}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 10px', borderRadius: 8, background: `${selectedChange.statusTone}14`, border: `1px solid ${selectedChange.statusTone}55`, color: selectedChange.statusTone, fontSize: 10.5, fontWeight: 700 }}><CircleAlert size={13} /> {selectedChange.status}</div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}><button type="button" onClick={() => setSelectedChange(null)} style={{ background: 'transparent', color: C.textMid, border: `1px solid ${C.border}`, borderRadius: 8, padding: '8px 11px', cursor: 'pointer', fontFamily: FONT, fontSize: 10.5 }}>繼續審核</button><button type="button" onClick={() => { reply(`${selectedChange.order} 的變更會帶來什麼影響？`); setSelectedChange(null); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: C.teal, color: '#0B1210', border: 'none', borderRadius: 8, padding: '8px 11px', cursor: 'pointer', fontFamily: FONT, fontSize: 10.5, fontWeight: 700 }}><Sparkles size={12} />向 AI 追問</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

type ProductionAppId = 'tuning' | 'scheduling' | 'diagnosis' | 'mold' | 'quality';
type ProductionAppCategory = '全部' | '我的常用' | '生產運行' | '品質與工藝';

const PRODUCTION_APPS: {
  id: ProductionAppId;
  name: string;
  category: Exclude<ProductionAppCategory, '全部' | '我的常用'>;
  description: string;
  audience: string;
  status: '已啟用' | '可申請' | '即將接入';
  accent: string;
}[] = [
  { id: 'tuning', name: '智能量產調參', category: '品質與工藝', description: '將現場預警轉成可驗證的調參方案，讓每次決策留下工藝依據。', audience: '班長 · 工藝工程師', status: '已啟用', accent: C.teal },
  { id: 'scheduling', name: '智能排產', category: '生產運行', description: '比較交期、產能、換模與物料約束，協助確認每日生產計畫。', audience: '計畫員 · 生產經理', status: '已啟用', accent: C.info },
  { id: 'diagnosis', name: '設備故障診斷', category: '生產運行', description: '聚合設備訊號、保養手冊與維修案例，縮短現場排查時間。', audience: '維修工程師', status: '可申請', accent: C.warn },
  { id: 'mold', name: '智能新模調參', category: '品質與工藝', description: '將試模紀錄收斂為首件驗證方案，降低新模量產切換的不確定性。', audience: '工藝工程師', status: '即將接入', accent: '#B892FF' },
  { id: 'quality', name: '品質異常助手', category: '品質與工藝', description: '把 SPC 波動與現場回報轉成可追蹤的品質處置任務。', audience: '品質工程師', status: '可申請', accent: '#F47E5B' },
];

function ProductionAppIcon({ id, size = 17 }: { id: ProductionAppId; size?: number }) {
  const props = { size, strokeWidth: 1.8 };
  if (id === 'tuning') return <Activity {...props} />;
  if (id === 'scheduling') return <Route {...props} />;
  if (id === 'diagnosis') return <Wrench {...props} />;
  if (id === 'mold') return <Sparkles {...props} />;
  return <ShieldCheck {...props} />;
}

function ProductionAppCenter({ onOpen }: { onOpen: (target: Exclude<Workspace, 'center'>) => void }) {
  const [category, setCategory] = useState<ProductionAppCategory>('全部');
  const [selectedId, setSelectedId] = useState<ProductionAppId>('tuning');
  const [requestedIds, setRequestedIds] = useState<Set<ProductionAppId>>(new Set());
  const visibleApps = PRODUCTION_APPS.filter((app) => {
    if (category === '全部') return true;
    if (category === '我的常用') return app.status === '已啟用';
    return app.category === category;
  });
  const selectedApp = PRODUCTION_APPS.find((app) => app.id === selectedId) ?? PRODUCTION_APPS[0];
  const requestAccess = (id: ProductionAppId) => {
    setSelectedId(id);
    setRequestedIds((current) => new Set(current).add(id));
  };

  return (
    <div id="copilot-center-panel" role="tabpanel" aria-labelledby="copilot-center-tab" className="copilot-split" style={{ display: 'flex', height: BODY_H }}>
      <div className="copilot-wb" data-lenis-prevent style={{ flex: '1 1 55%', minWidth: 0, padding: 18, display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto' }}>
        <div style={{ ...card, padding: '14px 15px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', background: `linear-gradient(120deg, ${C.tealDim}, rgba(91,141,239,0.09))` }}>
          <span style={{ width: 40, height: 40, flexShrink: 0, borderRadius: 11, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.22)', border: `1px solid ${C.teal}55`, color: C.teal }}><LayoutGrid size={19} /></span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ color: C.textHi, fontSize: 13, fontWeight: 700 }}>生產智能應用中心</div>
            <div style={{ marginTop: 4, color: C.textMid, fontSize: 10.5, lineHeight: 1.55 }}>用同一身份、權限與決策留痕，啟動面向現場的任務型 AI 應用。</div>
          </div>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            {[[PRODUCTION_APPS.length, '可用能力', C.textHi], [2, '已啟用', C.teal], [3, '待接入', C.warn]].map(([value, label, tone]) => <div key={String(label)}><div style={{ color: tone as string, fontSize: 16, fontWeight: 700 }}>{value}</div><div style={{ marginTop: 1, color: C.textLow, fontSize: 9.5 }}>{label}</div></div>)}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ color: C.textHi, fontSize: 12.5, fontWeight: 600 }}>探索與管理應用</div>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {(['全部', '我的常用', '生產運行', '品質與工藝'] as ProductionAppCategory[]).map((item) => <button key={item} type="button" onClick={() => setCategory(item)} style={{ border: `1px solid ${category === item ? `${C.teal}66` : C.borderSoft}`, background: category === item ? C.tealDim : 'rgba(0,0,0,0.16)', color: category === item ? C.teal : C.textMid, borderRadius: 999, padding: '4px 8px', fontSize: 10, cursor: 'pointer', fontFamily: FONT }}>{item}</button>)}
          </div>
        </div>

        <div className="copilot-app-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 9 }}>
          {visibleApps.map((app) => {
            const active = app.id === selectedId;
            const requested = requestedIds.has(app.id);
            const enabled = app.status === '已啟用';
            const statusColor = enabled ? C.teal : requested ? C.info : app.status === '可申請' ? C.warn : C.textLow;
            return <div key={app.id} onClick={() => setSelectedId(app.id)} style={{ minWidth: 0, padding: 12, borderRadius: 10, cursor: 'pointer', background: active ? 'rgba(41,213,167,0.08)' : C.bgCard, border: `1px solid ${active ? `${app.accent}88` : C.borderSoft}`, boxShadow: active ? `inset 3px 0 0 ${app.accent}` : undefined, transition: `border-color 0.2s ${EASE_EXPO}, background-color 0.2s ${EASE_EXPO}` }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                <span style={{ width: 31, height: 31, flexShrink: 0, borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: app.accent, border: `1px solid ${app.accent}44`, background: `${app.accent}16` }}><ProductionAppIcon id={app.id} /></span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ color: C.textHi, fontSize: 11.5, fontWeight: 700, lineHeight: 1.35 }}>{app.name}</div>
                  <div style={{ marginTop: 3, color: statusColor, fontSize: 9.5 }}>{requested ? '已提交接入申請' : app.status} <span style={{ color: C.textLow }}>· {app.category}</span></div>
                </div>
              </div>
              <div style={{ minHeight: 31, marginTop: 9, color: C.textMid, fontSize: 10, lineHeight: 1.55 }}>{app.description}</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginTop: 10 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0, color: C.textLow, fontSize: 9.5, whiteSpace: 'nowrap' }}><Users size={10} style={{ flexShrink: 0 }} />{app.audience}</span>
                {enabled ? <button type="button" aria-label={`開啟 ${app.name}`} onClick={(event) => { event.stopPropagation(); onOpen(app.id as Exclude<Workspace, 'center'>); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, border: 'none', borderRadius: 6, padding: '5px 7px', background: C.teal, color: '#0B1210', fontSize: 9.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT }}>開啟 <ArrowUpRight size={11} /></button> : <button type="button" aria-label={requested ? `已提交申請 ${app.name}` : `申請接入 ${app.name}`} disabled={requested || app.status === '即將接入'} onClick={(event) => { event.stopPropagation(); requestAccess(app.id); }} style={{ border: `1px solid ${requested ? `${C.info}66` : app.status === '即將接入' ? C.borderSoft : `${C.warn}55`}`, borderRadius: 6, padding: '5px 7px', background: 'transparent', color: requested ? C.info : app.status === '即將接入' ? C.textLow : C.warn, fontSize: 9.5, fontWeight: 600, cursor: requested || app.status === '即將接入' ? 'default' : 'pointer', fontFamily: FONT }}>{requested ? '已申請' : app.status === '即將接入' ? '即將開放' : '申請接入'}</button>}
              </div>
            </div>;
          })}
        </div>
      </div>

      <div className="copilot-agent" style={{ flex: '0 0 380px', minWidth: 0, borderLeft: `1px solid ${C.borderSoft}`, background: 'rgba(0,0,0,0.18)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '14px 16px', borderBottom: `1px solid ${C.borderSoft}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, color: C.teal, fontSize: 9.5, letterSpacing: '0.12em' }}><LayoutGrid size={12} /> APP HUB · 角色化應用入口</div>
          <div style={{ marginTop: 12, color: C.textHi, fontSize: 16, fontWeight: 650 }}>您好，我是應用管家</div>
          <div style={{ marginTop: 8, color: C.textMid, fontSize: 11.5, lineHeight: 1.75 }}>已啟用的應用可直接進入；尚未開放的能力會依角色、資料範圍與現場責任完成接入。</div>
        </div>
        <div className="copilot-agent-scroll" data-lenis-prevent style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ ...card, padding: 12, borderColor: `${selectedApp.accent}55`, background: `${selectedApp.accent}0F` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: selectedApp.accent, fontSize: 10, letterSpacing: '0.1em' }}><ProductionAppIcon id={selectedApp.id} size={13} /> 當前查看</div>
            <div style={{ marginTop: 8, color: C.textHi, fontSize: 12.5, fontWeight: 700 }}>{selectedApp.name}</div>
            <div style={{ marginTop: 5, color: C.textMid, fontSize: 10.5, lineHeight: 1.6 }}>{selectedApp.description}</div>
            <div style={{ marginTop: 8, color: C.textLow, fontSize: 10 }}>適用角色：{selectedApp.audience}</div>
          </div>
          <div style={{ ...card, padding: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: C.textHi, fontSize: 11.5, fontWeight: 600 }}><ShieldCheck size={13} color={C.teal} /> 統一治理</div>
            <div style={{ marginTop: 7, color: C.textMid, fontSize: 10.5, lineHeight: 1.65 }}>所有應用共用同一身份、資料權限與人工決策紀錄；AI 只能提出建議，不會越權執行。</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <button type="button" onClick={() => onOpen('tuning')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', textAlign: 'left', background: 'rgba(0,0,0,0.2)', border: `1px solid ${C.border}`, borderRadius: 8, padding: '9px 10px', color: C.textMid, cursor: 'pointer', fontFamily: FONT, fontSize: 10.5 }}><span><Activity size={12} color={C.teal} style={{ verticalAlign: -2, marginRight: 6 }} />開啟智能量產調參</span><ChevronRight size={13} color={C.textLow} /></button>
            <button type="button" onClick={() => onOpen('scheduling')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', textAlign: 'left', background: 'rgba(0,0,0,0.2)', border: `1px solid ${C.border}`, borderRadius: 8, padding: '9px 10px', color: C.textMid, cursor: 'pointer', fontFamily: FONT, fontSize: 10.5 }}><span><Route size={12} color={C.info} style={{ verticalAlign: -2, marginRight: 6 }} />查看智能排產推演</span><ChevronRight size={13} color={C.textLow} /></button>
          </div>
        </div>
        <div style={{ padding: '10px 14px 14px', borderTop: `1px solid ${C.borderSoft}`, color: requestedIds.size > 0 ? C.info : C.textLow, fontSize: 10.5 }}>{requestedIds.size > 0 ? `已提交 ${requestedIds.size} 項接入申請 · 等待管理員審核` : '從應用到決策，全程可追溯'}</div>
      </div>
    </div>
  );
}
