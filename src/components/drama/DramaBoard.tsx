import {
  Check, Clapperboard, Sparkles, ArrowRight, AlertTriangle, CircleCheck, Clock3,
} from 'lucide-react';
import { useIsMobile } from '../../hooks/useIsMobile';
import StageFrame from '../StageFrame';
import { D, FONT, MONO, DSTEPS, BOARD, SHOTS, DRX_BODY_H } from './dramaData';

/* ---------- helpers ---------- */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const EASE_EXPO = 'cubic-bezier(0.22, 1, 0.36, 1)';

/* scene-card film still — a code-drawn frame per act's grading, no imagery */
const STILL: Record<number, { bg: string; glow: string }> = {
  1: { bg: 'linear-gradient(155deg, #16222E 0%, #0E1822 55%, #131D18 100%)', glow: 'rgba(126,166,206,0.28)' },
  2: { bg: 'linear-gradient(155deg, #1E2230 0%, #26241F 55%, #2E2418 100%)', glow: 'rgba(196,178,130,0.26)' },
  3: { bg: 'linear-gradient(155deg, #2E2113 0%, #3A2A15 55%, #453216 100%)', glow: 'rgba(239,197,122,0.34)' },
};

/* ---------- brand mark ---------- */

export function DramaMark({ size = 12 }: { size?: number }) {
  return (
    <span
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        fontSize: size, fontWeight: 700, letterSpacing: '0.06em', color: D.textHi,
      }}
    >
      <span
        style={{
          width: size + 8, height: size + 8, borderRadius: (size + 8) * 0.28,
          background: `linear-gradient(140deg, ${D.blueMid}, ${D.blue})`,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
          flexShrink: 0,
        }}
      >
        <Clapperboard size={size * 0.72} color={D.textHi} />
      </span>
      剧创 AI
    </span>
  );
}

/* ---------- progress ring ---------- */

function Ring({ p }: { p: number }) {
  const shown = ease(seg(p, 0.14, 0.6));
  const pct = BOARD.progress * shown;
  const R = 30;
  const C = 2 * Math.PI * R;
  return (
    <div style={{ position: 'relative', width: 84, height: 84, flexShrink: 0 }}>
      <svg width="84" height="84" viewBox="0 0 84 84">
        <circle cx="42" cy="42" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
        <circle
          cx="42" cy="42" r={R} fill="none"
          stroke={D.accent} strokeWidth="7" strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * C} ${C}`}
          transform="rotate(-90 42 42)"
        />
      </svg>
      <div
        style={{
          position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
        }}
      >
        <span style={{ fontSize: 19, fontWeight: 700, color: D.textHi, fontFamily: MONO, lineHeight: 1 }}>
          {Math.round(pct)}%
        </span>
        <span style={{ fontSize: 8.5, color: D.textLow, marginTop: 3, letterSpacing: '0.12em' }}>本集</span>
      </div>
    </div>
  );
}

/* ---------- scene card ---------- */

function SceneCard({ index, p }: { index: number; p: number }) {
  const s = BOARD.scenes[index];
  const enter = ease(seg(p, 0.62 + index * 0.07, 0.74 + index * 0.07));
  const still = STILL[index + 1];
  const approved = s.status === '已批准';
  const running = s.status === '制作中';
  return (
    <div
      style={{
        flex: '1 1 0', minWidth: 0,
        background: D.bgCard,
        border: `1px solid ${D.borderSoft}`,
        borderRadius: 12, overflow: 'hidden',
        opacity: enter,
        transform: `translateY(${(1 - enter) * 22}px)`,
        boxShadow: '0 1px 2px rgba(0,0,0,0.22), 0 6px 16px rgba(0,0,0,0.2)',
      }}
    >
      {/* code-drawn film still — the act's grading as the thumbnail */}
      <div
        style={{
          height: 64, background: still.bg, position: 'relative', overflow: 'hidden',
          borderBottom: `1px solid ${D.borderSoft}`,
        }}
      >
        <div
          style={{
            position: 'absolute', inset: 0,
            background: `radial-gradient(80% 120% at 70% 10%, ${still.glow}, transparent 60%)`,
          }}
        />
        {/* rain / light streaks */}
        {[18, 42, 66].map((x, i) => (
          <span
            key={x}
            style={{
              position: 'absolute', left: `${x}%`, top: -8, width: 1, height: '140%',
              background: `linear-gradient(180deg, transparent, ${still.glow}, transparent)`,
              transform: `rotate(${index === 0 ? 12 : 4 + i * 3}deg)`,
            }}
          />
        ))}
        <span
          style={{
            position: 'absolute', left: 10, bottom: 8,
            fontSize: 9, color: 'rgba(255,255,255,0.66)', letterSpacing: '0.12em', fontFamily: MONO,
          }}
        >
          {s.no}
        </span>
        <span
          style={{
            position: 'absolute', left: 10, top: 8,
            fontSize: 13, fontWeight: 600, color: D.textHi, letterSpacing: '0.14em',
            textShadow: '0 1px 8px rgba(0,0,0,0.6)',
          }}
        >
          {s.title}
        </span>
        <span
          style={{
            position: 'absolute', right: 8, top: 8,
            display: 'inline-flex', alignItems: 'center', gap: 4,
            fontSize: 9, padding: '2px 8px', borderRadius: 6, whiteSpace: 'nowrap',
            color: approved ? D.ok : running ? D.warn : D.textLow,
            background: 'rgba(0,0,0,0.45)', border: `1px solid ${approved ? 'rgba(123,196,127,0.4)' : running ? 'rgba(232,180,90,0.4)' : D.borderSoft}`,
          }}
        >
          {approved ? <CircleCheck size={9} /> : <Clock3 size={9} />}
          {s.status}
        </span>
      </div>
      <div style={{ padding: '9px 12px 10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 10, color: D.textMid }}>
          <span style={{ fontFamily: MONO }}>{s.shots} 个镜头</span>
          <span style={{ color: D.textLow }}>·</span>
          <span style={{ fontFamily: MONO }}>{s.secs} 秒</span>
        </div>
        <div
          style={{
            display: 'flex', alignItems: 'center', gap: 5, marginTop: 7,
            fontSize: 9.5, color: running ? D.warn : D.ok,
          }}
        >
          {running ? <AlertTriangle size={10} style={{ flexShrink: 0 }} /> : <Check size={10} style={{ flexShrink: 0 }} />}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.note}</span>
        </div>
      </div>
    </div>
  );
}

/** Storyboard timeline — a code-drawn strip of the episode's 8 shots, widths
    proportional to seconds, with a ruler and playhead. It is the poster's
    flexible filler: flex-grows so the board body always totals DRX_BODY_H on
    desktop, keeping the poster pixel-identical in size to the live stage. */
function TimelineStrip({ p }: { p: number }) {
  const enter = ease(seg(p, 0.62, 0.78));
  const total = SHOTS.reduce((s, sh) => s + sh.secs, 0);
  return (
    <div
      className="drama-timeline"
      style={{
        flex: '1 1 0', minHeight: 0,
        background: D.bgCard, border: `1px solid ${D.borderSoft}`, borderRadius: 12,
        padding: '12px 16px',
        display: 'flex', flexDirection: 'column', gap: 10,
        opacity: enter, transform: `translateY(${(1 - enter) * 20}px)`,
        boxShadow: '0 1px 2px rgba(0,0,0,0.22), 0 6px 16px rgba(0,0,0,0.2)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
        <span style={{ fontSize: 9.5, color: D.info, letterSpacing: '0.1em', whiteSpace: 'nowrap' }}>分镜时间轴 · 主版本</span>
        <span className="drama-timeline-cap" style={{ fontSize: 10, color: D.textMid, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {SHOTS.length} 个镜头 · 已批准 7 · S05 生成中
        </span>
        <span style={{ marginLeft: 'auto', fontSize: 10, color: D.textLow, fontFamily: MONO, whiteSpace: 'nowrap' }}>00:00 – 01:00</span>
      </div>
      {/* shot cells — width ∝ seconds */}
      <div style={{ flex: '1 1 0', minHeight: 0, display: 'flex', gap: 6 }}>
        {SHOTS.map((sh) => {
          const still = STILL[sh.act];
          const pending = sh.id === 'S05';
          return (
            <div
              key={sh.id}
              title={`${sh.id} · ${sh.title} · ${sh.secs}s`}
              style={{
                flex: `${sh.secs} 1 0`, minWidth: 0, position: 'relative', overflow: 'hidden',
                borderRadius: 7, border: `1px solid ${pending ? 'rgba(232,180,90,0.45)' : D.borderSoft}`,
                background: still.bg,
              }}
            >
              <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(85% 120% at 70% 10%, ${still.glow}, transparent 62%)` }} />
              {/* light streak — same film-still language as the scene cards */}
              <span
                style={{
                  position: 'absolute', left: '42%', top: -8, width: 1, height: '140%',
                  background: `linear-gradient(180deg, transparent, ${still.glow}, transparent)`,
                  transform: 'rotate(6deg)',
                }}
              />
              <span style={{ position: 'absolute', left: 7, bottom: 6, fontSize: 9, color: 'rgba(255,255,255,0.66)', letterSpacing: '0.1em', fontFamily: MONO }}>
                {sh.id}
              </span>
              <span style={{ position: 'absolute', right: 7, bottom: 6, fontSize: 9, color: pending ? D.warn : D.textLow, fontFamily: MONO }}>
                {pending ? '●' : `${sh.secs}s`}
              </span>
            </div>
          );
        })}
      </div>
      {/* ruler + playhead — playhead sits at the current render progress */}
      <div style={{ position: 'relative', height: 12 }}>
        {[0, 10, 20, 30, 40, 50, 60].map((t) => (
          <span key={t} style={{ position: 'absolute', left: `${(t / total) * 100}%`, top: 0, width: 1, height: 5, background: D.borderSoft }}>
            <span style={{ position: 'absolute', left: 3, top: 5, fontSize: 8, color: D.textLow, fontFamily: MONO }}>{t}s</span>
          </span>
        ))}
        <span
          style={{
            position: 'absolute', left: '82%', top: -2, bottom: 0, width: 1.5,
            background: D.accent, boxShadow: `0 0 8px ${D.accent}`,
          }}
        >
          <span style={{ position: 'absolute', left: -3.5, top: -4, borderLeft: '4px solid transparent', borderRight: '4px solid transparent', borderTop: `5px solid ${D.accent}` }} />
        </span>
      </div>
    </div>
  );
}

/* ---------- board ---------- */

export default function DramaBoard({ progress = 1, fullWidth = false }: { progress?: number; fullWidth?: boolean }) {
  const p = progress;
  const isMobile = useIsMobile();
  const frameP = ease(seg(p, 0, 0.08));
  const headP = ease(seg(p, 0.06, 0.18));
  const cardP = ease(seg(p, 0.12, 0.26));
  const actionP = ease(seg(p, 0.5, 0.62));
  const tipP = ease(seg(p, 0.84, 0.97));

  return (
    <StageFrame fullWidth={fullWidth}>
      <div
        style={{
          fontFamily: FONT,
          background: `radial-gradient(120% 90% at 10% 0%, ${D.glowBlue}, transparent 55%), linear-gradient(160deg, ${D.bgDeep}, #05101F)`,
          border: `1px solid ${D.borderSoft}`,
          borderRadius: 18,
          overflow: 'hidden',
          contain: 'layout style',
          opacity: frameP,
          transform: `translateY(${(1 - frameP) * 40}px) scale(${0.96 + frameP * 0.04})`,
          boxShadow: '0 4px 12px rgba(0,0,0,0.32), 0 28px 72px rgba(0,0,0,0.42)',
        }}
      >
        {/* window bar — pinned to 46px so it can never drift from the live
            stage's bar height */}
        <div
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            height: isMobile ? undefined : 46, boxSizing: 'border-box',
            padding: isMobile ? '12px 18px' : '0 18px',
            borderBottom: `1px solid ${D.borderSoft}`,
            background: 'rgba(0,0,0,0.22)',
          }}
        >
          {['#E5484D', '#E8C35A', '#7BC47F'].map((c) => (
            <span key={c} style={{ width: 10, height: 10, borderRadius: 5, background: c, opacity: 0.85 }} />
          ))}
          <span style={{ marginLeft: 10, display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <DramaMark size={11.5} />
            <span className="drama-title-cap" style={{ fontSize: 11, color: D.textMid, letterSpacing: '0.08em' }}>· AI 短剧创作工作台</span>
          </span>
          <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10, color: D.textLow, letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>
            <Sparkles size={11} color={D.accent} /> AI 工作流运行中
          </span>
        </div>

        {/* body — desktop height pinned to DRX_BODY_H so the poster canvas
            matches the live stage exactly; the timeline strip flex-absorbs
            any slack below the scenes row */}
        <div style={{ display: 'flex', height: isMobile ? undefined : DRX_BODY_H }}>
          {/* gate rail */}
          <div
            className="drama-rail"
            style={{
              width: 168, flexShrink: 0, padding: '22px 16px',
              borderRight: `1px solid ${D.borderSoft}`,
              background: 'rgba(0,0,0,0.16)',
            }}
          >
            <div style={{ fontSize: 12, color: D.textHi, marginBottom: 18, letterSpacing: '0.06em' }}>短剧生产管线</div>
            {DSTEPS.map((s, i) => {
              const stepP = seg(p, 0.1 + i * 0.16, 0.24 + i * 0.16);
              const done = stepP > 0.6;
              return (
                <div key={s} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', position: 'relative', paddingBottom: 22 }}>
                  {i < DSTEPS.length - 1 && (
                    <span style={{ position: 'absolute', left: 11, top: 26, bottom: 0, width: 1, background: done ? D.accent + '55' : D.borderSoft }} />
                  )}
                  <span
                    style={{
                      width: 22, height: 22, borderRadius: 11, flexShrink: 0,
                      border: `1.5px solid ${done ? D.accent : D.border}`,
                      background: done ? D.accentDim : 'transparent',
                      color: done ? D.accent : D.textLow,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 10.5, transition: `all 0.3s ${EASE_EXPO}`,
                    }}
                  >
                    {done ? <Check size={11} /> : i + 1}
                  </span>
                  <span style={{ fontSize: 12, color: done ? D.textHi : D.textLow, paddingTop: 3, transition: `color 0.3s ${EASE_EXPO}` }}>{s}</span>
                </div>
              );
            })}
          </div>

          {/* main stage */}
          <div style={{ flex: 1, padding: isMobile ? '12px 14px 14px' : '16px 20px 16px', display: 'flex', flexDirection: 'column', gap: isMobile ? 8 : 10, minWidth: 0 }}>
            {/* episode header */}
            <div style={{ opacity: headP, transform: `translateY(${(1 - headP) * 14}px)` }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: isMobile ? 15 : 18, color: D.textHi, fontWeight: 600, letterSpacing: '0.02em' }}>
                  {BOARD.episode}
                </span>
                <span style={{ fontSize: 10.5, color: D.accent, letterSpacing: '0.06em' }}>{BOARD.project} · 主版本</span>
              </div>
              <div style={{ fontSize: isMobile ? 10.5 : 12, color: D.textMid, marginTop: 4 }}>
                60 秒三段式样片 · 所有进度由当前镜头版本聚合
              </div>
            </div>

            {/* progress card */}
            <div
              style={{
                background: D.bgCard, border: `1px solid ${D.borderSoft}`, borderRadius: 12,
                padding: isMobile ? '12px 14px' : '14px 18px',
                display: 'flex', alignItems: 'center', gap: isMobile ? 12 : 20,
                opacity: cardP, transform: `translateY(${(1 - cardP) * 18}px)`,
                boxShadow: '0 1px 2px rgba(0,0,0,0.22), 0 6px 16px rgba(0,0,0,0.2)',
              }}
            >
              <Ring p={p} />
              <div style={{ minWidth: 0, flex: isMobile ? 1 : undefined }}>
                <div style={{ fontSize: 9.5, color: D.info, letterSpacing: '0.1em', marginBottom: 4 }}>当前进度</div>
                <div style={{ fontSize: isMobile ? 13 : 14.5, color: D.textHi, fontWeight: 600 }}>{BOARD.headline}</div>
                <div className="drama-subline" style={{ fontSize: isMobile ? 10 : 11, color: D.textMid, marginTop: 4, lineHeight: 1.6 }}>
                  {BOARD.subline}
                </div>
              </div>
              {/* stats */}
              <div
                className="drama-stats"
                style={{
                  marginLeft: 'auto', display: 'flex', alignItems: 'stretch',
                  borderLeft: `1px solid ${D.borderSoft}`,
                }}
              >
                {BOARD.stats.map((st, i) => {
                  const stP = ease(seg(p, 0.3 + i * 0.06, 0.42 + i * 0.06));
                  return (
                    <div
                      key={st.k}
                      style={{
                        padding: '2px 14px', display: 'flex', flexDirection: 'column', gap: 3,
                        borderRight: i < BOARD.stats.length - 1 ? `1px solid ${D.borderSoft}` : 'none',
                        opacity: stP, transform: `translateY(${(1 - stP) * 12}px)`,
                        minWidth: 64,
                      }}
                    >
                      <span style={{ fontSize: 9, color: D.textLow, letterSpacing: '0.1em' }}>{st.k}</span>
                      <span style={{ fontSize: 15, fontWeight: 700, color: D.textHi, fontFamily: MONO, whiteSpace: 'nowrap' }}>{st.v}</span>
                      <span style={{ fontSize: 8.5, color: D.textLow, whiteSpace: 'nowrap' }}>{st.s}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* next best action */}
            <div
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                background: `linear-gradient(120deg, ${D.blue}, #15477F)`,
                borderRadius: 12, padding: isMobile ? '9px 14px' : '10px 18px',
                opacity: actionP, transform: `translateY(${(1 - actionP) * 16}px)`,
                boxShadow: '0 4px 14px rgba(29,95,173,0.3)',
              }}
            >
              <Sparkles size={14} color={D.accent} style={{ flexShrink: 0 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: isMobile ? 11.5 : 12.5, color: D.textHi, fontWeight: 600 }}>
                  下一步最佳动作 · {BOARD.nextAction}
                </div>
                <div className="drama-subline" style={{ fontSize: isMobile ? 9 : 10, color: 'rgba(242,248,255,0.75)', marginTop: 2 }}>
                  {BOARD.nextNote}
                </div>
              </div>
              <span
                style={{
                  marginLeft: 'auto', flexShrink: 0,
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  fontSize: 11, fontWeight: 600, color: D.bgDeep,
                  background: D.textHi, borderRadius: 9, padding: '6px 14px', whiteSpace: 'nowrap',
                }}
              >
                {BOARD.nextCta} <ArrowRight size={12} />
              </span>
            </div>

            {/* scenes + side column */}
            <div className="drama-scenes" style={{ display: 'flex', gap: isMobile ? 8 : 10, alignItems: 'stretch' }}>
              {BOARD.scenes.map((_, i) => (
                <SceneCard key={i} index={i} p={p} />
              ))}
              {/* AI suggestion — the board's signature card */}
              <div
                className="drama-tip"
                style={{
                  flex: '0 0 228px',
                  background: D.bgCard, border: `1px solid ${D.accent}44`,
                  borderRadius: 12, padding: '12px 14px',
                  display: 'flex', flexDirection: 'column', gap: 7,
                  opacity: tipP, transform: `translateY(${(1 - tipP) * 20}px)`,
                  boxShadow: '0 1px 2px rgba(0,0,0,0.22), 0 6px 16px rgba(0,0,0,0.2)',
                }}
              >
                <span
                  style={{
                    alignSelf: 'flex-start',
                    fontSize: 9, color: D.info, letterSpacing: '0.08em',
                    background: D.infoDim, border: `1px solid rgba(143,180,232,0.3)`,
                    borderRadius: 6, padding: '2px 8px', whiteSpace: 'nowrap',
                  }}
                >
                  {BOARD.aiTip.tag}
                </span>
                <span style={{ fontSize: 12.5, color: D.textHi, fontWeight: 600, lineHeight: 1.45 }}>
                  {BOARD.aiTip.text}
                </span>
                <span style={{ fontSize: 10, color: D.textMid, lineHeight: 1.65 }}>
                  {BOARD.aiTip.detail}
                </span>
              </div>
            </div>

            {/* storyboard timeline — fills the remaining body height so the
                poster canvas totals bar 46 + DRX_BODY_H + border 2 */}
            <TimelineStrip p={p} />
          </div>
        </div>

        <style>{`
          @media (max-width: 767px) {
            .drama-rail { display: none; }
            .drama-title-cap { display: none; }
            /* !important: the stats row carries inline display:flex, which
               otherwise beats this rule and squeezes the headline column to
               one character per line on the phone canvas */
            .drama-stats { display: none !important; }
            .drama-scenes { flex-direction: column; }
            .drama-tip { flex: none !important; }
            .drama-subline { display: none; }
            /* phone canvases size the body by content, so the strip needs a
               fixed height — its desktop flex-filler would collapse here */
            .drama-timeline { flex: none !important; height: 150px; }
            .drama-timeline-cap { display: none; }
          }
        `}</style>
      </div>
    </StageFrame>
  );
}
