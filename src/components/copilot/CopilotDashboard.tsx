import { useEffect, useMemo, useRef, useState } from 'react';
import { SendHorizonal, ChevronRight, Check, MousePointer2, Package, History, ScanSearch, ClipboardList } from 'lucide-react';
import { useIsMobile } from '../../hooks/useIsMobile';
import StageFrame from '../StageFrame';
import { C, FONT, ALERTS, STEPS, FLOWS, SUGGESTIONS, SHOWCASE, REJECT_REASON_CHIPS } from './copilotData';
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
        成型智能調參 AI Copilot<span className="copilot-brand-cap"> · 量產調參工作台</span>
      </span>
      <span className="copilot-systime-board copilot-systime" style={{ marginLeft: 'auto', fontSize: 10, color: C.textLow, letterSpacing: '0.08em' }}>
        系統時間：2023-12-22, 15:22
      </span>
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

      <div className="copilot-split" style={{ display: 'flex', height: BODY_H }}>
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
                <svg width="100%" height="46" viewBox="0 0 260 46" preserveAspectRatio="none">
                  <line x1="0" y1="28.8" x2="260" y2="28.8" stroke={C.warn} strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />
                  {[0, 1, 0, 1, 5].map((v, i) => {
                    const x = 16 + i * 50;
                    const h = v * 5.6;
                    const last = i === 4;
                    return (
                      <g key={i}>
                        <rect x={x} y={40 - h} width="30" height={Math.max(h, 1.5)} rx="2" fill={last ? C.danger : C.teal} opacity={last ? 0.95 : 0.5} />
                        {last && (
                          <text x={x + 15} y={40 - h - 5} textAnchor="middle" fill={C.danger} fontSize="10" fontWeight="600" fontFamily={FONT}>5 件</text>
                        )}
                      </g>
                    );
                  })}
                  <line x1="0" y1="40" x2="260" y2="40" stroke={C.borderSoft} strokeWidth="1" />
                </svg>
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
      `}</style>
    </div>
  );
}
