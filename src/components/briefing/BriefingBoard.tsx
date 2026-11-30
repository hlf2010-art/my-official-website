import {
  FileText, Table2, Image as ImageIcon, Mic, FileStack,
  Check, Download, MousePointer2,
} from 'lucide-react';
import { useIsMobile } from '../../hooks/useIsMobile';
import StageFrame from '../StageFrame';
import { B, FONT, BSTEPS, FRAGS, OUTLINE, DECISION, GEN_STEPS, PERSONAS } from './briefingData';
import type { Persona } from './briefingData';
import DeckBuddyLogo from './DeckBuddyLogo';

/* ---------- shared window bar ---------- */

/* Shared window-bar CSS — included by BOTH the poster board and the
   interactive stage's style tags, so the chrome's responsive rules can never
   diverge between the two. */
export const BRIX_BAR_CSS = `
  /* reserve clearance for the detail page's floating collapse pill
     (absolute, top:10 right:10, ~95px CN / ~135px EN) so the persona
     switch is never covered — applies at every width above 520 */
  .brix-persona-zone { margin-right: 148px; }
  @media (max-width: 767px) {
    /* !important: the brand span carries inline display:inline-flex,
       which otherwise beats this rule and pushes the persona switch
       clear out of the frame on narrow screens */
    .brix-brand { display: none !important; }
    .brix-persona-cap { display: none; }
  }
  @media (max-width: 520px) {
    /* two-row bar — the persona switch takes row 2 so row 1's right
       side stays free for the floating collapse pill; margin-top
       pushes row 2 below the pill's ~41px-tall float zone */
    .brix-bar { flex-wrap: wrap; }
    .brix-persona-zone { flex: 1 1 100%; order: 2; margin-right: 0; margin-top: 24px; }
  }
`;

/** Shared window bar — the poster and the live stage render the exact same
    chrome (lights, brand, persona switch), pinned to 45px on desktop so the
    facade swap always lands at zero height delta. The poster passes no
    onSwitch: the persona switch renders inert, purely as chrome. */
export function BrixWindowBar({
  persona = PERSONAS[1],
  onSwitch,
}: {
  persona?: Persona;
  onSwitch?: (p: Persona) => void;
}) {
  const isMobile = useIsMobile();
  const inert = !onSwitch;
  return (
    <div
      className="brix-bar"
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        height: isMobile ? undefined : 45, boxSizing: 'border-box',
        padding: isMobile ? '12px 18px' : '0 18px',
        borderBottom: `1px solid ${B.borderSoft}`,
        background: 'rgba(0,0,0,0.22)',
      }}
    >
      {['#E5484D', '#E8C35A', '#7BC47F'].map((c) => (
        <span key={c} style={{ width: 10, height: 10, borderRadius: 5, background: c, opacity: 0.85 }} />
      ))}
      <span className="brix-brand" style={{ marginLeft: 10, display: 'inline-flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap' }}>
        <DeckBuddyLogo variant="dark" size={11.5} />
        <span className="briefing-title-cap" style={{ fontSize: 11, color: B.textMid, letterSpacing: '0.08em' }}>· 高管叙事工作台</span>
      </span>
      <div
        className="brix-persona-zone"
        aria-hidden={inert || undefined}
        style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, pointerEvents: inert ? 'none' : undefined }}
      >
        <span className="brix-persona-cap" style={{ fontSize: 9.5, color: B.textLow, letterSpacing: '0.1em', whiteSpace: 'nowrap' }}>你的角色</span>
        <div style={{ display: 'flex', gap: 2, background: 'rgba(0,0,0,0.28)', borderRadius: 10, padding: 2, border: `1px solid ${B.borderSoft}` }}>
          {PERSONAS.map((p) => (
            <button
              key={p.id}
              onClick={onSwitch ? () => onSwitch(p) : undefined}
              tabIndex={inert ? -1 : undefined}
              style={{
                fontSize: 10.5, fontFamily: FONT, fontWeight: persona.id === p.id ? 600 : 400,
                color: persona.id === p.id ? '#FFFFFF' : B.textMid,
                background: persona.id === p.id ? B.green : 'transparent',
                border: 'none', borderRadius: 8, padding: '4px 12px', cursor: inert ? 'default' : 'pointer',
                transition: `color 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}`, whiteSpace: 'nowrap',
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- helpers ---------- */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/* Apple-like deceleration for UI transitions */
const EASE_EXPO = 'cubic-bezier(0.22, 1, 0.36, 1)';

const ICONS = {
  doc: FileText,
  sheet: Table2,
  img: ImageIcon,
  mic: Mic,
  pdf: FileStack,
};

/* full deck length referenced across the story */
const TOTAL = 18;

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
        transition: `border-color 0.3s ${EASE_EXPO}, box-shadow 0.35s ${EASE_EXPO}`,
        boxShadow: tidy < 0.5 ? '0 1px 3px rgba(0,0,0,0.3), 0 12px 28px rgba(0,0,0,0.3)' : '0 1px 2px rgba(0,0,0,0.22), 0 5px 14px rgba(0,0,0,0.18)',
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
            fontSize: 9.5, fontFamily: FONT, padding: '1px 8px', borderRadius: 6,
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
      className="briefing-outrow"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '7px 12px',
        borderRadius: 10,
        background: spotlight > 0.2 || row.flagship ? B.bgCardHover : B.bgCard,
        border: `1px solid ${spotlight > 0.3 ? B.accent + 'AA' : row.flagship ? B.accent + '44' : B.borderSoft}`,
        boxShadow: `${row.flagship ? `inset 2px 0 0 ${B.accent}99, ` : ''}${spotlight > 0.05 ? `0 1px 3px rgba(0,0,0,0.28), 0 10px 34px rgba(92,198,147,${(0.14 * spotlight).toFixed(3)})` : '0 1px 2px rgba(0,0,0,0.2), 0 4px 12px rgba(0,0,0,0.16)'}`,
        opacity: enter,
        transform: `translateY(${(1 - enter) * 24}px)`,
        transition: `border-color 0.3s ${EASE_EXPO}, box-shadow 0.35s ${EASE_EXPO}, background-color 0.3s ${EASE_EXPO}`,
      }}
    >
      <span style={{ fontSize: 15, color: B.accent, fontFamily: `'Geist', 'Noto Sans SC', 'PingFang SC', sans-serif`, fontWeight: 500, minWidth: 26 }}>
        {row.no}
      </span>
      <span className="briefing-outtitle" style={{ fontSize: 13, color: B.textHi, fontFamily: FONT, fontWeight: 500 }}>{row.title}</span>
      <span
        style={{
          fontSize: 9.5, fontFamily: FONT, padding: '2px 8px', borderRadius: 6,
          color: B.info, background: 'rgba(127,168,224,0.12)', border: '1px solid rgba(127,168,224,0.3)',
          whiteSpace: 'nowrap',
        }}
      >
        {row.type}
      </span>
      {row.flagship && spotlight > 0.4 && (
        <span
          style={{
            fontSize: 9.5, fontFamily: FONT, padding: '2px 8px', borderRadius: 6,
            color: B.accent, background: B.accentDim, border: `1px solid ${B.accent}66`,
            whiteSpace: 'nowrap', animation: 'briefing-pulse 1s ease-in-out infinite',
          }}
        >
          {DECISION.badge}
        </span>
      )}
      <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
        <span className="briefing-note" style={{ fontSize: 10, color: B.textLow, fontFamily: FONT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {row.note}
        </span>
        <span
          className="briefing-srcchip"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0,
            fontSize: 9, fontFamily: FONT, color: B.accent,
            background: B.accentDim, border: `1px solid ${B.accent}33`,
            borderRadius: 6, padding: '2px 7px', whiteSpace: 'nowrap',
          }}
        >
          <FileText size={9} /> {row.src}
        </span>
      </span>
    </div>
  );
}

/* ---------- act 3: decision panel + export ---------- */

/* ---------- act 3: real slide thumbnails + simulated cursor ---------- */

export function MiniSlide({ variant, dimmed, maxW = 360 }: { variant: 'A' | 'B'; dimmed: boolean; maxW?: number }) {
  return (
    <div
      style={{
        aspectRatio: '4 / 3',
        /* bound the thumbnail so wide stages (detail facade) and the pinned
           showcase agree on one panel height — the decision zone below is
           reserved against this size */
        maxWidth: maxW,
        margin: '0 auto',
        width: '100%',
        background: '#FAFAF7',
        borderRadius: 6,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        padding: '7% 7% 5%',
        opacity: dimmed ? 0.45 : 1,
        transition: `opacity 0.4s ${EASE_EXPO}`,
        boxShadow: '0 1px 2px rgba(0,0,0,0.3), 0 8px 20px rgba(0,0,0,0.28)',
      }}
    >
      <div style={{ fontSize: 7.5, fontWeight: 700, color: '#1A1D1A', fontFamily: FONT, lineHeight: 1.35 }}>
        {variant === 'A' ? '推荐路径 B：先压毛利换份额，三年反超' : '路径 B 累计收益曲线：第三年转正'}
      </div>
      <div style={{ width: 22, height: 2, background: '#147B58', margin: '4px 0 6px' }} />
      {variant === 'A' ? (
        <div style={{ flex: 1, display: 'flex', gap: '6%' }}>
          <div style={{ flex: 0.95, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 6, color: '#FFFFFF', background: '#147B58', borderRadius: 3, padding: '2px 5px', alignSelf: 'flex-start', fontFamily: FONT }}>观点</span>
            {['以 -18% 毛利切入头部客户', '次年产能爬坡摊薄成本', '第三年份额红利兑现'].map((t) => (
              <div key={t} style={{ display: 'flex', gap: 3, alignItems: 'flex-start' }}>
                <span style={{ width: 3, height: 3, borderRadius: 2, background: '#147B58', marginTop: 3, flexShrink: 0 }} />
                <span style={{ fontSize: 5.5, color: '#3A3F3A', fontFamily: FONT, lineHeight: 1.5 }}>{t}</span>
              </div>
            ))}
          </div>
          <div style={{ flex: 1.05, borderLeft: '1px solid #E3E6E1', paddingLeft: '6%' }}>
            <svg width="100%" height="100%" viewBox="0 0 100 60" preserveAspectRatio="none">
              <line x1="4" y1="50" x2="98" y2="50" stroke="#C9CFC7" strokeWidth="1" />
              {[[10, 16, 24, 10], [38, 24, 32, 16], [66, 34, 40, 24]].map(([x, h1, h2, h3], i) => (
                <g key={i}>
                  <rect x={x} y={50 - h1} width="7" height={h1} fill="#147B58" />
                  <rect x={x + 8.5} y={50 - h2} width="7" height={h2} fill="#5CC693" />
                  <rect x={x + 17} y={50 - h3} width="7" height={h3} fill="#C9CFC7" />
                </g>
              ))}
            </svg>
          </div>
        </div>
      ) : (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#147B58', fontFamily: `'Geist', 'Noto Sans SC', 'PingFang SC', sans-serif` }}>¥2.4M</span>
            <span style={{ fontSize: 5.5, color: '#6B7268', fontFamily: FONT }}>第三年累计净收益转正</span>
          </div>
          <svg width="100%" height="72%" viewBox="0 0 200 56" preserveAspectRatio="none">
            <line x1="0" y1="30" x2="200" y2="30" stroke="#C9CFC7" strokeWidth="1" strokeDasharray="3 3" />
            {[18, 12, 8, 10, 16, 24].map((h, i) => (
              <rect key={i} x={8 + i * 33} y={i >= 3 ? 30 - h : 30} width="20" height={h} fill={i >= 3 ? '#147B58' : '#C96A5A'} rx="1" />
            ))}
            <polyline points="18,26 51,24 84,22 117,16 150,9 183,3" fill="none" stroke="#147B58" strokeWidth="1.5" />
          </svg>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, borderTop: '1px solid rgba(26,29,26,0.1)', paddingTop: 3, fontSize: 4.5, color: '#9AA09A', fontFamily: FONT }}>
        <span>来源：访谈纪要.docx · 语音备忘 2'31'' · 市场数据.xlsx</span>
        <span>03</span>
      </div>
    </div>
  );
}

/* simulated cursor — keyframed glide, click dips and ripples */
const CURSOR_KEYS = [
  { p: 0.745, x: 92, y: 112, o: 0 },
  { p: 0.775, x: 60, y: 80, o: 1 },
  { p: 0.815, x: 22, y: 56, o: 1 },
  { p: 0.84, x: 22, y: 56, o: 1 },
  { p: 0.872, x: 90, y: 56, o: 1 },
  { p: 0.895, x: 90, y: 56, o: 1 },
  { p: 0.94, x: 62, y: 28, o: 0 },
  { p: 1.01, x: 62, y: 28, o: 0 },
];

function cursorAt(p: number) {
  for (let i = 0; i < CURSOR_KEYS.length - 1; i++) {
    const a = CURSOR_KEYS[i];
    const b = CURSOR_KEYS[i + 1];
    if (p <= b.p) {
      const t = ease(clamp01((p - a.p) / (b.p - a.p)));
      return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), o: lerp(a.o, b.o, t) };
    }
  }
  return CURSOR_KEYS[CURSOR_KEYS.length - 1];
}

function DecisionPanel({ p }: { p: number }) {
  const isMobile = useIsMobile();
  const enter = ease(seg(p, 0.72, 0.79));
  const chosen = seg(p, 0.81, 0.835) > 0.5;
  const click1 = p >= 0.812 && p < 0.836;
  const press = p >= 0.868 && p < 0.892;
  const stamped = seg(p, 0.885, 0.9);
  const rip1 = seg(p, 0.812, 0.852);
  const rip2 = seg(p, 0.868, 0.908);
  const reasonOp = seg(p, 0.775, 0.81); // candidates argue their case as the cursor weighs them
  const cur = cursorAt(p);
  if (enter <= 0) return null;
  return (
    <div
      style={{
        marginTop: isMobile ? 6 : 8,
        background: B.bgCard,
        border: `1px solid ${stamped > 0.5 ? B.green + '66' : B.accent + '55'}`,
        borderRadius: 12,
        padding: isMobile ? '6px 12px' : '8px 12px',
        opacity: enter,
        transform: `translateY(${(1 - enter) * 20}px)`,
        transition: `border-color 0.4s ${EASE_EXPO}`,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* panel header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: isMobile ? 4 : 6 }}>
        <span style={{ fontSize: 11.5, color: B.textHi, fontFamily: FONT, fontWeight: 600 }}>第 03 页 · 决策页</span>
        <span style={{ fontSize: 10, color: B.textMid, fontFamily: FONT }}>推荐路径与代价</span>
        <span
          style={{
            marginLeft: 'auto', fontSize: 9, fontFamily: FONT, padding: '2px 8px', borderRadius: 6,
            color: B.info, background: 'rgba(127,168,224,0.1)', border: '1px solid rgba(127,168,224,0.28)',
            whiteSpace: 'nowrap',
          }}
        >
          AI 排版 · 2 个候选
        </span>
      </div>

      <div className="briefing-options" style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
        {(['A', 'B'] as const).map((key) => {
          const active = key === 'A' && chosen;
          return (
            <div
              key={key}
              style={{
                flex: 1,
                minWidth: 0,
                position: 'relative',
                border: `1.5px solid ${active ? B.accent : B.borderSoft}`,
                background: active ? B.accentDim : 'rgba(0,0,0,0.2)',
                borderRadius: 10,
                padding: 6,
                transition: `border-color 0.3s ${EASE_EXPO}, background-color 0.3s ${EASE_EXPO}`,
              }}
            >
              <div className="mslide-cap">
                <MiniSlide variant={key} dimmed={key === 'B' && chosen} maxW={188} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                <span
                  style={{
                    width: 11, height: 11, borderRadius: 6,
                    border: `1.5px solid ${active ? B.accent : B.textLow}`,
                    background: active ? B.accent : 'transparent',
                    transition: `border-color 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}`,
                    flexShrink: 0,
                  }}
                />
                <span className="briefing-optlabel" style={{ fontSize: 10, color: active ? B.textHi : B.textMid, fontFamily: FONT }}>
                  {key} · {key === 'A' ? DECISION.optionA : DECISION.optionB}
                </span>
                <span className="briefing-arc" style={{ marginLeft: 'auto', fontSize: 8.5, color: B.textLow, fontFamily: FONT, whiteSpace: 'nowrap' }}>
                  4:3 · v3
                </span>
              </div>
              <div
                className="briefing-reason"
                style={{
                  fontSize: 8.5, color: B.textLow, fontFamily: FONT, lineHeight: 1.5,
                  marginTop: 2, paddingLeft: 17, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  opacity: reasonOp,
                }}
              >
                {key === 'A' ? DECISION.reasonA : DECISION.reasonB}
              </div>
              {active && (
                <span
                  style={{
                    position: 'absolute', top: -8, right: 10,
                    fontSize: 9, fontFamily: FONT, fontWeight: 600,
                    color: '#FFFFFF', background: B.green,
                    borderRadius: 6, padding: '2px 8px',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.32), 0 5px 14px rgba(0,0,0,0.3)',
                  }}
                >
                  当前版式
                </span>
              )}
            </div>
          );
        })}

        {/* confirm — disabled until a layout is chosen */}
        <div className="briefing-confirm" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 104 }}>
          {stamped > 0.5 ? (
            <span
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                fontSize: 10.5, fontFamily: FONT, fontWeight: 600,
                color: B.accent, border: `1.5px solid ${B.accent}`,
                borderRadius: 8, padding: '6px 12px',
                transform: `rotate(-7deg) scale(${lerp(1.4, 1, ease(stamped))})`,
                opacity: stamped,
                whiteSpace: 'nowrap',
              }}
            >
              <Check size={12} /> {DECISION.stamped}
            </span>
          ) : (
            <span
              style={{
                fontSize: 11, fontFamily: FONT, fontWeight: 600,
                color: chosen ? '#FFFFFF' : B.textLow,
                background: chosen ? B.green : 'rgba(255,255,255,0.07)',
                borderRadius: 16, padding: '7px 16px',
                transform: press ? 'scale(0.94)' : 'scale(1)',
                filter: press ? 'brightness(1.18)' : 'none',
                transition: `transform 0.24s ${EASE_EXPO}, filter 0.24s ${EASE_EXPO}, color 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}`,
                whiteSpace: 'nowrap',
              }}
            >
              {chosen ? '确认并应用' : '选择版式后继续'}
            </span>
          )}
        </div>
      </div>

      {/* source trail — which raw materials fed this page, citations verified */}
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap',
          marginTop: isMobile ? 4 : 6, paddingTop: isMobile ? 4 : 6, borderTop: `1px solid ${B.borderSoft}`,
          opacity: enter,
        }}
      >
        <span className="briefing-srclabel" style={{ fontSize: 9, color: B.textLow, fontFamily: FONT, letterSpacing: '0.1em' }}>本頁素材來源</span>
        {DECISION.sources.map((s, i) => {
          const SrcIcon = [FileText, Table2, Mic][i];
          return (
            <span
              key={s}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                fontSize: 9, fontFamily: FONT, color: B.accent,
                background: B.accentDim, border: `1px solid ${B.accent}33`,
                borderRadius: 6, padding: '2px 7px', whiteSpace: 'nowrap',
              }}
            >
              <SrcIcon size={9} /> {s}
            </span>
          );
        })}
        <span className="briefing-checked" style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9, color: B.textMid, fontFamily: FONT, whiteSpace: 'nowrap' }}>
          <Check size={10} color={B.accent} /> {DECISION.checked}
        </span>
      </div>

      {/* click ripples — hidden on mobile (stacked layout shifts positions) */}
      {!isMobile &&
        [
          { r: rip1, x: 22, y: 56 },
          { r: rip2, x: 90, y: 56 },
        ].map(
        (rip, i) =>
          rip.r > 0 &&
          rip.r < 1 && (
            <span
              key={i}
              style={{
                position: 'absolute', left: `${rip.x}%`, top: `${rip.y}%`,
                width: 20, height: 20, borderRadius: 10,
                border: `1.5px solid ${B.accent}`,
                transform: `translate(-50%, -50%) scale(${(0.4 + rip.r * 1.8).toFixed(3)})`,
                opacity: 1 - rip.r,
                pointerEvents: 'none', zIndex: 3,
              }}
            />
          )
      )}

      {/* simulated cursor — desktop only */}
      {!isMobile && cur.o > 0.01 && (
        <div
          style={{
            position: 'absolute', left: `${cur.x}%`, top: `${cur.y}%`,
            opacity: cur.o,
            transform: `scale(${click1 || press ? 0.74 : 1})`,
            transformOrigin: 'top left',
            transition: `transform 0.16s ${EASE_EXPO}`,
            pointerEvents: 'none', zIndex: 4,
            filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.6))',
          }}
        >
          <MousePointer2 size={17} color="#0C1511" fill="#FFFFFF" />
        </div>
      )}
    </div>
  );
}

/* ---------- main board (showcase only) ---------- */

export default function BriefingBoard({ progress = 1 }: { progress?: number }) {
  const p = progress;
  const isMobile = useIsMobile();
  const frameP = ease(seg(p, 0, 0.08));
  const act1Out = 1 - seg(p, 0.4, 0.47);
  const act2In = seg(p, 0.43, 0.5);
  const exportP = ease(seg(p, 0.9, 0.96));
  const demoStep = p > 0.88 ? 3 : p > 0.7 ? 2 : p > 0.42 ? 1 : 0;

  /* step-by-step generation language — the same voice as the live demo */
  const draftPages = Math.round(seg(p, 0.47, 0.68) * TOTAL);
  const exportPages = Math.round(seg(p, 0.9, 0.955) * TOTAL);
  const renderDone = p >= 0.955;
  const stepIdx = p < 0.54 ? 0 : p < 0.62 ? 1 : 2;

  return (
    <StageFrame fullWidth>
    <div
      style={{
        fontFamily: FONT,
        background: `radial-gradient(120% 90% at 10% 0%, ${B.glowGreen}, transparent 55%), linear-gradient(160deg, ${B.bgDeep}, #090F0C)`,
        border: `1px solid ${B.borderSoft}`,
        borderRadius: 18,
        overflow: 'hidden',
        contain: 'layout style',
        opacity: frameP,
        transform: `translateY(${(1 - frameP) * 40}px) scale(${0.96 + frameP * 0.04})`,
        boxShadow: '0 4px 12px rgba(0,0,0,0.32), 0 28px 72px rgba(0,0,0,0.42)',
      }}
    >
      {/* window bar — shared chrome with the live stage (inert persona switch) */}
      <BrixWindowBar />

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
                    fontSize: 10.5, transition: `color 0.3s ${EASE_EXPO}, background-color 0.3s ${EASE_EXPO}, border-color 0.3s ${EASE_EXPO}`,
                  }}
                >
                  {i < demoStep ? <Check size={11} /> : i + 1}
                </span>
                <span style={{ fontSize: 12, color: active ? B.textHi : B.textLow, paddingTop: 3, transition: `color 0.3s ${EASE_EXPO}` }}>{s}</span>
              </div>
            );
          })}
        </div>

        {/* main stage */}
        <div style={{ flex: 1, padding: isMobile ? '12px 16px 12px' : '16px 20px 14px', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <div style={{ opacity: seg(p, 0.04, 0.12), marginBottom: isMobile ? 8 : 10 }}>
            {/* fixed px per tier — a vw clamp would resize with the viewport
                inside the fixed StageFrame canvas and break the locked AR */}
            <div style={{ fontSize: isMobile ? 15 : 18, color: B.textHi, fontWeight: 600, letterSpacing: '0.02em' }}>
              把碎片素材给我，还你一份有逻辑的初稿
            </div>
            <div style={{ fontSize: 12, color: B.textMid, marginTop: 4 }}>
              素材自动整理 · 大纲自动生成 · 高价值页面永远由人确认
            </div>
          </div>

          {/* act stage — fixed height, layers crossfade */}
          <div style={{ position: 'relative', height: isMobile ? 150 : 172 }}>
            {/* act 1: fragments */}
            <div style={{ position: 'absolute', inset: 0, opacity: act1Out, pointerEvents: 'none' }}>
              <div style={{ fontSize: 10.5, color: B.textLow, fontFamily: FONT, letterSpacing: '0.1em', marginBottom: 6 }}>
                {p < 0.24 ? '素材箱 · 未整理' : '素材箱 · 已归类'}
              </div>
              <div style={{ position: 'relative', height: isMobile ? 124 : 146 }}>
                {FRAGS.map((f, i) => (
                  <FragChip key={f.id} index={i} p={p} />
                ))}
              </div>
            </div>

            {/* act 2+3: outline & decision */}
            <div
              className="briefing-outline"
              style={{
                position: 'absolute', inset: 0,
                opacity: act2In,
                transform: `translateY(${(1 - ease(act2In)) * 26}px)`,
                display: 'flex', flexDirection: 'column', gap: 6,
                pointerEvents: 'none',
              }}
            >
              <div
                className="briefing-outcap"
                style={{
                  fontSize: 10.5, color: B.textLow, fontFamily: FONT, letterSpacing: '0.1em',
                  display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10,
                }}
              >
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  叙事大纲 · AI 生成
                  <span style={{ letterSpacing: '0.02em', opacity: p < 0.7 ? 1 : 0, transition: 'opacity 0.4s' }}>
                    {'　'}— {GEN_STEPS[stepIdx]}
                  </span>
                </span>
                <span style={{ fontFamily: `'SFMono-Regular', 'Menlo', 'Consolas', monospace`, fontSize: 9.5, flexShrink: 0 }}>
                  {p < 0.7 ? `${draftPages} / ${TOTAL} 页` : `${TOTAL} / ${TOTAL} 页`}
                </span>
              </div>
              {OUTLINE.map((r, i) => (
                <OutlineRowView key={r.no} index={i} p={p} />
              ))}
            </div>
          </div>

          {/* decision + export — fixed-height zone; the board never grows mid-scroll.
              Sized to hold the 4:3 slide pair + stamp row + export bar, so nothing
              spills past the board's bottom edge at the finale. Height budget is
              tuned so the board's overall window ratio matches the Copilot board. */}
          <div style={{ height: isMobile ? 340 : 342, marginTop: isMobile ? 6 : 8 }}>
            <DecisionPanel p={p} />
            {exportP > 0 && (
              <div
                style={{
                  marginTop: isMobile ? 6 : 8,
                  display: 'flex', alignItems: 'center', gap: 12,
                  background: B.accentDim,
                  border: `1px solid ${B.accent}55`,
                  borderRadius: 12,
                  padding: isMobile ? '6px 12px' : '8px 14px',
                  opacity: exportP,
                  transform: `translateY(${(1 - exportP) * 16}px)`,
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {renderDone ? (
                  <>
                    <span style={{ fontSize: isMobile ? 11 : 12, color: B.textHi, fontFamily: FONT }}>{DECISION.exportReady}</span>
                    <span
                      style={{
                        marginLeft: 'auto',
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        fontSize: 12, fontFamily: FONT, fontWeight: 600,
                        color: '#FFFFFF', background: B.green,
                        borderRadius: 10, padding: '7px 16px', whiteSpace: 'nowrap',
                      }}
                    >
                      {DECISION.exportCta} <Download size={13} />
                    </span>
                  </>
                ) : (
                  <>
                    <span style={{ fontSize: isMobile ? 11 : 12, color: B.textHi, fontFamily: FONT }}>
                      正在渲染 · 第 {exportPages} / {TOTAL} 页
                    </span>
                    <span
                      style={{
                        marginLeft: 'auto', fontSize: 10, color: B.accent, whiteSpace: 'nowrap',
                        fontFamily: `'SFMono-Regular', 'Menlo', 'Consolas', monospace`,
                      }}
                    >
                      {Math.round(seg(p, 0.9, 0.955) * 100)}%
                    </span>
                    {/* render progress — a hairline along the bar's foot */}
                    <span
                      style={{
                        position: 'absolute', left: 0, bottom: 0, height: 2,
                        width: `${seg(p, 0.9, 0.955) * 100}%`,
                        background: `linear-gradient(90deg, ${B.green}, ${B.accent})`,
                      }}
                    />
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes briefing-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.55; }
        }
        /* the site-wide prose line-height (~1.8) inflates outline rows past
           the fixed act stage; the mock UI rows need a compact line box */
        .briefing-outrow { line-height: 1.25; }
        /* tier switch matches useIsMobile (768) so the StageFrame canvas,
           JS branches, and CSS rules always agree on the layout mode */
        @media (max-width: 767px) {
          .briefing-rail { display: none; }
          /* the bar only fits brand + live status on a phone canvas —
             the descriptive suffix wraps awkwardly, so it drops out */
          .briefing-title-cap { display: none; }
          /* 4:3 thumbs stay side-by-side (smaller) instead of stacking —
             two stacked full-width 4:3 slides would push the pinned board
             far past one viewport on a phone */
          .briefing-options { flex-wrap: wrap; }
          .briefing-confirm { min-height: 40px; width: 100%; }
          .briefing-note { display: none; }
          /* low-value labels drop out on the phone tier so the decision
             zone keeps the Copilot board's window ratio */
          .briefing-arc { display: none; }
          .briefing-reason { display: none; }
          .briefing-srclabel { display: none; }
          .briefing-checked { display: none !important; }
          .briefing-optlabel { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
          /* outline rows stay one line and compress so all four pages fit
             the shorter phone act stage; the source trail still shows in
             the decision panel below, so the row-level chip drops out */
          .briefing-outrow { padding: 4px 10px !important; }
          .briefing-outline { gap: 4px !important; }
          .briefing-outcap { margin-bottom: 0 !important; }
          .briefing-outtitle { font-size: 12.5px !important; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
          .briefing-srcchip { display: none !important; }
        }
        ${BRIX_BAR_CSS}
      `}</style>
    </div>
    </StageFrame>
  );
}
