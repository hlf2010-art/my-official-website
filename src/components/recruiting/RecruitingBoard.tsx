import {
  Search, Users, Briefcase, BarChart3, Radar as RadarIcon, FileUp, MessageSquare,
  Sparkles, Check, MousePointer2, ChevronRight, FileText, X, SendHorizonal, Mic,
} from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useIsMobile } from '../../hooks/useIsMobile';
import { publicAsset } from '../../lib/publicAsset';
import StageFrame from '../StageFrame';
import {
  K, FONT, SEARCH_TEXT, CANDIDATES, REPLACEMENT, PROFILE, TOAST,
  RADAR, FILES, BANNER, TRACKER, CHAT, MATCHES, EMPLOYER_NAV, SEEKER_NAV,
} from './recruitingData';
import type { Candidate, TrackRow, MatchJob } from './recruitingData';
import { glassLight, glassDark, SH, EASE_EXPO } from './glass';
import { RecruitingMarkdown } from './RecruitingMarkdown';
import BrandLogo, { BrandMarkIcon } from './BrandMark';

/* ---------- helpers ---------- */

/* Shared window-bar CSS — included by BOTH the poster board and the
   interactive stage's style tags, so the chrome's responsive rules can never
   diverge between the two. */
export const RECRUIT_BAR_CSS = `
  /* reserve clearance for the detail page's floating collapse pill
     (absolute, top:10 right:10, ~95px CN / ~135px EN) so the view
     toggle is never covered — applies at every width above 520 */
  .recruit-viewtoggle { margin-right: 148px; }
  @media (max-width: 767px) {
    /* !important: the brand span's inline styles would otherwise keep
       it visible, crowding the toggle under the collapse pill */
    .recruit-bar-brand { display: none !important; }
  }
  @media (max-width: 520px) {
    /* two-row bar — the view toggle takes row 2 so row 1's right
       side stays free for the floating collapse pill; margin-top
       pushes row 2 below the pill's ~41px-tall float zone */
    .recruit-bar { flex-wrap: wrap; }
    .recruit-viewtoggle { flex: 1 1 100%; order: 2; margin-right: 0; margin-left: 0 !important; margin-top: 24px; }
  }
`;

/** Shared window bar — the poster and the live stage render the exact same
    chrome (lights, brand, view toggle), pinned to 45px on desktop so the
    facade swap always lands at zero height delta. The poster passes no
    onViewChange: the toggle renders inert, purely as chrome. */
export function RecruitingWindowBar({
  view = 'employer',
  onViewChange,
  brand,
}: {
  view?: 'employer' | 'seeker';
  onViewChange?: (v: 'employer' | 'seeker') => void;
  brand?: ReactNode;
}) {
  const isMobile = useIsMobile();
  const inert = !onViewChange;
  return (
    <div
      className="recruit-bar"
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        height: isMobile ? undefined : 45, boxSizing: 'border-box',
        padding: isMobile ? '12px 18px' : '0 18px',
        borderBottom: `1px solid ${K.border}`,
        background: 'rgba(255,255,255,0.72)',
      }}
    >
      {['#E5484D', '#E8C35A', '#7BC47F'].map((c) => (
        <span key={c} style={{ width: 10, height: 10, borderRadius: 5, background: c, opacity: 0.85 }} />
      ))}
      {brand ?? (
        <span className="recruit-bar-brand" style={{ marginLeft: 10, fontSize: 11, color: K.textMid, letterSpacing: '0.08em' }}>
          Global Tech Hiring
        </span>
      )}
      <div
        className="recruit-viewtoggle"
        aria-hidden={inert || undefined}
        style={{
          marginLeft: 'auto', display: 'flex', gap: 2,
          background: K.cardSoft, borderRadius: 10, padding: 2,
          border: `1px solid ${K.border}`,
          pointerEvents: inert ? 'none' : undefined,
        }}
      >
        {(['employer', 'seeker'] as const).map((v) => (
          <button
            key={v}
            onClick={onViewChange ? () => onViewChange(v) : undefined}
            tabIndex={inert ? -1 : undefined}
            style={{
              fontSize: 10.5, fontFamily: FONT, fontWeight: view === v ? 600 : 400,
              color: view === v ? '#fff' : K.textMid,
              background: view === v ? K.indigo : 'transparent',
              border: 'none', borderRadius: 8, padding: '4px 12px', cursor: inert ? 'default' : 'pointer',
              transition: `color 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}`, whiteSpace: 'nowrap',
            }}
          >
            {v === 'employer' ? 'Employer' : 'Job Seeker'}
          </button>
        ))}
      </div>
    </div>
  );
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/* spring-ish entrance for the scroll choreography — slight overshoot, settles clean */
const easeBack = (t: number) => {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

/* simulated cursor — glides to 「View Profile」 on card 1, clicks; then to
   「Not a Fit」 on card 4, clicks; fades out before the seeker half.
   Positions are % of the board frame and track the card layout — cards are
   stretched to equal rows and pin their actions to the bottom edge */
const CURSOR_KEYS = [
  { p: 0.36, x: 90, y: 90, o: 0 },
  { p: 0.4, x: 48, y: 60, o: 1 },
  { p: 0.435, x: 24, y: 52, o: 1 },
  { p: 0.47, x: 24, y: 52, o: 1 },
  { p: 0.53, x: 52, y: 74, o: 1 },
  { p: 0.565, x: 74, y: 93, o: 1 },
  { p: 0.6, x: 74, y: 93, o: 1 },
  { p: 0.67, x: 70, y: 45, o: 0 },
  { p: 1.01, x: 70, y: 45, o: 0 },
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

/* ---------- shared avatar: real profile pic, initials fallback ---------- */

export function Avatar({
  photo, initials, tint, size,
}: {
  photo?: string; initials: string; tint: string; size: number;
}) {
  const half = size / 2;
  if (photo) {
    return (
      <img
        src={publicAsset(photo)}
        alt={initials}
        loading="lazy"
        style={{
          width: size, height: size, borderRadius: half, flexShrink: 0,
          objectFit: 'cover', objectPosition: 'center top',
          display: 'block', background: `${tint}1E`,
        }}
      />
    );
  }
  return (
    <span
      style={{
        width: size, height: size, borderRadius: half, flexShrink: 0,
        background: `${tint}1E`, color: tint,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        fontSize: size * 0.36, fontWeight: 700, fontFamily: FONT,
      }}
    >
      {initials}
    </span>
  );
}

/* ---------- job match card (chat) ---------- */

export function MatchCard({ j, enter = 1 }: { j: MatchJob; enter?: number }) {
  if (enter <= 0.001) return null;
  return (
    <div
      style={{
        background: K.card,
        border: `1px solid ${K.border}`,
        borderRadius: 12,
        padding: '8px 11px',
        display: 'flex', alignItems: 'center', gap: 10,
        opacity: clamp01(enter),
        transform: `translateY(${(1 - enter) * 14}px)`,
        boxShadow: SH.one,
      }}
    >
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: 11.5, fontWeight: 600, color: K.textHi, fontFamily: FONT }}>{j.title}</div>
        <div style={{ fontSize: 9.5, color: K.textLow, fontFamily: FONT, marginTop: 2 }}>{j.company} · {j.rate}</div>
        <div style={{ display: 'flex', gap: 4, marginTop: 5, flexWrap: 'wrap' }}>
          {j.badges.map((b) => (
            <span
              key={b}
              style={{
                fontSize: 8.5, fontFamily: FONT, fontWeight: 600,
                padding: '2px 7px', borderRadius: 8, whiteSpace: 'nowrap',
                color: b === 'Visa Sponsor' ? K.green : K.indigoDeep,
                background: b === 'Visa Sponsor' ? K.greenDim : K.indigoDim,
                border: `1px solid ${b === 'Visa Sponsor' ? 'rgba(22,163,74,0.22)' : 'rgba(79,70,229,0.16)'}`,
              }}
            >
              {b}
            </span>
          ))}
        </div>
      </div>
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: K.indigo, fontFamily: FONT, lineHeight: 1 }}>
          {Math.round(j.score * enter)}%
        </div>
        <div style={{ fontSize: 7.5, color: K.textLow, fontFamily: FONT, letterSpacing: '0.08em', marginTop: 2 }}>MATCH</div>
      </div>
    </div>
  );
}

/* ---------- candidate card ---------- */

function CandidateCard({
  c, index, p, pressed, swap, className,
}: {
  c: Candidate; index: number; p: number; pressed?: 'view' | 'reject'; swap?: boolean; className?: string;
}) {
  /* swap cards enter on the replacement timeline instead of the opening stagger */
  const enterRaw = swap ? seg(p, 0.63, 0.7) : seg(p, 0.16 + index * 0.035, 0.25 + index * 0.035);
  const enter = ease(enterRaw);
  const enterB = easeBack(enterRaw);
  const scoreP = swap ? ease(seg(p, 0.66, 0.74)) : ease(seg(p, 0.26 + index * 0.03, 0.36 + index * 0.03));
  const rejected = c.id === 'c4' ? seg(p, 0.59, 0.66) : 0;
  const opacity = clamp01(enter * (1 - rejected));
  if (opacity <= 0.001) return null;
  const score = Math.round(c.score * scoreP);
  return (
    <div
      className={className ? `recruit-cand-card ${className}` : 'recruit-cand-card'}
      style={{
        ...glassLight,
        borderRadius: 14,
        padding: '15px 16px',
        opacity,
        transform: `translateY(${(1 - enterB) * 26}px) scale(${1 - rejected * 0.06})`,
        display: 'flex',
        flexDirection: 'column',
        gap: 9,
        minWidth: 0,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Avatar photo={c.photo} initials={c.initials} tint={c.tint} size={40} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: K.textHi, fontFamily: FONT, whiteSpace: 'nowrap' }}>{c.name}</div>
          <div style={{ fontSize: 11, color: K.textLow, fontFamily: FONT }}>{c.loc} · Exp {c.exp}</div>
        </div>
        <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
          <div style={{ fontSize: 24, fontWeight: 700, color: K.indigo, fontFamily: FONT, lineHeight: 1 }}>{score}%</div>
          <div style={{ fontSize: 8.5, color: K.textLow, fontFamily: FONT, letterSpacing: '0.08em', marginTop: 2 }}>MATCH</div>
        </div>
      </div>
      <div className="recruit-summary" style={{ fontSize: 11.5, color: K.textMid, fontFamily: FONT, lineHeight: 1.5 }}>{c.summary}</div>
      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
        {c.tags.map((t) => (
          <span
            key={t}
            style={{
              fontSize: 10, fontFamily: FONT, padding: '3px 9px', borderRadius: 8,
              color: K.indigoDeep, background: K.indigoDim, border: `1px solid rgba(79,70,229,0.16)`,
              whiteSpace: 'nowrap',
            }}
          >
            {t}
          </span>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
        <span
          style={{
            fontSize: 11.5, fontFamily: FONT, fontWeight: 600,
            color: '#FFFFFF', background: K.indigo,
            borderRadius: 8, padding: '7px 14px',
            display: 'inline-flex', alignItems: 'center', gap: 4,
            transform: pressed === 'view' ? 'scale(0.96)' : 'scale(1)',
            filter: pressed === 'view' ? 'brightness(1.12)' : 'none',
            transition: `transform 0.24s ${EASE_EXPO}, filter 0.24s ${EASE_EXPO}`,
            whiteSpace: 'nowrap',
          }}
        >
          View Profile <ChevronRight size={11} />
        </span>
        <span
          style={{
            fontSize: 11.5, fontFamily: FONT,
            color: K.textMid, background: 'transparent',
            border: `1px solid ${K.border}`, borderRadius: 8, padding: '7px 14px',
            transform: pressed === 'reject' ? 'scale(0.96)' : 'scale(1)',
            transition: `transform 0.24s ${EASE_EXPO}`,
            whiteSpace: 'nowrap',
          }}
        >
          Not a Fit
        </span>
      </div>
    </div>
  );
}

/* ---------- profile drawer (slides in after View Profile click) ---------- */

function ProfileDrawer({ p }: { p: number }) {
  const enterRaw = seg(p, 0.465, 0.54);
  const enter = ease(enterRaw);
  const enterB = easeBack(enterRaw);
  const exit = seg(p, 0.555, 0.61);
  const t = enter * (1 - exit);
  const tB = enterB * (1 - exit);
  if (t <= 0.001) return null;
  return (
    <div
      className="recruit-drawer"
      style={{
        position: 'absolute', top: 12, right: 12, bottom: 12, width: '37%',
        ...glassLight,
        borderRadius: 16,
        opacity: clamp01(t),
        transform: `translateX(${(1 - tB) * 60}px)`,
        padding: '16px 16px 14px',
        display: 'flex', flexDirection: 'column', gap: 10,
        zIndex: 4,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Avatar photo={PROFILE.photo} initials="WC" tint={K.indigo} size={38} />
        <div>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: K.textHi, fontFamily: FONT }}>{PROFILE.name}</div>
          <div style={{ fontSize: 10, color: K.textMid, fontFamily: FONT }}>{PROFILE.role}</div>
        </div>
        <X size={13} color={K.textLow} style={{ marginLeft: 'auto' }} />
      </div>
      {PROFILE.bars.map((b, i) => {
        const w = ease(seg(p, 0.5 + i * 0.025, 0.58 + i * 0.025)) * b.v;
        return (
          <div key={b.label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 10, color: K.textMid, fontFamily: FONT }}>{b.label}</span>
              <span style={{ fontSize: 10, color: K.indigo, fontFamily: FONT, fontWeight: 600 }}>{Math.round(w)}%</span>
            </div>
            <div style={{ height: 6, borderRadius: 3, background: K.cardSoft }}>
              <div style={{ width: `${w}%`, height: 6, borderRadius: 3, background: `linear-gradient(90deg, ${K.indigo}, ${K.purple})` }} />
            </div>
          </div>
        );
      })}
      <div style={{ fontSize: 10, color: K.textLow, fontFamily: FONT }}>{PROFILE.meta}</div>
      <span
        style={{
          marginTop: 'auto', alignSelf: 'stretch', textAlign: 'center',
          fontSize: 11, fontFamily: FONT, fontWeight: 600,
          color: '#FFFFFF', background: K.indigo,
          borderRadius: 10, padding: '8px 0',
        }}
      >
        {PROFILE.cta}
      </span>
    </div>
  );
}

/* ---------- seeker: radar card ---------- */

export function RadarCard({ p }: { p: number }) {
  const draw = ease(seg(p, 0.76, 0.85));
  /* triangle vertices: top / bottom-left / bottom-right (viewBox 200x170) */
  const cx = 100, cy = 88, R = 62;
  const pt = (i: number, r: number) => {
    const ang = (-90 + i * 120) * (Math.PI / 180);
    return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
  };
  const ring = (f: number) =>
    [0, 1, 2].map((i) => pt(i, R * f).join(',')).join(' ');
  const dataPts = [0, 1, 2]
    .map((i) => pt(i, R * RADAR.values[i] * draw).join(','))
    .join(' ');
  return (
    <div
      className="recruit-radar-card"
      style={{
        flex: 1.2,
        background: K.card, border: `1px solid ${K.border}`, borderRadius: 14,
        padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8,
        boxShadow: SH.two, minWidth: 0,
      }}
    >
      {/* header — title left, CTA right */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 11, color: K.textHi, fontFamily: FONT, fontWeight: 600, letterSpacing: '0.02em' }}>Skill Map</div>
          <div style={{ fontSize: 9, color: K.textLow, fontFamily: FONT, marginTop: 2 }}>How the agent reads your fit</div>
        </div>
        <span
          style={{
            marginLeft: 'auto', flexShrink: 0,
            display: 'inline-flex', alignItems: 'center', gap: 5,
            fontSize: 9.5, fontFamily: FONT, fontWeight: 600,
            color: K.indigo, background: K.indigoDim,
            border: `1px solid rgba(79,70,229,0.2)`, borderRadius: 12, padding: '5px 11px',
            opacity: seg(p, 0.84, 0.9),
            whiteSpace: 'nowrap',
          }}
        >
          <Sparkles size={10} /> Improve with AI
        </span>
      </div>

      {/* body — radar shape left, precise axis values right */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}>
        <svg className="recruit-radar-viz" width="148" height="128" viewBox="0 0 200 170" style={{ flexShrink: 0 }}>
          {[1, 0.66, 0.33].map((f) => (
            <polygon key={f} points={ring(f)} fill="none" stroke={K.border} strokeWidth="1" />
          ))}
          {[0, 1, 2].map((i) => {
            const [x, y] = pt(i, R);
            return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke={K.border} strokeWidth="1" />;
          })}
          <polygon points={dataPts} fill="rgba(79,70,229,0.16)" stroke={K.indigo} strokeWidth="1.5" />
          {[0, 1, 2].map((i) => {
            const [x, y] = pt(i, R * RADAR.values[i] * draw);
            return <circle key={i} cx={x} cy={y} r="3.4" fill={K.blue} stroke="#fff" strokeWidth="1.2" />;
          })}
        </svg>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 9 }}>
          {RADAR.axes.map((axis, i) => {
            /* cascade must land before the chat sheet rises at p≈0.9 and
               covers the card — rows finish 0.86 / 0.88 / 0.90 */
            const enter = ease(seg(p, 0.79 + i * 0.02, 0.86 + i * 0.02));
            const val = Math.round(RADAR.values[i] * 100 * enter);
            return (
              <div key={axis}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                  <span style={{ fontSize: 9.5, color: K.textMid, fontFamily: FONT, whiteSpace: 'nowrap' }}>{axis}</span>
                  <span style={{ fontSize: 9.5, color: K.indigo, fontFamily: FONT, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{val}</span>
                </div>
                <div style={{ height: 4, borderRadius: 2, background: K.cardSoft }}>
                  <div
                    style={{
                      width: `${val}%`, height: 4, borderRadius: 2,
                      background: `linear-gradient(90deg, ${K.indigo}, ${K.purple})`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------- seeker: upload card ---------- */

export function UploadCard({ p }: { p: number }) {
  return (
    <div
      className="recruit-upload-card"
      style={{
        flex: 1,
        background: K.card, border: `1px solid ${K.border}`, borderRadius: 14,
        padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8,
        boxShadow: SH.two, minWidth: 0,
        /* the card stretches with the seeker row — spread the drop zone and
           file list instead of leaving a dead band at the bottom */
        justifyContent: 'space-between',
      }}
    >
      <div style={{ fontSize: 11, color: K.textMid, fontFamily: FONT }}>Resume & Portfolio</div>
      <div
        style={{
          border: `1.5px dashed ${K.border}`, borderRadius: 10,
          padding: '8px 10px', textAlign: 'center',
          fontSize: 10, color: K.textLow, fontFamily: FONT,
        }}
      >
        Drop files here, or <span style={{ color: K.indigo, fontWeight: 600 }}>browse</span>
      </div>
      {FILES.map((f, i) => {
        const enter = ease(seg(p, 0.78 + i * 0.03, 0.85 + i * 0.03));
        return (
          <div
            key={f.name}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: K.cardSoft, borderRadius: 10, padding: '7px 10px',
              opacity: enter, transform: `translateY(${(1 - enter) * 12}px)`,
            }}
          >
            <FileText size={13} color={K.indigo} style={{ flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 10.5, color: K.textHi, fontFamily: FONT, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.name}</div>
              <div style={{ fontSize: 9, color: K.textLow, fontFamily: FONT }}>{f.meta}</div>
            </div>
            <span style={{ marginLeft: 'auto', width: 7, height: 7, borderRadius: 4, background: K.green, flexShrink: 0 }} />
          </div>
        );
      })}
    </div>
  );
}

/* ---------- seeker: tracker row ---------- */

const TONE: Record<string, { c: string; bg: string }> = {
  green: { c: '#16A34A', bg: 'rgba(22,163,74,0.1)' },
  purple: { c: '#8B5CF6', bg: 'rgba(139,92,246,0.1)' },
  gray: { c: '#8A93A6', bg: 'rgba(138,147,166,0.14)' },
};

export function TrackerRow({ r, enter, onAction }: { r: TrackRow; enter: number; onAction?: (r: TrackRow) => void }) {
  const tone = TONE[r.tone];
  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        background: K.card, border: `1px solid ${K.border}`, borderRadius: 12,
        padding: '8px 12px',
        opacity: enter, transform: `translateY(${(1 - enter) * 16}px)`,
        boxShadow: SH.one,
      }}
    >
      <span
        style={{
          width: 28, height: 28, borderRadius: 8, flexShrink: 0,
          background: K.cardSoft, color: K.indigo,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 11, fontWeight: 700, fontFamily: FONT,
        }}
      >
        {r.title.charAt(0)}
      </span>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 11.5, fontWeight: 600, color: K.textHi, fontFamily: FONT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {r.title}
        </div>
        <div style={{ fontSize: 9.5, color: K.textLow, fontFamily: FONT }}>{r.company} · {r.rate}</div>
      </div>
      <span
        style={{
          marginLeft: 'auto', flexShrink: 0,
          fontSize: 9, fontFamily: FONT, fontWeight: 600,
          color: tone.c, background: tone.bg,
          borderRadius: 10, padding: '3px 9px', whiteSpace: 'nowrap',
        }}
      >
        {r.status}
      </span>
      {r.action && onAction && (
        <button
          className="recruit-press"
          onClick={() => onAction(r)}
          style={{
            flexShrink: 0,
            fontSize: 9, fontFamily: FONT, fontWeight: 600,
            color: K.indigo, background: K.indigoDim,
            border: '1px solid rgba(79,70,229,0.25)', borderRadius: 9,
            padding: '4px 9px', cursor: 'pointer', whiteSpace: 'nowrap',
          }}
        >
          {r.action}
        </button>
      )}
      <span className="recruit-track-time" style={{ fontSize: 9, color: K.textLow, fontFamily: FONT, flexShrink: 0, width: 74, textAlign: 'right' }}>
        {r.time}
      </span>
    </div>
  );
}

/* ---------- seeker: recruiting chat sheet ---------- */

function ChatSheet({ p }: { p: number }) {
  const up = ease(seg(p, 0.9, 0.95));
  if (up <= 0.001) return null;
  const qP = seg(p, 0.938, 0.956);
  const aP = ease(seg(p, 0.959, 0.98));
  const qText = CHAT.question.slice(0, Math.round(CHAT.question.length * qP));
  const aText = CHAT.answer.slice(0, Math.round(CHAT.answer.length * aP));
  return (
    <div
      style={{
        position: 'absolute', left: 10, right: 10, bottom: 10, top: '16%',
        ...glassLight,
        borderRadius: 16,
        transform: `translateY(${(1 - up) * 105}%)`,
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
        zIndex: 5,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '11px 14px', borderBottom: `1px solid ${K.border}` }}>
        <BrandMarkIcon size={26} />
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: K.textHi, fontFamily: FONT }}>
            Meet your <span style={{ color: K.indigo }}>AI Career Agent</span>
          </div>
          <div style={{ fontSize: 9, color: K.textLow, fontFamily: FONT }}>The more you share, the better your matches</div>
        </div>
      </div>
      <div style={{ flex: 1, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8, overflow: 'hidden' }}>
        {qP > 0.02 && (
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <div
              style={{
                maxWidth: '78%',
                background: K.indigoDim, border: `1px solid rgba(79,70,229,0.25)`,
                borderRadius: '12px 12px 4px 12px', padding: '8px 12px',
                fontSize: 11.5, color: K.textHi, fontFamily: FONT, lineHeight: 1.55,
              }}
            >
              {qText}
              {qP > 0.02 && qP < 1 && <span className="recruit-caret" style={{ color: K.indigo }}>▍</span>}
            </div>
          </div>
        )}
        {aP > 0.01 && (
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <div
              style={{
                maxWidth: '85%',
                background: K.cardSoft, border: `1px solid ${K.border}`,
                borderRadius: '12px 12px 12px 4px', padding: '9px 12px',
                fontSize: 11.5, color: K.textHi, fontFamily: FONT, lineHeight: 1.6,
              }}
            >
              <RecruitingMarkdown text={aText} />
              {aP > 0.01 && aP < 1 && <span className="recruit-caret" style={{ color: K.indigo }}>▍</span>}
            </div>
          </div>
        )}
        {MATCHES.map((j, i) => (
          <MatchCard key={j.title} j={j} enter={easeBack(seg(p, 0.982 + i * 0.005, 0.989 + i * 0.005))} />
        ))}
        {seg(p, 0.997, 1) > 0 && (
          <div
            style={{
              fontSize: 10, fontFamily: FONT, fontWeight: 600, color: K.indigo,
              display: 'inline-flex', alignItems: 'center', gap: 3,
              opacity: seg(p, 0.997, 1), paddingLeft: 2,
            }}
          >
            View all 12 matches <ChevronRight size={11} />
          </div>
        )}
      </div>
      <div style={{ padding: '8px 14px 10px', borderTop: `1px solid ${K.border}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: K.cardSoft, borderRadius: 10, padding: '7px 12px' }}>
          <span style={{ flex: 1, fontSize: 10.5, color: K.textLow, fontFamily: FONT }}>Ask the agent anything…</span>
          <Mic size={12} color={K.textLow} />
          <SendHorizonal size={12} color={K.indigo} />
        </div>
        <div style={{ fontSize: 8, color: K.textLow, fontFamily: FONT, textAlign: 'center', marginTop: 5 }}>{CHAT.disclaimer}</div>
      </div>
    </div>
  );
}

/* ---------- main board (showcase only) ---------- */

export default function RecruitingBoard({ progress = 1 }: { progress?: number }) {
  const p = progress;
  const isMobile = useIsMobile();
  const frameP = ease(seg(p, 0, 0.07));
  const typed = SEARCH_TEXT.slice(0, Math.round(SEARCH_TEXT.length * seg(p, 0.08, 0.18)));
  const screenA = 1 - seg(p, 0.7, 0.76);
  const screenB = seg(p, 0.72, 0.78);
  const toastP = seg(p, 0.63, 0.67) * (1 - seg(p, 0.7, 0.74));
  const bannerP = ease(seg(p, 0.835, 0.875));
  const trackerP = ease(seg(p, 0.855, 0.895));
  /* cursor with inertia — trails its target and leans into the direction
     of travel, like a real hand moving a mouse */
  const curTarget = cursorAt(p);
  const [cur, setCur] = useState(curTarget);
  {
    /* converge 30% of the remaining distance per render, then snap — this
     * terminates once the gap drops below the threshold */
    const dx = curTarget.x - cur.x;
    const dy = curTarget.y - cur.y;
    if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05 || cur.o !== curTarget.o) {
      setCur(
        Math.abs(dx) <= 0.05 && Math.abs(dy) <= 0.05
          ? curTarget
          : { x: cur.x + dx * 0.3, y: cur.y + dy * 0.3, o: curTarget.o }
      );
    }
  }
  const curTilt = Math.max(-12, Math.min(12, (curTarget.x - cur.x) * 1.4));
  const click1 = p >= 0.435 && p < 0.465;
  const click2 = p >= 0.565 && p < 0.59;
  /* stage height drives the board's total canvas height (windowbar 45 +
     vertical padding 30 + border 2), which locks the StageFrame aspect ratio:
     590/575 → 1120×667 desktop, 360×652 mobile — identical to the Copilot
     and Briefing boards, so all three demos read as one family */
  const stageH = isMobile ? 575 : 590;
  const navIcons = [Users, Briefcase, BarChart3];
  const seekerIcons = [RadarIcon, FileUp, MessageSquare];

  return (
    <StageFrame fullWidth>
    <div
      style={{
        position: 'relative',
        fontFamily: FONT,
        background: `linear-gradient(165deg, ${K.bgTop}, ${K.bgBottom})`,
        border: `1px solid rgba(255,255,255,0.65)`,
        borderRadius: 18,
        overflow: 'hidden',
        contain: 'layout style',
        opacity: frameP,
        transform: `translateY(${(1 - frameP) * 40}px) scale(${0.96 + frameP * 0.04})`,
        boxShadow: '0 30px 80px rgba(15,23,42,0.45)',
      }}
    >
      {/* window bar — shared chrome with the live stage; the inert toggle
          mirrors whichever scene the choreography is showing */}
      <RecruitingWindowBar
        view={screenB > 0.5 ? 'seeker' : 'employer'}
        brand={
          <span className="recruit-bar-brand" style={{ marginLeft: 10, position: 'relative', fontSize: 11, color: K.textMid, letterSpacing: '0.08em' }}>
            <span style={{ opacity: screenA, transition: 'opacity 0.3s' }}>Employer Dashboard</span>
            <span style={{ position: 'absolute', left: 0, top: 0, opacity: screenB, whiteSpace: 'nowrap', transition: 'opacity 0.3s' }}>
              Job Seeker Dashboard
            </span>
          </span>
        }
      />

      <div style={{ display: 'flex' }}>
        {/* sidebar */}
        <div
          className="recruit-nav"
          style={{
            width: 168, flexShrink: 0, padding: '20px 14px',
            background: `linear-gradient(180deg, ${K.nav}, ${K.navDeep})`,
            display: 'flex', flexDirection: 'column',
            /* matches the main stage column's padded height exactly — the
               taller +60 legacy value used to set the board's height and
               leave a dead band below the stage */
            minHeight: stageH + 30,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 26 }}>
            <BrandLogo variant="dark" size={16} />
          </div>
          <div style={{ position: 'relative' }}>
            {[EMPLOYER_NAV, SEEKER_NAV].map((nav, half) => (
              <div
                key={half}
                style={{
                  position: half === 0 ? 'relative' : 'absolute',
                  inset: half === 0 ? undefined : 0,
                  top: 0, left: 0, right: 0,
                  opacity: half === 0 ? screenA : screenB,
                  display: 'flex', flexDirection: 'column', gap: 4,
                }}
              >
                {nav.map((label, i) => {
                  const Icon = (half === 0 ? navIcons : seekerIcons)[i];
                  const active = i === 0;
                  return (
                    <div
                      key={label}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 9,
                        padding: '8px 10px', borderRadius: 9,
                        background: active ? 'rgba(255,255,255,0.12)' : 'transparent',
                        borderLeft: active ? '2px solid #A5B4FC' : '2px solid transparent',
                      }}
                    >
                      <Icon size={13} color={active ? '#FFFFFF' : K.navText} />
                      <span style={{ fontSize: 11, color: active ? '#FFFFFF' : K.navText, fontFamily: FONT, whiteSpace: 'nowrap' }}>{label}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                width: 26, height: 26, borderRadius: 13,
                background: 'rgba(255,255,255,0.14)', color: '#fff',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 10, fontWeight: 700, fontFamily: FONT,
              }}
            >
              U
            </span>
            <span style={{ fontSize: 10, color: K.navText, fontFamily: FONT }}>User Name</span>
          </div>
        </div>

        {/* main stage */}
        <div style={{ flex: 1, padding: '16px 16px 14px', minWidth: 0, position: 'relative' }}>
          <div style={{ position: 'relative', height: stageH }}>
            {/* ============ SCREEN A — employer ============ */}
            <div
              style={{
                position: 'absolute', inset: 0,
                opacity: screenA,
                pointerEvents: 'none',
                display: 'flex', flexDirection: 'column', gap: 12,
              }}
            >
              {/* topbar */}
              <div style={{ opacity: seg(p, 0.04, 0.1) }}>
                <div className="recruit-topbar" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: K.textHi, fontFamily: FONT }}>Welcome back, Hiring Team</div>
                    <div style={{ fontSize: 10.5, color: K.textMid, fontFamily: FONT, marginTop: 3 }}>
                      Here are the latest AI-ranked candidates based on your hiring needs
                    </div>
                  </div>
                  <div
                    style={{
                      marginLeft: 'auto', flexShrink: 0,
                      display: 'flex', alignItems: 'center', gap: 8,
                      background: K.card, border: `1px solid ${K.border}`,
                      borderRadius: 10, padding: '8px 12px', minWidth: 210,
                      boxShadow: SH.one,
                    }}
                  >
                    <Search size={13} color={K.textLow} />
                    <span style={{ fontSize: 11, color: K.textHi, fontFamily: FONT, whiteSpace: 'nowrap' }}>
                      {typed}
                      {seg(p, 0.08, 0.18) > 0 && seg(p, 0.08, 0.18) < 1 && <span className="recruit-caret" style={{ color: K.indigo }}>▍</span>}
                    </span>
                  </div>
                </div>
              </div>

              {/* candidate grid — flexes to fill the stage; rows share the
                  height equally and cards pin their actions to the bottom,
                  so the layout stays balanced at any stage height */}
              <div
                className="recruit-grid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gridTemplateRows: 'repeat(2, 1fr)',
                  gap: 12,
                  flex: 1,
                  minHeight: 0,
                }}
              >
                {CANDIDATES.map((c, i) =>
                  c.id === 'c4' ? (
                    /* c4 and its replacement share one grid area — crossfade, no height jump.
                       1fr track: the stacked area fills the row like every other card */
                    <div key="c4" style={{ display: 'grid', gridTemplateRows: '1fr' }}>
                      <div style={{ gridArea: '1 / 1', display: 'grid' }}>
                        <CandidateCard c={c} index={i} p={p} pressed={click2 ? 'reject' : undefined} />
                      </div>
                      <div style={{ gridArea: '1 / 1', display: 'grid' }}>
                        <CandidateCard c={REPLACEMENT} index={i} p={p} swap />
                      </div>
                    </div>
                  ) : (
                    <CandidateCard
                      key={c.id}
                      c={c}
                      index={i}
                      p={p}
                      pressed={c.id === 'c1' && click1 ? 'view' : undefined}
                      className={c.id === 'c3' ? 'recruit-cand-opt' : undefined}
                    />
                  )
                )}
              </div>

              {/* toast */}
              {toastP > 0.001 && (
                <div
                  style={{
                    position: 'absolute', top: 8, left: '50%',
                    transform: `translateX(-50%) translateY(${(1 - ease(toastP)) * -14}px)`,
                    opacity: toastP,
                    ...glassDark,
                    color: '#fff',
                    borderRadius: 20, padding: '7px 14px',
                    display: 'inline-flex', alignItems: 'center', gap: 7,
                    fontSize: 10.5, fontFamily: FONT,
                    whiteSpace: 'nowrap', zIndex: 6,
                  }}
                >
                  <Check size={11} color="#4ADE80" /> {TOAST}
                </div>
              )}

              <ProfileDrawer p={p} />
            </div>

            {/* ============ SCREEN B — job seeker ============ */}
            <div
              style={{
                position: 'absolute', inset: 0,
                opacity: screenB,
                transform: `translateY(${(1 - ease(screenB)) * 30}px)`,
                pointerEvents: 'none',
                display: 'flex', flexDirection: 'column', gap: 10,
              }}
            >
              {/* seeker row flexes to absorb the stage's slack, so the
                  Skill Map never leaves a void before the banner and
                  tracker rows join */}
              <div className="recruit-seeker-row" style={{ display: 'flex', gap: 12, flex: 1, minHeight: 0 }}>
                <RadarCard p={p} />
                <UploadCard p={p} />
              </div>

              {/* desktop: both blocks collapse to a 0-height grid track until
                  their beat — the fractional fr track self-sizes to the content
                  and follows the eased progress frame-by-frame, so the seeker
                  row owns the wide stage until they enter (no dead band below
                  the cards, no mount-time jump mid-choreography).
                  mobile: keep them mounted — the single hero card fills well on
                  its own, and stretching it vertically read as sparse */}
              <div aria-hidden={bannerP <= 0.001} style={{ display: 'grid', gridTemplateRows: isMobile ? '1fr' : `${Math.max(bannerP, 0.001)}fr` }}>
                <div
                  style={{
                    minHeight: 0, overflow: 'hidden',
                    display: 'flex', alignItems: 'center', gap: 10,
                    background: `linear-gradient(90deg, ${K.indigo}, ${K.purple})`,
                    borderRadius: 12, padding: '10px 14px',
                    opacity: bannerP,
                    boxShadow: SH.indigo,
                  }}
                >
                  <Sparkles size={14} color="#fff" style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: 11.5, fontWeight: 600, color: '#fff', fontFamily: FONT }}>{BANNER}</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateRows: isMobile ? '1fr' : `${Math.max(trackerP, 0.001)}fr` }}>
                <div style={{ minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {TRACKER.map((r, i) => (
                    <TrackerRow key={r.title} r={r} enter={ease(seg(p, 0.86 + i * 0.03, 0.9 + i * 0.03))} />
                  ))}
                </div>
              </div>

              <ChatSheet p={p} />
            </div>
          </div>
        </div>
      </div>

      {/* click ripples — desktop only */}
      {!isMobile &&
        [
          { r: seg(p, 0.435, 0.48), x: 24, y: 52 },
          { r: seg(p, 0.565, 0.61), x: 74, y: 93 },
        ].map(
          (rip, i) =>
            rip.r > 0 &&
            rip.r < 1 && (
              <span
                key={i}
                style={{
                  position: 'absolute', left: `${rip.x}%`, top: `${rip.y}%`,
                  width: 20, height: 20, borderRadius: 10,
                  border: `1.5px solid ${K.indigo}`,
                  transform: `translate(-50%, -50%) scale(${(0.4 + rip.r * 1.8).toFixed(3)})`,
                  opacity: 1 - rip.r,
                  pointerEvents: 'none', zIndex: 7,
                }}
              />
            )
        )}

      {/* simulated cursor — desktop only */}
      {!isMobile && cur.o > 0.01 && screenA > 0.5 && (
        <div
          style={{
            position: 'absolute', left: `${cur.x}%`, top: `${cur.y}%`,
            opacity: cur.o,
            transform: `scale(${click1 || click2 ? 0.74 : 1}) rotate(${curTilt.toFixed(1)}deg)`,
            transformOrigin: 'top left',
            transition: `transform 0.16s ${EASE_EXPO}`,
            pointerEvents: 'none', zIndex: 8,
            filter: 'drop-shadow(0 2px 5px rgba(15,23,42,0.45))',
          }}
        >
          <MousePointer2 size={17} color="#1E293B" fill="#FFFFFF" />
        </div>
      )}

      <style>{`
        @keyframes recruit-caret-blink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
        .recruit-caret {
          display: inline-block;
          animation: recruit-caret-blink 0.9s step-end infinite;
        }
        /* tier switch matches useIsMobile (768) so the StageFrame canvas,
           JS branches, and CSS rules always agree on the layout mode */
        @media (max-width: 767px) {
          /* !important required: the sidebar carries inline display:flex,
             which silently defeats a plain CSS display:none on phones */
          .recruit-nav { display: none !important; }
          .recruit-grid { grid-template-columns: 1fr !important; grid-template-rows: repeat(3, 1fr) !important; gap: 8px !important; }
          /* the third card bows out on phones (mirrors the Copilot board
             hiding secondary alerts) — four full-height cards overflowed
             the stage and clipped the reject/replace beat entirely */
          .recruit-cand-opt { display: none !important; }
          .recruit-cand-card { padding: 10px 12px !important; gap: 5px !important; }
          .recruit-summary { display: none; }
          .recruit-topbar { flex-direction: column; align-items: stretch !important; gap: 8px !important; }
          .recruit-topbar > div:last-child { margin-left: 0 !important; min-width: 0 !important; }
          .recruit-seeker-row { flex-direction: column; }
          .recruit-upload-card { display: none !important; }
          /* upload card bows out on phones, so the radar becomes the hero —
             scale the viz up to hold the bigger card (scoped class: a bare
             svg selector would also inflate the header's Sparkles icon) */
          .recruit-radar-viz { width: 178px !important; height: 152px !important; }
          .recruit-drawer { width: 78% !important; }
          .recruit-track-time { display: none; }
        }
        ${RECRUIT_BAR_CSS}
      `}</style>
    </div>
    </StageFrame>
  );
}
