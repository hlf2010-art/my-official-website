import {
  FileText, Table2, Image as ImageIcon, Mic, FileStack,
  Check, Download, Sparkles,
} from 'lucide-react';
import { B, FONT, BSTEPS, FRAGS, OUTLINE, DECISION } from './briefingData';

/* ---------- helpers ---------- */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const ICONS = {
  doc: FileText,
  sheet: Table2,
  img: ImageIcon,
  mic: Mic,
  pdf: FileStack,
};

/* ---------- act 1: fragment chip ---------- */

function FragChip({ index, p }: { index: number; p: number }) {
  const f = FRAGS[index];
  const Icon = ICONS[f.icon];
  const enter = ease(seg(p, 0.1 + index * 0.025, 0.2 + index * 0.025));
  const tidy = ease(seg(p, 0.24 + index * 0.03, 0.34 + index * 0.03));
  const x = lerp(f.sx, f.tx, tidy);
  const y = lerp(f.sy, f.ty, tidy);
  const r = lerp(f.sr, 0, tidy);
  return (
    <div
      style={{
        position: 'absolute',
        left: `${x}%`,
        top: `${y}%`,
        transform: `rotate(${r}deg) translateY(${(1 - enter) * 30}px)`,
        opacity: enter,
        background: B.bgCard,
        border: `1px solid ${tidy > 0.6 ? B.border : B.borderSoft}`,
        borderRadius: 10,
        padding: '10px 12px',
        width: '29%',
        minWidth: 150,
        transition: 'border-color 0.3s',
        boxShadow: tidy < 0.5 ? '0 10px 30px rgba(0,0,0,0.35)' : 'none',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Icon size={14} color={B.accent} style={{ flexShrink: 0 }} />
        <span style={{ fontSize: 12, color: B.textHi, fontFamily: FONT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {f.name}
        </span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
        <span style={{ fontSize: 10, color: B.textLow, fontFamily: FONT }}>{f.meta}</span>
        <span
          style={{
            fontSize: 9.5, fontFamily: FONT, padding: '1px 8px', borderRadius: 5,
            color: B.accent, background: B.accentDim, border: `1px solid ${B.accent}44`,
            opacity: seg(tidy, 0.55, 0.9), whiteSpace: 'nowrap',
          }}
        >
          {f.tag}
        </span>
      </div>
    </div>
  );
}

/* ---------- act 2: outline row ---------- */

function OutlineRowView({ index, p }: { index: number; p: number }) {
  const row = OUTLINE[index];
  const enter = ease(seg(p, 0.46 + index * 0.045, 0.55 + index * 0.045));
  const spotlight = row.flagship ? seg(p, 0.68, 0.74) * (1 - seg(p, 0.86, 0.9)) : 0;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        padding: '10px 14px',
        borderRadius: 10,
        background: spotlight > 0.2 ? B.bgCardHover : B.bgCard,
        border: `1px solid ${spotlight > 0.3 ? B.accent + 'AA' : B.borderSoft}`,
        boxShadow: spotlight > 0.05 ? `0 10px 34px rgba(229,180,91,${(0.1 * spotlight).toFixed(3)})` : 'none',
        opacity: enter,
        transform: `translateY(${(1 - enter) * 24}px)`,
        transition: 'border-color 0.3s, box-shadow 0.3s, background 0.3s',
      }}
    >
      <span style={{ fontSize: 15, color: B.accent, fontFamily: `'Cormorant Garamond', serif`, fontWeight: 500, minWidth: 26 }}>
        {row.no}
      </span>
      <span style={{ fontSize: 13, color: B.textHi, fontFamily: FONT, fontWeight: 500 }}>{row.title}</span>
      <span
        style={{
          fontSize: 9.5, fontFamily: FONT, padding: '2px 8px', borderRadius: 5,
          color: B.info, background: 'rgba(127,168,224,0.12)', border: '1px solid rgba(127,168,224,0.3)',
          whiteSpace: 'nowrap',
        }}
      >
        {row.type}
      </span>
      {row.flagship && spotlight > 0.4 && (
        <span
          style={{
            fontSize: 9.5, fontFamily: FONT, padding: '2px 8px', borderRadius: 5,
            color: B.accent, background: B.accentDim, border: `1px solid ${B.accent}66`,
            whiteSpace: 'nowrap', animation: 'briefing-pulse 1s ease-in-out infinite',
          }}
        >
          {DECISION.badge}
        </span>
      )}
      <span style={{ marginLeft: 'auto', fontSize: 10, color: B.textLow, fontFamily: FONT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '34%' }}>
        {row.note}
      </span>
    </div>
  );
}

/* ---------- act 3: decision panel + export ---------- */

function DecisionPanel({ p }: { p: number }) {
  const enter = ease(seg(p, 0.72, 0.8));
  const chosen = seg(p, 0.8, 0.84);
  const pressed = seg(p, 0.85, 0.87) > 0 && seg(p, 0.87, 0.89) === 0;
  const stamped = seg(p, 0.875, 0.9);
  if (enter <= 0) return null;
  return (
    <div
      style={{
        marginTop: 10,
        background: B.bgCard,
        border: `1px solid ${stamped > 0.5 ? B.green + '66' : B.accent + '55'}`,
        borderRadius: 12,
        padding: '12px 14px',
        opacity: enter,
        transform: `translateY(${(1 - enter) * 20}px)`,
        transition: 'border-color 0.4s',
        position: 'relative',
      }}
    >
      <div style={{ fontSize: 11, color: B.textMid, fontFamily: FONT, marginBottom: 10 }}>
        第 03 页「推荐路径与代价」— 选择版式
      </div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'stretch' }}>
        {/* option A — split layout wireframe */}
        {[
          { key: 'A', label: DECISION.optionA, split: true },
          { key: 'B', label: DECISION.optionB, split: false },
        ].map((opt) => {
          const active = opt.key === 'A' && chosen > 0.5;
          return (
            <div
              key={opt.key}
              style={{
                flex: 1,
                border: `1.5px solid ${active ? B.accent : B.borderSoft}`,
                background: active ? B.accentDim : 'rgba(0,0,0,0.2)',
                borderRadius: 9,
                padding: 8,
                transition: 'all 0.3s',
              }}
            >
              <div style={{ display: 'flex', gap: 4, height: 34, marginBottom: 6 }}>
                {opt.split ? (
                  <>
                    <div style={{ flex: 1.2, background: `${B.accent}33`, borderRadius: 3 }} />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <div style={{ flex: 1, background: 'rgba(255,255,255,0.09)', borderRadius: 2 }} />
                      <div style={{ flex: 1, background: 'rgba(255,255,255,0.09)', borderRadius: 2 }} />
                      <div style={{ flex: 1, background: 'rgba(255,255,255,0.09)', borderRadius: 2 }} />
                    </div>
                  </>
                ) : (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <div style={{ flex: 2, background: 'rgba(255,255,255,0.09)', borderRadius: 2 }} />
                    <div style={{ flex: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 2 }} />
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    width: 11, height: 11, borderRadius: 6,
                    border: `1.5px solid ${active ? B.accent : B.textLow}`,
                    background: active ? B.accent : 'transparent',
                    transition: 'all 0.25s',
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: 10, color: active ? B.textHi : B.textMid, fontFamily: FONT }}>
                  {opt.key} · {opt.label}
                </span>
              </div>
            </div>
          );
        })}
        {/* confirm button / stamp */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 96 }}>
          {stamped > 0.5 ? (
            <span
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                fontSize: 11, fontFamily: FONT, fontWeight: 600,
                color: B.accent, border: `1.5px solid ${B.accent}`,
                borderRadius: 8, padding: '6px 12px',
                transform: `rotate(-6deg) scale(${lerp(1.4, 1, ease(stamped))})`,
                opacity: stamped,
              }}
            >
              <Check size={12} /> {DECISION.stamped}
            </span>
          ) : (
            <span
              style={{
                fontSize: 11, fontFamily: FONT, fontWeight: 600,
                color: '#FFFFFF', background: B.green,
                borderRadius: 16, padding: '7px 16px',
                transform: pressed ? 'scale(0.88)' : 'scale(1)',
                filter: pressed ? 'brightness(1.25)' : 'none',
                transition: 'transform 0.15s, filter 0.15s',
                whiteSpace: 'nowrap',
              }}
            >
              {DECISION.confirm}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- main board (showcase only) ---------- */

export default function BriefingBoard({ progress = 1 }: { progress?: number }) {
  const p = progress;
  const frameP = ease(seg(p, 0, 0.08));
  const act1Out = 1 - seg(p, 0.4, 0.47);
  const act2In = seg(p, 0.43, 0.5);
  const exportP = ease(seg(p, 0.9, 0.96));
  const demoStep = p > 0.88 ? 3 : p > 0.7 ? 2 : p > 0.42 ? 1 : 0;

  return (
    <div
      style={{
        fontFamily: FONT,
        background: `radial-gradient(120% 90% at 10% 0%, ${B.glowGreen}, transparent 55%), linear-gradient(160deg, ${B.bgDeep}, #090F0C)`,
        border: `1px solid ${B.borderSoft}`,
        borderRadius: 18,
        overflow: 'hidden',
        opacity: frameP,
        transform: `translateY(${(1 - frameP) * 40}px) scale(${0.96 + frameP * 0.04})`,
        boxShadow: '0 30px 80px rgba(0,0,0,0.5)',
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
        <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10, color: B.textLow, letterSpacing: '0.08em' }}>
          <Sparkles size={11} color={B.accent} /> AI 工作流运行中
        </span>
      </div>

      <div style={{ display: 'flex' }}>
        {/* step rail */}
        <div
          className="briefing-rail"
          style={{
            width: 168, flexShrink: 0, padding: '22px 16px',
            borderRight: `1px solid ${B.borderSoft}`,
            background: 'rgba(0,0,0,0.16)',
          }}
        >
          <div style={{ fontSize: 12, color: B.textHi, marginBottom: 18, letterSpacing: '0.06em' }}>初稿生产流程</div>
          {BSTEPS.map((s, i) => {
            const active = i <= demoStep;
            return (
              <div key={s} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', position: 'relative', paddingBottom: 22 }}>
                {i < BSTEPS.length - 1 && (
                  <span style={{ position: 'absolute', left: 11, top: 26, bottom: 0, width: 1, background: active ? B.accent + '55' : B.borderSoft }} />
                )}
                <span
                  style={{
                    width: 22, height: 22, borderRadius: 11, flexShrink: 0,
                    border: `1.5px solid ${active ? B.accent : B.border}`,
                    background: active ? B.accentDim : 'transparent',
                    color: active ? B.accent : B.textLow,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 10.5, transition: 'all 0.3s',
                  }}
                >
                  {i < demoStep ? <Check size={11} /> : i + 1}
                </span>
                <span style={{ fontSize: 12, color: active ? B.textHi : B.textLow, paddingTop: 3, transition: 'color 0.3s' }}>{s}</span>
              </div>
            );
          })}
        </div>

        {/* main stage */}
        <div style={{ flex: 1, padding: '22px 22px 18px', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <div style={{ opacity: seg(p, 0.04, 0.12), marginBottom: 14 }}>
            <div style={{ fontSize: 'clamp(16px, 1.8vw, 22px)', color: B.textHi, fontWeight: 600, letterSpacing: '0.02em' }}>
              把碎片素材给我，还你一份有逻辑的初稿
            </div>
            <div style={{ fontSize: 12.5, color: B.textMid, marginTop: 6 }}>
              素材自动整理 · 大纲自动生成 · 高价值页面永远由人确认
            </div>
          </div>

          {/* act stage — fixed height, layers crossfade */}
          <div style={{ position: 'relative', height: 300 }}>
            {/* act 1: fragments */}
            <div style={{ position: 'absolute', inset: 0, opacity: act1Out, pointerEvents: 'none' }}>
              <div style={{ fontSize: 10.5, color: B.textLow, fontFamily: FONT, letterSpacing: '0.1em', marginBottom: 6 }}>
                {p < 0.24 ? '素材箱 · 未整理' : '素材箱 · 已归类'}
              </div>
              <div style={{ position: 'relative', height: 268 }}>
                {FRAGS.map((f, i) => (
                  <FragChip key={f.id} index={i} p={p} />
                ))}
              </div>
            </div>

            {/* act 2+3: outline & decision */}
            <div
              style={{
                position: 'absolute', inset: 0,
                opacity: act2In,
                transform: `translateY(${(1 - ease(act2In)) * 26}px)`,
                display: 'flex', flexDirection: 'column', gap: 8,
                pointerEvents: 'none',
              }}
            >
              <div style={{ fontSize: 10.5, color: B.textLow, fontFamily: FONT, letterSpacing: '0.1em' }}>
                叙事大纲 · AI 生成
              </div>
              {OUTLINE.map((r, i) => (
                <OutlineRowView key={r.no} index={i} p={p} />
              ))}
            </div>
          </div>

          {/* decision + export — flows below the stage */}
          <DecisionPanel p={p} />
          {exportP > 0 && (
            <div
              style={{
                marginTop: 10,
                display: 'flex', alignItems: 'center', gap: 12,
                background: B.accentDim,
                border: `1px solid ${B.accent}55`,
                borderRadius: 12,
                padding: '11px 16px',
                opacity: exportP,
                transform: `translateY(${(1 - exportP) * 16}px)`,
              }}
            >
              <span style={{ fontSize: 12, color: B.textHi, fontFamily: FONT }}>{DECISION.exportReady}</span>
              <span
                style={{
                  marginLeft: 'auto',
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  fontSize: 12, fontFamily: FONT, fontWeight: 600,
                  color: '#FFFFFF', background: B.green,
                  borderRadius: 9, padding: '7px 16px', whiteSpace: 'nowrap',
                }}
              >
                {DECISION.exportCta} <Download size={13} />
              </span>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes briefing-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.55; }
        }
        @media (max-width: 720px) {
          .briefing-rail { display: none; }
        }
      `}</style>
    </div>
  );
}
