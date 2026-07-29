/**
 * CaseFigures — bespoke animated diagrams for project-detail sections.
 *
 * One figure per (project, section index), code-drawn SVG only. Shared visual
 * grammar: an instrument-plate backdrop (faint dot grid), three ink tiers of
 * white hairlines, surface fills so nodes read as objects, and a single warm
 * signal per figure (halo + core). Draw-on-enter choreography, then a slow
 * idle loop. Reduced motion composes the final state statically.
 *
 * Coordinate discipline: SMIL rotate/sway pivots are absolute user-space
 * coordinates. transform-box: fill-box is scoped to .fp/.fplace only (see
 * index.css) — never put a transform attribute or SMIL-animated ancestor on
 * those elements, or the pivot shifts into bbox space.
 *
 * Mapping is index-based because zh/en configs reorder nothing — section i
 * is the same stage in both languages. Reflection sections map to undefined.
 */
import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, ReactElement, ReactNode } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useLang } from '../../i18n-hooks';
import FigPlate from './FigPlate';

/* ——— ink tiers ——— */
const S = 'rgba(255,255,255,0.8)'; /* primary line */
const S2 = 'rgba(255,255,255,0.4)'; /* secondary line */
const S3 = 'rgba(255,255,255,0.2)'; /* ghost line */
const T = '#C8C7BB'; /* the signal */
const TF = 'rgba(200,199,187,0.16)'; /* signal fill */
const F = 'rgba(255,255,255,0.05)'; /* object surface */
const F2 = 'rgba(255,255,255,0.08)'; /* lifted surface */
const MONO = "'SF Mono','Cascadia Mono','JetBrains Mono',Menlo,Consolas,monospace";

interface FigProps {
  active: boolean;
  rm: boolean;
}

const fd = (d: number) => ({ '--fd': `${d}s` }) as CSSProperties;
const place = (x: number, y: number, r = 0) =>
  ({ '--ox': `${x}px`, '--oy': `${y}px`, '--or': `${r}deg` }) as CSSProperties;

function Svg({ active, rm, children }: { active: boolean; rm: boolean; children: ReactNode }) {
  const gid = useId();
  return (
    <svg
      viewBox="0 0 240 160"
      className={'fig' + (active ? ' fig-active' : '') + (rm ? ' fig-static' : '')}
      style={{ display: 'block', width: '100%', height: 'auto' }}
      fill="none"
      strokeWidth={1.1}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <defs>
        <pattern id={gid} width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill="rgba(255,255,255,0.05)" stroke="none" />
        </pattern>
      </defs>
      <rect width="240" height="160" fill={`url(#${gid})`} stroke="none" />
      {children}
    </svg>
  );
}

/* The signature move: one signal traveling its path, halo trailing */
function Traveler({
  d,
  dur,
  begin = '0s',
  active,
  rm,
  r = 2.6,
}: {
  d: string;
  dur: string;
  begin?: string;
  active: boolean;
  rm: boolean;
  r?: number;
}) {
  if (!active || rm) return null;
  return (
    <g>
      <animateMotion dur={dur} begin={begin} repeatCount="indefinite" path={d} />
      <circle r={r * 2.3} fill={T} opacity={0.16} stroke="none" />
      <circle r={r} fill={T} stroke="none" />
    </g>
  );
}

/* The one signal moment per figure: breathing halo + solid core */
function SignalDot({
  cx,
  cy,
  r = 2.4,
  delay = 0,
  halo = true,
}: {
  cx: number;
  cy: number;
  r?: number;
  delay?: number;
  halo?: boolean;
}) {
  return (
    <>
      {halo && (
        <circle
          className="fpulse"
          style={{ '--plo': 0.12, '--phi': 0.45, ...fd(delay) } as CSSProperties}
          cx={cx}
          cy={cy}
          r={r * 3}
          stroke={T}
          strokeWidth={0.8}
        />
      )}
      <circle className="fp" style={fd(delay)} cx={cx} cy={cy} r={r} fill={T} stroke="none" />
    </>
  );
}

/* Rotation via SMIL — exact (cx,cy) pivot, no CSS transform-origin quirks */
function Spin({
  cx,
  cy,
  dur,
  active,
  rm,
  children,
}: {
  cx: number;
  cy: number;
  dur: string;
  active: boolean;
  rm: boolean;
  children: ReactNode;
}) {
  if (!active || rm) return <g>{children}</g>;
  return (
    <g>
      <animateTransform
        attributeName="transform"
        type="rotate"
        from={`0 ${cx} ${cy}`}
        to={`360 ${cx} ${cy}`}
        dur={dur}
        repeatCount="indefinite"
      />
      {children}
    </g>
  );
}

/* Gentle oscillation around a pivot (seesaw, sway) */
function Sway({
  cx,
  cy,
  deg,
  dur,
  active,
  rm,
  children,
}: {
  cx: number;
  cy: number;
  deg: number;
  dur: string;
  active: boolean;
  rm: boolean;
  children: ReactNode;
}) {
  if (!active || rm) return <g>{children}</g>;
  return (
    <g>
      <animateTransform
        attributeName="transform"
        type="rotate"
        values={`${-deg} ${cx} ${cy}; ${deg} ${cx} ${cy}; ${-deg} ${cx} ${cy}`}
        keyTimes="0;0.5;1"
        calcMode="spline"
        keySplines="0.37 0 0.63 1;0.37 0 0.63 1"
        dur={dur}
        repeatCount="indefinite"
      />
      {children}
    </g>
  );
}

/* ————————————————————— Manufacturing Copilot ————————————————————— */

/* 背景：一句宽泛的命题，被拆解成四个具体的任务节点 */
function FigDecompose({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { tasks: ['query', 'assess', 'adjust', 'sync'], stepSize: 7 }
      : { tasks: ['查询', '判断', '调整', '协调'], stepSize: 8 };
  const ys = [42, 68, 94, 120];
  return (
    <Svg active={active} rm={rm}>
      {/* the broad ask — a dashed, unsettled circle, slowly turning */}
      <Spin cx={52} cy={82} dur="36s" active={active} rm={rm}>
        <circle className="fd" pathLength={1} cx="52" cy="82" r="27" stroke={S2} strokeDasharray="4 5" />
      </Spin>
      <text className="fp" style={fd(0.25)} x="52" y="88" fontSize={15} fontFamily={MONO} fill={S} textAnchor="middle">
        ?
      </text>
      <circle className="fp" style={fd(0.3)} cx="74" cy="82" r="2" fill={S} stroke="none" />
      {/* fan out into concrete task lanes */}
      {ys.map((y, i) => (
        <g key={y}>
          <path
            className="fd"
            style={fd(0.35 + i * 0.12)}
            pathLength={1}
            d={`M74 82 C112 82 118 ${y} 164 ${y}`}
            stroke={S2}
          />
          <rect className="fp" style={fd(0.5 + i * 0.12)} x="164" y={y - 4.5} width="9" height="9" stroke={S} fill={F} />
          <text
            className="fp"
            style={fd(0.58 + i * 0.12)}
            x="182"
            y={y + 3}
            fontSize={L.stepSize}
            fontFamily={lang === 'en' ? MONO : undefined}
            letterSpacing={1}
            fill={S2}
          >
            {L.tasks[i]}
          </text>
        </g>
      ))}
      {/* idle: the question keeps decomposing, node after node */}
      <Traveler d={`M74 82 C112 82 118 ${ys[0]} 164 ${ys[0]}`} dur="5s" active={active} rm={rm} r={2.2} />
      <Traveler d={`M74 82 C112 82 118 ${ys[2]} 164 ${ys[2]}`} dur="6s" begin="-2.5s" active={active} rm={rm} r={2.2} />
    </Svg>
  );
}

/* 痛点：建议撞在信任之墙上 */
function FigBarrier({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { suggestion: 'the suggestion', wall: 'wall of trust', stepSize: 6.5 }
      : { suggestion: 'AI 建议', wall: '信任之墙', stepSize: 7.5 };
  return (
    <Svg active={active} rm={rm}>
      {/* ground line anchors the scene */}
      <path className="fp" style={fd(1.0)} d="M24 118 H216" stroke={S3} />
      {/* the suggestion, still looking for trust */}
      <circle className="fd" pathLength={1} cx="56" cy="80" r="18" stroke={S2} strokeDasharray="3 4" />
      <circle className="fp" style={fd(0.3)} cx="56" cy="80" r="2.5" fill={S2} stroke="none" />
      <text className="fp" style={fd(0.35)} x="56" y="48" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.suggestion}
      </text>
      <path className="fd" style={fd(0.4)} pathLength={1} d="M78 80 H146" stroke={S} strokeWidth={1.4} />
      <path className="fd" style={fd(0.55)} pathLength={1} d="M138 73 l9 7 -9 7" stroke={S} strokeWidth={1.4} />
      {/* the wall — hatched, planted on the ground */}
      <path className="fd" style={fd(0.7)} pathLength={1} d="M162 46 V114 M172 46 V114" stroke={S} strokeWidth={1.3} />
      <path className="fp" style={fd(0.85)} d="M162 62 h10 M162 80 h10 M162 98 h10" stroke={S3} />
      <text className="fp" style={fd(0.95)} x="167" y="132" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.wall}
      </text>
      {/* where it stops */}
      <g className="fpulse" style={{ '--plo': 0.55, '--phi': 1 } as CSSProperties}>
        <path d="M154 73 l12 14 M166 73 l-12 14" stroke={T} strokeWidth={1.4} />
      </g>
      <Traveler d="M78 80 H150" dur="3.6s" active={active} rm={rm} r={2.2} />
    </Svg>
  );
}

/* 筛选：四道评估闸门，唯二场景穿过（排产 · 调参） */
function FigScreen({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? {
          gates: ['task value', 'business', 'data maturity', 'feasibility'],
          lanes: ['scheduling', 'tuning'],
          gateSize: 5.4,
          laneSize: 6,
        }
      : {
          gates: ['任务价值', '业务价值', '数据成熟度', '技术与风险'],
          lanes: ['排产', '调参'],
          gateSize: 6.4,
          laneSize: 7,
        };
  const gates = [64, 100, 136, 172];
  const lanes = [62, 98]; /* 排产 / 调参 — the two survivors */
  const stops = [
    { y: 34, x: 64 },
    { y: 46, x: 100 },
    { y: 80, x: 64 },
    { y: 114, x: 136 },
    { y: 128, x: 100 },
    { y: 132, x: 64 },
  ];
  return (
    <Svg active={active} rm={rm}>
      {gates.map((x, i) => (
        <g key={x}>
          <path
            className="fd"
            style={fd(0.1 + i * 0.12)}
            pathLength={1}
            d={`M${x} 24 V${lanes[0] - 5} M${x} ${lanes[0] + 5} V${lanes[1] - 5} M${x} ${lanes[1] + 5} V136`}
            stroke={S2}
          />
          <path className="fp" style={fd(0.5 + i * 0.08)} d={`M${x - 4} 19 h8`} stroke={S2} />
          {/* the dimension this gate tests */}
          <text
            className="fp"
            style={fd(0.55 + i * 0.08)}
            x={x}
            y={13}
            fontSize={L.gateSize}
            fontFamily={lang === 'en' ? MONO : undefined}
            letterSpacing={lang === 'en' ? 0.4 : 0.8}
            fill={S2}
            textAnchor="middle"
          >
            {L.gates[i]}
          </text>
        </g>
      ))}
      {stops.map((s, i) => (
        <g key={`${s.y}-${s.x}`}>
          <path className="fd" style={fd(0.3 + i * 0.07)} pathLength={1} d={`M26 ${s.y} H${s.x - 5}`} stroke={S3} />
          <circle className="fp" style={fd(0.62 + i * 0.07)} cx={s.x} cy={s.y} r={2.6} stroke={S2} />
        </g>
      ))}
      {lanes.map((y, i) => (
        <g key={y}>
          <path className="fd" style={fd(0.75 + i * 0.18)} pathLength={1} d={`M26 ${y} H196`} stroke={S} strokeWidth={1.3} />
          <circle className="fd" style={fd(1.05 + i * 0.18)} pathLength={1} cx="206" cy={y} r="8" stroke={T} fill={TF} />
          <SignalDot cx={206} cy={y} r={2.2} delay={1.25 + i * 0.18} />
          {/* the scenario that made it through */}
          <text
            className="fp"
            style={fd(1.2 + i * 0.18)}
            x="206"
            y={y - 13}
            fontSize={L.laneSize}
            fontFamily={lang === 'en' ? MONO : undefined}
            letterSpacing={lang === 'en' ? 0.5 : 1.5}
            fill={T}
            opacity={0.9}
            textAnchor="middle"
          >
            {L.lanes[i]}
          </text>
        </g>
      ))}
      {/* idle: candidates keep arriving; two lanes keep clearing the screen */}
      <Traveler d={`M26 ${lanes[0]} H206`} dur="6s" active={active} rm={rm} r={2.4} />
      <Traveler d={`M26 ${lanes[1]} H206`} dur="6s" begin="-3s" active={active} rm={rm} r={2.4} />
    </Svg>
  );
}

/* 工作流：一条链路，分成 AI 与人两道——建议向上，决定向下，留痕回流 */
function FigDivision({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? {
          aiTag: 'AI',
          humanTag: 'HUMAN',
          aiSteps: ['context', 'cases', 'advice'],
          humanSteps: ['verify', 'judge', 'approve'],
          record: 'record',
          loop: 'feedback',
          stepSize: 7,
        }
      : {
          aiTag: 'AI 负责',
          humanTag: '人负责',
          aiSteps: ['聚合', '检索', '建议'],
          humanSteps: ['核实', '判断', '批准'],
          record: '留痕',
          loop: '回流',
          stepSize: 8,
        };
  const xs = [88, 124, 160];
  const yA = 48; /* AI lane */
  const yH = 108; /* human lane */
  return (
    <Svg active={active} rm={rm}>
      {/* origin: an incident enters the chain */}
      <circle className="fp" style={fd(0.05)} cx="22" cy="80" r="4" stroke={S} fill={F} />
      <path className="fd" style={fd(0.15)} pathLength={1} d="M27 80 H44" stroke={S2} />
      {/* fork into the two lanes */}
      <path className="fd" style={fd(0.25)} pathLength={1} d={`M44 80 C56 80 56 ${yA + 4} 68 ${yA}`} stroke={S2} />
      <path className="fd" style={fd(0.3)} pathLength={1} d={`M44 80 C56 80 56 ${yH - 4} 68 ${yH}`} stroke={S2} />
      {/* lane tags */}
      <text className="fp" style={fd(0.3)} x="14" y={yA - 10} fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1.2} fill={S2}>
        {L.aiTag}
      </text>
      <text className="fp" style={fd(0.35)} x="14" y={yH + 18} fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1.2} fill={T} opacity={0.9}>
        {L.humanTag}
      </text>
      {/* AI lane — thin squares, suggestions only */}
      <path className="fd" style={fd(0.35)} pathLength={1} d={`M68 ${yA} H170`} stroke={S2} />
      {xs.map((x, i) => (
        <g key={`a${x}`}>
          <rect className="fp" style={fd(0.4 + i * 0.1)} x={x - 4} y={yA - 4} width={8} height={8} stroke={S} fill={F} />
          <text
            className="fp"
            style={fd(0.5 + i * 0.1)}
            x={x}
            y={yA - 9}
            fontSize={L.stepSize}
            fontFamily={lang === 'en' ? MONO : undefined}
            letterSpacing={1}
            fill={S2}
            textAnchor="middle"
          >
            {L.aiSteps[i]}
          </text>
          <path className="fd" style={fd(0.55 + i * 0.08)} pathLength={1} d={`M${x} ${yA + 8} V${yH - 8}`} stroke={S3} strokeDasharray="2 3" />
        </g>
      ))}
      {/* human lane — signal gates, the decision lives here */}
      <path className="fd" style={fd(0.5)} pathLength={1} d={`M68 ${yH} H170`} stroke={S2} />
      {xs.map((x, i) => (
        <g key={`h${x}`}>
          <circle className="fd" style={fd(0.62 + i * 0.1)} pathLength={1} cx={x} cy={yH} r="5.5" stroke={T} fill={TF} />
          <path className="fd" style={fd(0.74 + i * 0.1)} pathLength={1} d={`M${x - 2.2} ${yH} l1.7 1.9 l3.2 -3.6`} stroke={T} strokeWidth={1.3} />
          <text
            className="fp"
            style={fd(0.82 + i * 0.1)}
            x={x}
            y={yH + 15}
            fontSize={L.stepSize}
            fontFamily={lang === 'en' ? MONO : undefined}
            letterSpacing={1}
            fill={S2}
            textAnchor="middle"
          >
            {L.humanSteps[i]}
          </text>
        </g>
      ))}
      {/* both lanes converge on one recorded decision */}
      <path className="fd" style={fd(0.9)} pathLength={1} d={`M170 ${yA} C186 ${yA} 190 66 198 74`} stroke={S2} />
      <path className="fd" style={fd(0.95)} pathLength={1} d={`M170 ${yH} C186 ${yH} 190 94 198 86`} stroke={S2} />
      <circle className="fp" style={fd(1.05)} cx="206" cy="80" r="5" stroke={T} fill={TF} />
      <SignalDot cx={206} cy={80} r={1.8} delay={1.15} halo={false} />
      <text className="fp" style={fd(1.2)} x="206" y="95" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.record}
      </text>
      {/* feedback: every decision returns as reusable knowledge */}
      <path
        className="fd"
        style={fd(1.2)}
        pathLength={1}
        d="M206 87 C206 142 40 142 30 94"
        stroke={S3}
        strokeDasharray="3 4"
      />
      <path className="fp" style={fd(1.35)} d="M27 90 l3 -6 3 6" stroke={S3} />
      <text className="fp" style={fd(1.4)} x="118" y="152" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S3} textAnchor="middle">
        {L.loop}
      </text>
      <Traveler d="M206 87 C206 142 40 142 30 94" dur="7s" active={active} rm={rm} r={2.2} />
    </Svg>
  );
}

/* 成果：PoC 验证三件事，虚线之右是蓝图与预估——验证过的不说多，没验证的不说满 */
function FigBlueprint({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { validated: 'VALIDATED', projected: 'PROJECTED', checks: ['adopted', 'feasible', 'mapped'], blueprint: 'blueprint', pilots: ['tuning', 'scheduling'], stepSize: 7 }
      : { validated: '已验证', projected: '预估', checks: ['协作认可', '流程可行', '条件明确'], blueprint: '蓝图', pilots: ['调参', '调度'], stepSize: 8 };
  const checks = [62, 84, 106];
  const tiles = [0, 1, 2, 3, 4].map((i) => 120 + i * 22);
  const pilots = new Set([0, 2]); /* 调参 · 调度 — the two validated pilots */
  return (
    <Svg active={active} rm={rm}>
      {/* the red line, literally: validated left, projected right */}
      <path className="fd" style={fd(0.15)} pathLength={1} d="M110 36 V142" stroke={S3} strokeDasharray="3 4" />
      <text className="fp" style={fd(0.1)} x="20" y="28" fontSize={lang === 'en' ? 6.5 : 8} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1.2} fill={S}>
        {L.validated}
      </text>
      <text className="fp" style={fd(0.2)} x="120" y="28" fontSize={lang === 'en' ? 6.5 : 8} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1.2} fill={S2}>
        {L.projected}
      </text>
      {/* PoC — three things it actually proved */}
      <text className="fp" style={fd(0.25)} x="20" y="50" fontSize={9} fontFamily={MONO} letterSpacing={1.5} fill={S}>
        PoC
      </text>
      {checks.map((y, i) => (
        <g key={y}>
          <circle className="fd" style={fd(0.3 + i * 0.12)} pathLength={1} cx="27" cy={y} r="4.5" stroke={T} fill={TF} />
          <path className="fd" style={fd(0.38 + i * 0.12)} pathLength={1} d={`M${27 - 1.8} ${y} l1.4 1.5 l2.7 -3`} stroke={T} strokeWidth={1.2} />
          <text className="fp" style={fd(0.44 + i * 0.12)} x="38" y={y + 3} fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2}>
            {L.checks[i]}
          </text>
        </g>
      ))}
      {/* hand-off into the blueprint */}
      <path className="fd" style={fd(0.72)} pathLength={1} d="M76 84 H106" stroke={S2} />
      <path className="fd" style={fd(0.8)} pathLength={1} d="M102 80 l6 4 -6 4" stroke={S2} />
      {/* five scenario tiles — solid signal = validated pilots, dashed = blueprint.
          Each tile carries its index; the two pilots are named above their tile. */}
      {tiles.map((x, i) => (
        <g key={x}>
          <rect
            className="fp"
            style={fd(0.85 + i * 0.08)}
            x={x}
            y="64"
            width="17"
            height="26"
            stroke={pilots.has(i) ? T : S2}
            fill={pilots.has(i) ? TF : F}
            strokeDasharray={pilots.has(i) ? undefined : '3 3'}
          />
          <text className="fp" style={fd(0.95 + i * 0.08)} x={x + 8.5} y="99" fontSize={5} fontFamily={MONO} letterSpacing={0.5} fill={S3} textAnchor="middle">
            {String(i + 1).padStart(2, '0')}
          </text>
          {pilots.has(i) && (
            <text
              className="fp"
              style={fd(1.1 + i * 0.08)}
              x={x + 8.5}
              y="59"
              fontSize={lang === 'en' ? 5 : 6}
              fontFamily={lang === 'en' ? MONO : undefined}
              letterSpacing={lang === 'en' ? 0.4 : 1}
              fill={T}
              opacity={0.9}
              textAnchor="middle"
            >
              {L.pilots[i === 0 ? 0 : 1]}
            </text>
          )}
        </g>
      ))}
      <path className="fp" style={fd(1.3)} d="M118 102 H232" stroke={S3} />
      <text className="fp" style={fd(1.35)} x="175" y="116" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S3} textAnchor="middle">
        {L.blueprint}
      </text>
      <Traveler d="M76 84 H104" dur="4s" active={active} rm={rm} r={2.2} />
    </Svg>
  );
}

/* ————————————————————— DeckBuddy ————————————————————— */

/* 背景：片子在返工里打转 */
function FigShuffle({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { loop: 'rework loop', cause: 'unclear brief', stepSize: 6.5 }
      : { loop: '返工循环', cause: '根源 · 需求不清', stepSize: 7.5 };
  return (
    <Svg active={active} rm={rm}>
      {/* rework orbit — the loop that never ships */}
      <Spin cx={120} cy={80} dur="14s" active={active} rm={rm}>
        <path d="M120 22 a58 58 0 0 1 50 29" stroke={S2} strokeDasharray="3 5" />
        <path d="M168 45 l5 11 -11 1" stroke={S2} />
      </Spin>
      {/* previous versions, slightly askew */}
      <g transform="rotate(-7 120 77)">
        <rect className="fp" style={fd(0.2)} x="82" y="52" width="76" height="50" rx="2" stroke={S3} fill={F} />
      </g>
      <g transform="rotate(6 120 77)">
        <rect className="fp" style={fd(0.35)} x="82" y="52" width="76" height="50" rx="2" stroke={S2} fill={F} />
      </g>
      <Sway cx={120} cy={80} deg={4} dur="6s" active={active} rm={rm}>
        <rect className="fd" style={fd(0.5)} pathLength={1} x="82" y="55" width="76" height="50" rx="2" stroke={S} fill={F2} />
        <path d="M92 71 h40 M92 81 h56 M92 91 h30" stroke={S3} />
      </Sway>
      <text className="fp" style={fd(0.6)} x="186" y="36" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.loop}
      </text>
      <text className="fp" style={fd(0.8)} x="120" y="132" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S3} textAnchor="middle">
        {L.cause}
      </text>
    </Svg>
  );
}

/* 痛点：重复性工作一圈圈循环 */
function FigCarousel({ active, rm }: FigProps) {
  const { lang } = useLang();
  /* Cards are placed in final coordinates — no nested transform attributes,
   * so the SMIL ring rotation is the only transform in play. */
  const cards = [
    { rect: 'M106 22 h28 v20 h-28 z', lines: 'M110 28 h20 M110 34 h14' },
    { rect: 'M160 68 h20 v28 h-20 z', lines: 'M166 74 v14 M172 74 v9' },
    { rect: 'M106 122 h28 v20 h-28 z', lines: 'M110 128 h20 M110 134 h14' },
    { rect: 'M60 68 h20 v28 h-20 z', lines: 'M66 74 v14 M72 74 v9' },
  ];
  return (
    <Svg active={active} rm={rm}>
      <circle className="fp" cx="120" cy="82" r="50" stroke={S3} strokeDasharray="2 4" />
      <Spin cx={120} cy={82} dur="16s" active={active} rm={rm}>
        {cards.map((c, i) => (
          <g key={i}>
            <path className="fd" style={fd(0.2 + i * 0.15)} pathLength={1} d={c.rect} stroke={S} fill={F} />
            <path className="fd" style={fd(0.35 + i * 0.15)} pathLength={1} d={c.lines} stroke={S3} />
          </g>
        ))}
      </Spin>
      <SignalDot cx={120} cy={82} r={2.2} delay={0.8} />
      <text className="fp" style={fd(1.0)} x="120" y="101" fontSize={lang === 'en' ? 6.5 : 7.5} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {lang === 'en' ? 'repetitive work' : '重复执行'}
      </text>
    </Svg>
  );
}

/* 用户：三层角色，逐层点亮 */
function FigTiers({ active, rm }: FigProps) {
  const tiers = [
    { x: 50, w: 140, y: 106, no: '01', role: 'Associate' },
    { x: 72, w: 96, y: 72, no: '02', role: 'Consultant' },
    { x: 94, w: 52, y: 38, no: '03', role: 'PL · Principal' },
  ];
  return (
    <Svg active={active} rm={rm}>
      {tiers.map((t, i) => (
        <g key={t.no}>
          <rect className="fd" style={fd(i * 0.2)} pathLength={1} x={t.x} y={t.y} width={t.w} height="28" stroke={S} fill={F} />
          <text
            className="fblink"
            style={fd(i * 0.9)}
            x={t.x - 10}
            y={t.y + 18}
            fontSize={7}
            fontFamily={MONO}
            letterSpacing={1}
            fill={T}
            textAnchor="end"
          >
            {t.no}
          </text>
          <text
            className="fp"
            style={fd(0.6 + i * 0.25)}
            x={t.x + t.w + 6}
            y={t.y + 18}
            fontSize={6.2}
            fontFamily={MONO}
            letterSpacing={0.8}
            fill={S2}
          >
            {t.role}
          </text>
        </g>
      ))}
      {[62, 92, 122].map((x, i) => (
        <rect key={x} className="fp" style={fd(0.5 + i * 0.1)} x={x} y="114" width="22" height="12" stroke={S3} fill={F2} />
      ))}
      <rect className="fp" style={fd(0.8)} x="84" y="80" width="30" height="12" stroke={S3} fill={F2} />
      <rect className="fp" style={fd(0.9)} x="126" y="80" width="30" height="12" stroke={S3} fill={F2} />
      <rect className="fp" style={fd(1.0)} x="108" y="46" width="24" height="12" stroke={S3} fill={F2} />
    </Svg>
  );
}

/* 理念：简报 → 生成 → 人工确认，三段管线 */
function FigPipeline({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { stages: ['brief', 'generate', 'human confirm'], stepSize: 6.5 }
      : { stages: ['简报', '生成', '人工确认'], stepSize: 7.5 };
  return (
    <Svg active={active} rm={rm}>
      <rect className="fd" pathLength={1} x="38" y="58" width="34" height="46" rx="2" stroke={S} fill={F} />
      <path className="fp" style={fd(0.3)} d="M45 70 h20 M45 78 h20 M45 86 h12" stroke={S3} />
      <path className="fd" style={fd(0.5)} pathLength={1} d="M78 81 H99 M94 76 l6 5 -6 5" stroke={S2} />
      <path className="fp" style={fd(0.7)} d="M118 67 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 z" stroke={T} fill={TF} />
      <circle className="fpulse" style={{ '--plo': 0.2, '--phi': 0.6 } as CSSProperties} cx="118" cy="81" r="16" stroke={T} strokeWidth={0.8} />
      <path className="fd" style={fd(0.9)} pathLength={1} d="M136 81 H157 M152 76 l6 5 -6 5" stroke={S2} />
      <rect className="fd" style={fd(1.0)} pathLength={1} x="164" y="58" width="34" height="46" rx="2" stroke={S} fill={F} />
      <path className="fp" style={fd(1.15)} d="M171 70 h20 M171 78 h20" stroke={S3} />
      <circle className="fd" style={fd(1.25)} pathLength={1} cx="198" cy="60" r="8" stroke={T} fill={TF} />
      <path className="fd" style={fd(1.4)} pathLength={1} d="M194 60 l3 3 5 -6" stroke={T} strokeWidth={1.4} />
      {[55, 118, 181].map((x, i) => (
        <text key={x} className="fp" style={fd(0.5 + i * 0.4)} x={x} y="120" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
          {L.stages[i]}
        </text>
      ))}
      <Traveler d="M55 52 C90 30 150 30 181 52" dur="6s" active={active} rm={rm} />
    </Svg>
  );
}

/* 成果：散落的版面归入同一套网格 */
function FigAlign({ active, rm }: FigProps) {
  const { lang } = useLang();
  return (
    <Svg active={active} rm={rm}>
      <g className="fpulse" style={{ '--plo': 0.25, '--phi': 0.7 } as CSSProperties}>
        <path d="M30 52 H210 M30 112 H210 M98 52 V112 M152 52 V112" stroke={S3} />
      </g>
      {/* Once the cards have found the shared grid, a quiet calibration sweep
          keeps the system feeling alive without replaying the entrance. */}
      {active && !rm && (
        <g opacity="0">
          <path d="M30 52 V112" stroke={T} strokeWidth={0.8} />
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0;180 0"
            dur="5.8s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0;0.62;0.62;0"
            keyTimes="0;0.12;0.82;1"
            dur="5.8s"
            repeatCount="indefinite"
          />
        </g>
      )}
      {[
        { x: 44, o: place(-34, -26, -10) },
        { x: 98, o: place(0, 28, 8) },
        { x: 152, o: place(34, -20, 10) },
      ].map((r, i) => (
        <g key={r.x} className="fplace" style={{ ...r.o, ...fd(0.3 + i * 0.25) }}>
          <g>
            {active && !rm && (
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 0;0 -1.8;0 0"
                keyTimes="0;0.5;1"
                calcMode="spline"
                keySplines="0.37 0 0.63 1;0.37 0 0.63 1"
                dur="4.6s"
                begin={`${i * 0.55}s`}
                repeatCount="indefinite"
              />
            )}
            <rect x={r.x} y="64" width="44" height="36" stroke={S} fill={F} />
            <path d={`M${r.x + 7} 76 h30 M${r.x + 7} 86 h20`} stroke={S3} />
          </g>
        </g>
      ))}
      <text className="fp" style={fd(1.2)} x="120" y="40" fontSize={lang === 'en' ? 6.5 : 7.5} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {lang === 'en' ? 'scattered layouts' : '散落的版面'}
      </text>
      <text className="fp" style={fd(1.4)} x="120" y="136" fontSize={lang === 'en' ? 6.5 : 7.5} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S3} textAnchor="middle">
        {lang === 'en' ? 'one shared grid · house template' : '归入同一套网格 · 对齐企业模板'}
      </text>
    </Svg>
  );
}

/* ————————————————————— HireNow ————————————————————— */

/* 背景：简历飞越重洋，石沉大海 */
function FigSink({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { seeker: 'seeker', employer: 'employer', resume: 'résumé', silence: 'no reply', stepSize: 7 }
      : { seeker: '求职者', employer: '雇主', resume: '简历', silence: '石沉大海', stepSize: 8 };
  return (
    <Svg active={active} rm={rm}>
      {/* two shores */}
      <circle className="fd" pathLength={1} cx="52" cy="62" r="15" stroke={S} fill={F} />
      <circle className="fp" style={fd(0.2)} cx="52" cy="57" r="3.5" stroke={S2} />
      <path className="fp" style={fd(0.25)} d="M45 71 q7 -8 14 0" stroke={S2} />
      <circle className="fd" style={fd(0.3)} pathLength={1} cx="188" cy="62" r="15" stroke={S} fill={F} />
      <circle className="fp" style={fd(0.45)} cx="188" cy="57" r="3.5" stroke={S2} />
      <path className="fp" style={fd(0.5)} d="M181 71 q7 -8 14 0" stroke={S2} />
      {/* the flight across */}
      <path className="fd" style={fd(0.6)} pathLength={1} d="M67 58 C96 24 144 24 173 58" stroke={S} strokeWidth={1.3} />
      {/* the sea, and what sinks into it */}
      <path className="fd" style={fd(0.8)} pathLength={1} d="M24 122 q12 -5 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0" stroke={S3} />
      {[112, 120, 128].map((x, i) => (
        <circle key={x} className="fsink" style={fd(i * 1.4)} cx={x} cy="64" r="2.5" fill={S2} stroke="none" />
      ))}
      <circle className="fp" style={fd(1.4)} cx="108" cy="136" r="2" fill={S3} stroke="none" />
      <circle className="fp" style={fd(1.55)} cx="134" cy="140" r="2" fill={S3} stroke="none" />
      <circle className="fp" style={fd(1.7)} cx="121" cy="145" r="1.5" fill={S3} stroke="none" />
      <text className="fp" style={fd(0.3)} x="52" y="92" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.seeker}
      </text>
      <text className="fp" style={fd(0.55)} x="188" y="92" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.employer}
      </text>
      <text className="fp" style={fd(0.7)} x="120" y="20" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.resume}
      </text>
      <text className="fp" style={fd(1.85)} x="120" y="156" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S3} textAnchor="middle">
        {L.silence}
      </text>
      <Traveler d="M67 58 C96 24 144 24 173 58" dur="4.5s" active={active} rm={rm} />
    </Svg>
  );
}

/* 痛点：一端失衡，另一端枯竭 */
function FigBalance({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { employers: 'employers', seekers: 'seekers', starved: 'starved', stepSize: 7 }
      : { employers: '雇主端', seekers: '求职者端', starved: '供给枯竭', stepSize: 8 };
  return (
    <Svg active={active} rm={rm}>
      <path className="fd" pathLength={1} d="M112 114 L120 94 L128 114 Z" stroke={S} fill={F} />
      <Sway cx={120} cy={103} deg={7} dur="8s" active={active} rm={rm}>
        <path className="fd" style={fd(0.2)} pathLength={1} d="M48 82 H192" stroke={S} strokeWidth={1.4} />
        {/* left pan, hanging from the beam */}
        <path className="fd" style={fd(0.35)} pathLength={1} d="M48 82 L42 96 M48 82 L54 96" stroke={S2} />
        <path className="fd" style={fd(0.45)} pathLength={1} d="M39 96 h18 l-3 8 h-12 z" stroke={S} fill={F} />
        {/* right pan — the side that starves */}
        <path className="fd" style={fd(0.55)} pathLength={1} d="M192 82 L186 96 M192 82 L198 96" stroke={S2} />
        <path className="fd" style={fd(0.65)} pathLength={1} d="M183 96 h18 l-3 8 h-12 z" stroke={T} fill={TF} />
      </Sway>
      {[52, 62, 72].map((x, i) => (
        <circle key={x} className="fblink" style={fd(i * 0.7)} cx={x} cy="132" r="2.5" fill={S2} stroke="none" />
      ))}
      {[168, 178, 188].map((x, i) => (
        <circle key={x} className="fp" style={fd(1.0 + i * 0.1)} cx={x} cy="132" r="2.5" fill={S} stroke="none" />
      ))}
      <text className="fp" style={fd(0.5)} x="45" y="72" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.employers}
      </text>
      <text className="fp" style={fd(0.7)} x="195" y="72" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.seekers}
      </text>
      <text className="fp" style={fd(1.6)} x="62" y="148" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S3} textAnchor="middle">
        {L.starved}
      </text>
    </Svg>
  );
}

/* 用户：一端在筛，一端在等 */
function FigTwoSides({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { screening: 'employers · screening', waiting: 'seekers · waiting', stepSize: 7 }
      : { screening: '雇主 · 在筛', waiting: '求职者 · 在等', stepSize: 8 };
  return (
    <Svg active={active} rm={rm}>
      {/* the screening side */}
      <rect className="fd" pathLength={1} x="22" y="42" width="88" height="78" stroke={S} fill={F} />
      <path className="fp" style={fd(0.3)} d="M32 56 h68 M32 68 h68 M32 80 h68 M32 92 h68 M32 104 h68" stroke={S3} />
      <g className="fscan">
        <circle cx="66" cy="56" r="9" stroke={T} fill="rgba(200,199,187,0.08)" />
        <path d="M73 63 l7 7" stroke={T} />
      </g>
      {/* the waiting side — a clock with ticks */}
      <rect className="fd" style={fd(0.2)} pathLength={1} x="130" y="42" width="88" height="78" stroke={S} fill={F} />
      <circle className="fd" style={fd(0.5)} pathLength={1} cx="174" cy="74" r="14" stroke={S} />
      <path className="fp" style={fd(0.65)} d="M174 61.5 v3.5 M174 83 v3.5 M161.5 74 h3.5 M183 74 h3.5" stroke={S2} />
      <Spin cx={174} cy={74} dur="5s" active={active} rm={rm}>
        <path d="M174 74 V64" stroke={T} strokeWidth={1.3} />
      </Spin>
      <circle className="fblink" cx="168" cy="106" r="2.5" fill={S2} stroke="none" />
      <circle className="fblink" style={fd(0.9)} cx="180" cy="106" r="2.5" fill={S2} stroke="none" />
      <text className="fp" style={fd(0.75)} x="66" y="136" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.screening}
      </text>
      <text className="fp" style={fd(0.9)} x="174" y="136" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.waiting}
      </text>
    </Svg>
  );
}

/* 理念：六维匹配，扫描不息 */
function FigRadar({ active, rm }: FigProps) {
  const { lang } = useLang();
  const dims =
    lang === 'en'
      ? ['hard skills', 'soft skills', 'experience', 'timezone', 'english', 'comp']
      : ['硬技能', '软技能', '经验', '时区', '英语', '薪酬'];
  const dimSize = lang === 'en' ? 6.5 : 7.5;
  const cx = 120;
  const cy = 82;
  const R = 46;
  const vals = [38, 28, 42, 24, 34, 30];
  const vals2 = [30, 36, 34, 32, 26, 38];
  const pt = (i: number, r: number) => {
    const a = (i * 60 * Math.PI) / 180;
    return `${cx + r * Math.sin(a)},${cy - r * Math.cos(a)}`;
  };
  const poly = (v: number[]) => v.map((r, i) => pt(i, r)).join(' ');
  /* label seats around the rim — middle top/bottom, outward on the sides */
  const seats = [
    { x: 120, y: 22, anchor: 'middle' as const },
    { x: 172, y: 55, anchor: 'start' as const },
    { x: 172, y: 114, anchor: 'start' as const },
    { x: 120, y: 145, anchor: 'middle' as const },
    { x: 68, y: 114, anchor: 'end' as const },
    { x: 68, y: 55, anchor: 'end' as const },
  ];
  return (
    <Svg active={active} rm={rm}>
      {/* dotted instrument rings */}
      {[15, 30, 45].map((r, i) => (
        <circle key={r} className="fd" style={fd(i * 0.15)} pathLength={1} cx={cx} cy={cy} r={r} stroke={S3} strokeDasharray="1 3" />
      ))}
      {vals.map((_, i) => (
        <path key={`ax${i}`} className="fd" style={fd(0.45)} pathLength={1} d={`M${cx} ${cy} L${pt(i, R)}`} stroke={S3} />
      ))}
      {/* the six-dimension fit — a living polygon */}
      <polygon className="fd" style={fd(0.6)} pathLength={1} points={poly(vals)} stroke={T} strokeWidth={1.3} fill={TF}>
        {active && !rm && (
          <animate
            attributeName="points"
            values={`${poly(vals)};${poly(vals2)};${poly(vals)}`}
            keyTimes="0;0.5;1"
            calcMode="spline"
            keySplines="0.37 0 0.63 1;0.37 0 0.63 1"
            dur="9s"
            repeatCount="indefinite"
          />
        )}
      </polygon>
      {/* sweep */}
      <Spin cx={cx} cy={cy} dur="9s" active={active} rm={rm}>
        <path d={`M${cx} ${cy} L${cx} ${cy - 44} L${cx + 22} ${cy - 39} Z`} fill={T} stroke="none" opacity={0.14} />
        <path d={`M${cx} ${cy} L${cx} ${cy - 44}`} stroke={T} strokeWidth="1" opacity={0.5} />
      </Spin>
      <SignalDot cx={cx} cy={cy} r={2} delay={0.9} halo={false} />
      {dims.map((d, i) => (
        <text
          key={d}
          className="fp"
          style={fd(0.7 + i * 0.08)}
          x={seats[i].x}
          y={seats[i].y}
          fontSize={dimSize}
          fontFamily={lang === 'en' ? MONO : undefined}
          letterSpacing={1}
          fill={S2}
          textAnchor={seats[i].anchor}
        >
          {d}
        </text>
      ))}
    </Svg>
  );
}

/* 成果：两道弧合成一个环 */
function FigRing({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { seekers: 'seekers wait', employers: 'employers trust', loop: 'loop closed', stepSize: 6.5 }
      : { seekers: '求职者敢等', employers: '雇主敢信', loop: '双边闭环', stepSize: 8 };
  return (
    <Svg active={active} rm={rm}>
      {/* the ring they complete together */}
      <circle className="fp" cx="120" cy="80" r="48" stroke={S3} />
      {/* candidate side — dashed, still provisional */}
      <path className="fd" style={fd(0.2)} pathLength={1} d="M120 32 A48 48 0 0 0 120 128" stroke={S} strokeDasharray="4 4" strokeWidth={1.2} />
      {/* employer side — solid signal */}
      <path className="fd" style={fd(0.5)} pathLength={1} d="M120 32 A48 48 0 0 1 120 128" stroke={T} strokeWidth={1.8} />
      {/* where they meet */}
      <SignalDot cx={120} cy={32} r={2.4} delay={0.9} />
      <path className="fp" style={fd(1.2)} d="M112 127 l5 5 10 -11" stroke={T} strokeWidth={1.6} />
      <text className="fp" style={fd(0.85)} x="44" y="84" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.seekers}
      </text>
      <text className="fp" style={fd(1.0)} x="200" y="84" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.employers}
      </text>
      <text className="fp" style={fd(1.3)} x="120" y="18" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S3} textAnchor="middle">
        {L.loop}
      </text>
      <Traveler d="M120 32 A48 48 0 0 0 120 128" dur="7s" active={active} rm={rm} r={2.2} />
      <Traveler d="M120 32 A48 48 0 0 1 120 128" dur="7s" begin="-3.5s" active={active} rm={rm} r={2.2} />
    </Svg>
  );
}

/* ————————————————————— UX Metrics ————————————————————— */

/* 背景：四套口径，各自为政 */
function FigDiscord({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { teams: ['team A', 'team B', 'team C', 'team D'], stepSize: 6.5 }
      : { teams: ['口径 A', '口径 B', '口径 C', '口径 D'], stepSize: 7.5 };
  return (
    <Svg active={active} rm={rm}>
      <path className="fp" d="M120 30 V130 M40 80 H200" stroke={S3} />
      {/* bar-chart dialect */}
      <g className="fpulse" style={{ '--plo': 0.4, '--phi': 1 } as CSSProperties}>
        <path d="M46 66 v-10 M54 66 v-18 M62 66 v-14" stroke={S2} strokeWidth={2.5} />
        <path d="M42 66 h24" stroke={S3} />
      </g>
      {/* line-chart dialect */}
      <g className="fpulse" style={{ '--plo': 0.4, '--phi': 1, ...fd(0.7) } as CSSProperties}>
        <path d="M148 64 l12 -8 12 6 12 -10" stroke={S2} strokeWidth={1.3} />
        <circle cx="148" cy="64" r="1.4" fill={S2} stroke="none" />
        <circle cx="172" cy="62" r="1.4" fill={S2} stroke="none" />
        <circle cx="184" cy="52" r="1.4" fill={S2} stroke="none" />
      </g>
      {/* pie dialect */}
      <g className="fpulse" style={{ '--plo': 0.4, '--phi': 1, ...fd(1.3) } as CSSProperties}>
        <circle cx="58" cy="106" r="10" stroke={S2} />
        <path d="M58 106 L58 96 A10 10 0 0 1 67 110 Z" fill={F2} stroke={S2} strokeWidth={0.8} />
      </g>
      {/* scatter dialect */}
      <g className="fpulse" style={{ '--plo': 0.4, '--phi': 1, ...fd(1.9) } as CSSProperties}>
        <circle cx="152" cy="100" r="2" fill={S2} stroke="none" />
        <circle cx="164" cy="110" r="2" fill={S2} stroke="none" />
        <circle cx="176" cy="102" r="2" fill={S2} stroke="none" />
        <circle cx="186" cy="112" r="2" fill={S2} stroke="none" />
      </g>
      {[
        { x: 54, y: 30 },
        { x: 172, y: 30 },
        { x: 58, y: 132 },
        { x: 169, y: 132 },
      ].map((p, i) => (
        <text key={i} className="fp" style={fd(0.3 + i * 0.5)} x={p.x} y={p.y} fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S3} textAnchor="middle">
          {L.teams[i]}
        </text>
      ))}
    </Svg>
  );
}

/* 性质：四周，走到提案为止 */
function FigTimeline({ active, rm }: FigProps) {
  const { lang } = useLang();
  const weeks = lang === 'en' ? ['W1', 'W2', 'W3'] : ['第1周', '第2周', '第3周'];
  return (
    <Svg active={active} rm={rm}>
      <path className="fd" pathLength={1} d="M30 92 H206" stroke={S} strokeWidth={1.3} />
      <path className="fp" style={fd(0.3)} d="M74 86 v12 M118 86 v12 M162 86 v12" stroke={S2} />
      {[74, 118, 162].map((x, i) => (
        <text key={x} className="fp" style={fd(0.4 + i * 0.15)} x={x} y="112" fontSize={lang === 'en' ? 6.5 : 7} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={0.8} fill={S3} textAnchor="middle">
          {weeks[i]}
        </text>
      ))}
      {[30, 74, 118, 162].map((x, i) => (
        <circle key={x} className="fp" style={fd(0.2 + i * 0.2)} cx={x} cy="92" r="3.5" fill={S} stroke="none" />
      ))}
      {/* the proposal at the end of week four */}
      <path className="fd" style={fd(1.0)} pathLength={1} d="M206 92 V54" stroke={S} strokeWidth={1.3} />
      <path className="fp" style={fd(1.2)} d="M206 54 l18 7 -18 7 z" stroke={T} fill={TF} strokeWidth={1.2} />
      <text className="fp" style={fd(1.35)} x="213" y="42" fontSize={lang === 'en' ? 6.5 : 7} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={0.8} fill={S2} textAnchor="middle">
        {lang === 'en' ? 'proposal' : '提案'}
      </text>
      <Traveler d="M30 92 H206" dur="5s" active={active} rm={rm} />
    </Svg>
  );
}

/* 挑战：四个难点，各占一格 */
function FigQuadrants({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { q: ['comparable', 'long-term', 'unified', 'differentiated'], stepSize: 6 }
      : { q: ['可比性', '长期性', '统一性', '差异性'], stepSize: 7.5 };
  return (
    <Svg active={active} rm={rm}>
      <rect className="fd" pathLength={1} x="44" y="24" width="152" height="112" stroke={S} fill="rgba(255,255,255,0.02)" />
      <path className="fd" style={fd(0.3)} pathLength={1} d="M120 24 V136 M44 80 H196" stroke={S3} />
      {/* the balance — 可比性 */}
      <g className="fp" style={fd(0.5)}>
        <path d="M82 42 v22" stroke={S2} />
        <path d="M66 48 h32" stroke={S2} />
        <path d="M66 48 l-4 9 h8 z M98 48 l-4 9 h8 z" stroke={S2} fill={F} />
      </g>
      {/* the hourglass — 长期性 */}
      <g className="fp" style={fd(0.7)}>
        <path d="M156 42 h16 l-8 11 8 11 h-16 l8 -11 z" stroke={S2} fill={F} />
      </g>
      {/* the grid — 统一性 */}
      <g className="fp" style={fd(0.9)}>
        <rect x="66" y="94" width="10" height="10" stroke={S2} fill={F} />
        <rect x="80" y="94" width="10" height="10" stroke={S2} fill={F} />
        <rect x="66" y="108" width="10" height="10" stroke={S2} fill={F} />
        <rect x="80" y="108" width="10" height="10" stroke={S2} fill={F} />
      </g>
      {/* the lock — 差异性 */}
      <g className="fp" style={fd(1.1)}>
        <path d="M160 96 q10 -10 12 0" stroke={S2} />
        <circle cx="166" cy="106" r="7" stroke={S2} fill={F} />
        <circle cx="166" cy="106" r="1.6" fill={S2} stroke="none" />
      </g>
      {[
        { x: 82, y: 74 },
        { x: 158, y: 74 },
        { x: 80, y: 130 },
        { x: 166, y: 130 },
      ].map((p, i) => (
        <text key={i} className="fp" style={fd(0.6 + i * 0.2)} x={p.x} y={p.y} fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={0.8} fill={S2} textAnchor="middle">
          {L.q[i]}
        </text>
      ))}
    </Svg>
  );
}

/* 理念：双层框架，信号沿传导链下行 */
function FigCascade({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { common: 'common metrics', contextual: 'contextual metrics', chain: 'GLM chain', stepSize: 6.5 }
      : { common: '通用指标', contextual: '场景化指标', chain: '传导链', stepSize: 7.5 };
  return (
    <Svg active={active} rm={rm}>
      <rect className="fd" pathLength={1} x="40" y="22" width="160" height="26" stroke={S} fill={F} />
      {[60, 100, 140, 180].map((x, i) => (
        <circle key={x} className="fp" style={fd(0.3 + i * 0.08)} cx={x} cy="35" r="2.5" fill={S2} stroke="none" />
      ))}
      <rect className="fd" style={fd(0.6)} pathLength={1} x="40" y="112" width="160" height="26" stroke={S} fill={F} />
      {[52, 84, 116, 148, 180].map((x, i) => (
        <circle key={x} className="fp" style={fd(0.8 + i * 0.08)} cx={x} cy="125" r="2.5" fill={S2} stroke="none" />
      ))}
      {/* the aggregation point */}
      <rect className="fd" style={fd(0.9)} pathLength={1} x="104" y="66" width="32" height="22" stroke={T} fill={TF} />
      <path className="fd" style={fd(1.05)} pathLength={1} d="M124 72 h-10 l7 5.5 -7 5.5 h10" stroke={T} strokeWidth={1.2} />
      <path className="fd" style={fd(1.2)} pathLength={1} d="M120 48 V66 M120 88 V112" stroke={S2} />
      <path className="fd" style={fd(1.3)} pathLength={1} d="M70 48 C80 60 90 66 102 72" stroke={S3} />
      <path className="fd" style={fd(1.4)} pathLength={1} d="M170 48 C160 60 150 66 138 72" stroke={S3} />
      <text className="fp" style={fd(0.4)} x="120" y="14" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.common}
      </text>
      <text className="fp" style={fd(1.0)} x="146" y="81" fontSize={lang === 'en' ? 6 : L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={0.8} fill={T} opacity={0.85}>
        {L.chain}
      </text>
      <text className="fp" style={fd(0.9)} x="120" y="152" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.contextual}
      </text>
      {/* signals descend the chain */}
      <Traveler d="M120 48 V66" dur="3.5s" active={active} rm={rm} r={2} />
      <Traveler d="M120 88 V112" dur="4s" begin="-1.8s" active={active} rm={rm} r={2} />
    </Svg>
  );
}

/* 成果：看板成形，未验证的一格留虚线 */
function FigDashHonest({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { cards: ['framework', 'metric pool'], unverified: 'unverified', stepSize: 6 }
      : { cards: ['双层框架', '指标池'], unverified: '未验证', stepSize: 7 };
  return (
    <Svg active={active} rm={rm}>
      <rect className="fd" pathLength={1} x="30" y="24" width="180" height="112" stroke={S} fill="rgba(255,255,255,0.02)" />
      <path className="fd" style={fd(0.2)} pathLength={1} d="M30 40 H210" stroke={S3} />
      <g className="fp" style={fd(0.4)}>
        <rect x="42" y="50" width="48" height="24" stroke={S2} fill={F} />
        <path d="M48 58 h20 M48 66 h28" stroke={S3} />
      </g>
      <g className="fp" style={fd(0.55)}>
        <rect x="96" y="50" width="48" height="24" stroke={S2} fill={F} />
        <path d="M102 58 h20 M102 66 h28" stroke={S3} />
      </g>
      <rect className="fp" style={fd(0.7)} x="150" y="50" width="48" height="24" stroke={S2} strokeDasharray="3 3" opacity={0.7} />
      {[66, 120].map((x, i) => (
        <text key={x} className="fp" style={fd(0.6 + i * 0.15)} x={x} y="86" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={0.8} fill={S3} textAnchor="middle">
          {L.cards[i]}
        </text>
      ))}
      <text className="fp" style={fd(0.85)} x="174" y="64" fontSize={lang === 'en' ? 5.8 : L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={0.6} fill={S2} textAnchor="middle">
        {L.unverified}
      </text>
      <path className="fp" style={fd(0.9)} d="M70 122 v4 M110 122 v4 M150 122 v4" stroke={S3} />
      <path className="fd" style={fd(1.0)} pathLength={1} d="M42 118 C70 108 90 96 118 100 S170 84 198 80" stroke={T} strokeWidth={1.6} />
      <path className="fp" style={fd(1.2)} d="M42 126 h156" stroke={S3} />
    </Svg>
  );
}

/* ————————————————————— DG Portal ————————————————————— */

/* 背景：散点归队成三个数据域 */
function FigSwarm({ active, rm }: FigProps) {
  const { lang } = useLang();
  const cols = [70, 120, 170];
  const scatter = [
    place(-38, -26), place(30, -34), place(-18, 30), place(44, 18), place(-46, 6), place(26, 40),
    place(-30, 22), place(38, -14), place(-42, -18), place(22, 34), place(-26, -38), place(48, -28),
    place(-36, 38), place(28, -8), place(-48, -8), place(36, 28), place(-20, -32), place(42, 42),
  ];
  const tealRow = [2, 4, 3];
  const dots = cols.flatMap((x, c) =>
    [44, 60, 76, 92, 108, 124].map((y, r) => ({ x, y, key: `${c}-${r}`, teal: r === tealRow[c] }))
  );
  return (
    <Svg active={active} rm={rm}>
      {dots.map((d, i) => (
        <circle
          key={d.key}
          className="fplace"
          style={{ ...scatter[i], ...fd(0.1 + i * 0.05) }}
          cx={d.x}
          cy={d.y}
          r="3"
          fill={d.teal ? T : S2}
          stroke="none"
        />
      ))}
      {/* domain frames settle around each column */}
      {cols.map((x, i) => (
        <g key={x}>
          <rect className="fd" style={fd(1.0 + i * 0.12)} pathLength={1} x={x - 14} y="36" width="28" height="96" rx="7" stroke={S3} />
          <path className="fp" style={fd(1.2 + i * 0.1)} d={`M${x - 6} 28 h12`} stroke={S2} />
        </g>
      ))}
      <text className="fp" style={fd(0.15)} x="22" y="18" fontSize={lang === 'en' ? 6 : 7} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S3}>
        {lang === 'en' ? '56 sources' : '56 个来源'}
      </text>
      {cols.map((x, i) => (
        <text key={`l${x}`} className="fp" style={fd(1.3 + i * 0.1)} x={x} y="148" fontSize={lang === 'en' ? 5.8 : 6.5} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={0.8} fill={S2} textAnchor="middle">
          {lang === 'en' ? `domain 0${i + 1}` : `数据域 0${i + 1}`}
        </text>
      ))}
    </Svg>
  );
}

/* 用户：三条学习路径，各自向上 */
function FigPaths({ active, rm }: FigProps) {
  const { lang } = useLang();
  const paths = [
    { d: 'M34 128 H88 V84 H150 V44 H206', s: S, dur: '6s' },
    { d: 'M34 128 H68 V108 H100 V88 H132 V68 H164 V52 H206', s: S2, dur: '7.5s' },
    { d: 'M34 128 H54 V118 H74 V108 H94 V98 H114 V88 H134 V80 H206', s: S3, dur: '9s' },
  ];
  const legend =
    lang === 'en'
      ? [
          { label: 'expert', s: S },
          { label: 'advanced', s: S2 },
          { label: 'business', s: S3 },
        ]
      : [
          { label: '数据专家', s: S },
          { label: '进阶用户', s: S2 },
          { label: '业务用户', s: S3 },
        ];
  return (
    <Svg active={active} rm={rm}>
      {paths.map((p, i) => (
        <path key={p.d} className="fd" style={fd(0.2 + i * 0.25)} pathLength={1} d={p.d} stroke={p.s} />
      ))}
      {paths.map((p, i) => (
        <Traveler key={`t${i}`} d={p.d} dur={p.dur} begin={`-${i * 2.2}s`} active={active} rm={rm} r={2.5} />
      ))}
      <circle className="fp" style={fd(1.2)} cx="34" cy="128" r="3.5" fill={S} stroke="none" />
      {legend.map((l, i) => (
        <g key={l.label}>
          <path className="fp" style={fd(0.9 + i * 0.12)} d={`M14 ${28 + i * 13} h16`} stroke={l.s} strokeWidth={1.6} />
          <text className="fp" style={fd(0.95 + i * 0.12)} x="36" y={31 + i * 13} fontSize={lang === 'en' ? 6 : 7} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={0.8} fill={S2}>
            {l.label}
          </text>
        </g>
      ))}
    </Svg>
  );
}

/* 成果：8 小时到 4 小时 */
function FigHalve({ active, rm }: FigProps) {
  const { lang } = useLang();
  return (
    <Svg active={active} rm={rm}>
      {/* the working day — half of it given back */}
      <circle className="fd" pathLength={1} cx="84" cy="80" r="40" stroke={S2} />
      <path className="fp" style={fd(0.2)} d="M84 44 v3.5 M84 112.5 v3.5 M48 80 h3.5 M116.5 80 h3.5" stroke={S3} />
      <path className="fd" style={fd(0.4)} pathLength={1} d="M84 40 A40 40 0 0 1 84 120" stroke={T} strokeWidth={2.5} />
      {/* before → after */}
      <path className="fd" style={fd(0.6)} pathLength={1} d="M146 126 H208" stroke={S2} />
      <path className="fd" style={fd(0.8)} pathLength={1} d="M162 126 V58" stroke={S} strokeWidth={4} />
      <path className="fd" style={fd(1.0)} pathLength={1} d="M192 126 V92" stroke={T} strokeWidth={4} />
      <path className="fp" style={fd(1.15)} d="M156 92 h16" stroke={S3} strokeDasharray="2 3" />
      <text className="fp" style={fd(0.9)} x="162" y="50" fontSize={8} fontFamily={MONO} letterSpacing={0.5} fill={S2} textAnchor="middle">
        8h
      </text>
      <text className="fp" style={fd(1.1)} x="192" y="84" fontSize={8} fontFamily={MONO} letterSpacing={0.5} fill={T} textAnchor="middle">
        4h
      </text>
      <text className="fp" style={fd(1.3)} x="177" y="142" fontSize={7} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S3} textAnchor="middle">
        {lang === 'en' ? 'per task' : '单次任务'}
      </text>
    </Svg>
  );
}

/* ————————————————————— iCustomer ————————————————————— */

/* 背景：系统留在桌上，人走在路上 */
function FigDeskToPhone({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { desk: 'stuck on PC', road: 'reps on the road', stepSize: 6.5 }
      : { desk: '系统只在 PC 上', road: '代表在路上', stepSize: 7.5 };
  return (
    <Svg active={active} rm={rm}>
      <rect className="fd" pathLength={1} x="26" y="44" width="92" height="58" rx="2" stroke={S} fill={F} />
      <path className="fd" style={fd(0.2)} pathLength={1} d="M66 102 v10 M52 112 h28" stroke={S} />
      <path className="fp" style={fd(0.35)} d="M36 58 h72 M36 70 h72 M36 82 h72" stroke={S3} />
      <path className="fp" style={fd(0.55)} d="M100 50 l10 10 M110 50 l-10 10" stroke={S2} />
      <path className="fp" style={fd(0.7)} d="M124 84 C146 70 158 68 172 76" stroke={S2} strokeDasharray="2 4" />
      <rect className="fd" style={fd(0.85)} pathLength={1} x="172" y="50" width="36" height="62" rx="6" stroke={T} fill={TF} strokeWidth={1.3} />
      <path className="fp" style={fd(1.0)} d="M180 62 h20 M180 70 h14" stroke={T} opacity={0.5} />
      <path className="fp" style={fd(1.1)} d="M186 104 h8" stroke={T} />
      <g className="fpulse" style={{ '--plo': 0.25, '--phi': 0.8 } as CSSProperties}>
        <path d="M182 40 q8 -8 16 0 M176 32 q14 -14 28 0" stroke={T} />
      </g>
      <text className="fp" style={fd(0.65)} x="72" y="134" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.desk}
      </text>
      <text className="fp" style={fd(1.15)} x="190" y="134" fontSize={lang === 'en' ? 6 : L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.road}
      </text>
      <Traveler d="M124 84 C146 70 158 68 172 76" dur="5s" active={active} rm={rm} />
    </Svg>
  );
}

/* 用户：代表的一天 */
function FigDayJourney({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { start: 'set out', visit: 'visit', logged: 'logged', stepSize: 6.5 }
      : { start: '出发', visit: '拜访', logged: '当日记录', stepSize: 7.5 };
  return (
    <Svg active={active} rm={rm}>
      <path className="fd" pathLength={1} d="M24 118 H216" stroke={S3} />
      <path className="fp" style={fd(0.3)} d="M64 118 v4 M96 118 v4 M128 118 v4 M160 118 v4" stroke={S3} />
      {/* out on the road and back */}
      <path className="fd" style={fd(0.4)} pathLength={1} d="M44 118 C84 56 156 56 196 118" stroke={S} strokeWidth={1.4} />
      {/* home base */}
      <path className="fp" style={fd(0.7)} d="M38 118 l6 -7 6 7 M40 116 v6 h8 v-6" stroke={S} fill={F} />
      {/* the visit */}
      <path className="fp" style={fd(0.9)} d="M120 74 a6 6 0 0 1 6 6 c0 4 -6 10 -6 10 s-6 -6 -6 -10 a6 6 0 0 1 6 -6 z" stroke={T} fill={TF} />
      {/* logged by the end of the day */}
      <path className="fp" style={fd(1.1)} d="M189 115 l4 5 8 -9" stroke={T} strokeWidth={1.4} />
      <text className="fp" style={fd(0.8)} x="44" y="134" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.start}
      </text>
      <text className="fp" style={fd(1.0)} x="120" y="104" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.visit}
      </text>
      <text className="fp" style={fd(1.2)} x="196" y="134" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.logged}
      </text>
      <Traveler d="M44 118 C84 56 156 56 196 118" dur="8s" active={active} rm={rm} />
    </Svg>
  );
}

/* 成果：散落的应用收进一部手机 */
function FigIntoPhone({ active, rm }: FigProps) {
  const { lang } = useLang();
  const tiles = [
    { x: 103, y: 50, o: place(-72, -32, -12), key: false },
    { x: 128, y: 50, o: place(62, -38, 10), key: false },
    { x: 103, y: 82, o: place(-86, 22, 8), key: false },
    { x: 128, y: 82, o: place(72, 28, -8), key: true },
    { x: 103, y: 114, o: place(-58, 46, -14), key: false },
    { x: 128, y: 114, o: place(68, 52, 12), key: false },
  ];
  return (
    <Svg active={active} rm={rm}>
      <rect className="fd" pathLength={1} x="95" y="26" width="50" height="108" rx="8" stroke={S} fill={F} strokeWidth={1.3} />
      <path className="fp" style={fd(0.2)} d="M108 34 h24" stroke={S3} />
      <path className="fp" style={fd(1.2)} d="M95 74 H145 M95 106 H145 M120 42 V134" stroke={S3} opacity={0.5} />
      <path className="fp" style={fd(1.35)} d="M112 128 h16" stroke={S2} />
      {tiles.map((t, i) => (
        <rect
          key={i}
          className="fplace"
          style={{ ...t.o, ...fd(0.35 + i * 0.13) }}
          x={t.x}
          y={t.y}
          width="14"
          height="16"
          stroke={t.key ? T : S2}
          fill={t.key ? TF : F2}
        />
      ))}
      <text className="fp" style={fd(0.3)} x="52" y="30" fontSize={lang === 'en' ? 6 : 7} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S3} textAnchor="middle">
        {lang === 'en' ? 'scattered apps' : '散落的应用'}
      </text>
      <text className="fp" style={fd(1.45)} x="120" y="152" fontSize={lang === 'en' ? 6.5 : 7.5} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={S2} textAnchor="middle">
        {lang === 'en' ? 'one mobile platform' : '统一移动平台'}
      </text>
    </Svg>
  );
}

/* ————————————————————— BK Ostore ————————————————————— */

/* 背景：直线被堵，只能绕格子走 */
function FigMaze({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { sales: 'sales', deal: 'deal', blocked: 'blocked', stepSize: 6.5 }
      : { sales: '销售', deal: '成单', blocked: '断点', stepSize: 7.5 };
  return (
    <Svg active={active} rm={rm}>
      <path
        className="fd"
        pathLength={1}
        d="M60 30 H200 M60 60 H200 M60 90 H200 M60 120 H200 M60 30 V120 M95 30 V120 M130 30 V120 M165 30 V120 M200 30 V120"
        stroke={S3}
      />
      <path className="fp" style={fd(0.5)} d="M88 68 l14 14 M102 68 l-14 14" stroke={S2} />
      <path className="fp" style={fd(0.65)} d="M158 38 l14 14 M172 38 l-14 14" stroke={S2} />
      <path
        className="fd"
        style={{ ...fd(0.8), animationDuration: '2.2s' }}
        pathLength={1}
        d="M32 45 H81 V101 H134 V73 H186 V101 H208"
        stroke={T}
        strokeWidth={1.8}
      />
      <circle className="fp" style={fd(0.75)} cx="32" cy="45" r="3.5" fill={S} stroke="none" />
      <SignalDot cx={208} cy={101} r={3.2} delay={2.6} />
      <text className="fp" style={fd(0.7)} x="10" y="48" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={0.8} fill={S2}>
        {L.sales}
      </text>
      <text className="fp" style={fd(0.55)} x="112" y="114" fontSize={lang === 'en' ? 6 : L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={0.8} fill={S3} textAnchor="middle">
        {L.blocked}
      </text>
      <text className="fp" style={fd(2.7)} x="208" y="136" fontSize={L.stepSize} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={0.8} fill={T} opacity={0.9} textAnchor="middle">
        {L.deal}
      </text>
    </Svg>
  );
}

/* 用户：三条主线，各自通畅 */
function FigLanes({ active, rm }: FigProps) {
  const { lang } = useLang();
  const lanes =
    lang === 'en'
      ? ['quote', 'order', 'pay · ship']
      : ['报价', '下单', '支付 · 发货'];
  return (
    <Svg active={active} rm={rm}>
      <path className="fd" pathLength={1} d="M24 50 H216 M24 82 H216 M24 114 H216" stroke={S2} strokeWidth={1.2} />
      <path className="fp" style={fd(0.25)} d="M208 47 l6 3 -6 3 M208 79 l6 3 -6 3 M208 111 l6 3 -6 3" stroke={S3} />
      <path className="fp" style={fd(0.3)} d="M80 44 v12 M80 76 v12 M80 108 v12 M160 44 v12 M160 76 v12 M160 108 v12" stroke={S3} />
      {[80, 160].flatMap((x) => [50, 82, 114].map((y) => ({ x, y }))).map((n, i) => (
        <circle key={i} className="fp" style={fd(0.4 + i * 0.08)} cx={n.x} cy={n.y} r="3" fill={S} stroke="none" />
      ))}
      {lanes.map((l, i) => (
        <text key={l} className="fp" style={fd(0.5 + i * 0.15)} x="26" y={42 + i * 32} fontSize={lang === 'en' ? 6 : 7} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={0.8} fill={S3}>
          {l}
        </text>
      ))}
      <Traveler d="M24 50 H216" dur="5s" active={active} rm={rm} />
      <Traveler d="M24 82 H216" dur="6.5s" begin="-2s" active={active} rm={rm} />
      <Traveler d="M24 114 H216" dur="8s" begin="-4s" active={active} rm={rm} />
    </Svg>
  );
}

/* 成果：断点被接成一条实线 */
function FigReconnect({ active, rm }: FigProps) {
  const { lang } = useLang();
  return (
    <Svg active={active} rm={rm}>
      <path className="fp" d="M28 84 H92" stroke={S2} strokeDasharray="4 4" />
      <path className="fp" style={fd(0.2)} d="M148 84 H212" stroke={S2} strokeDasharray="4 4" />
      <circle className="fp" style={fd(0.3)} cx="28" cy="84" r="5" stroke={S} fill={F} />
      <circle className="fp" style={fd(0.4)} cx="212" cy="84" r="5" stroke={S} fill={F} />
      <path className="fp" style={fd(0.5)} d="M98 76 v16 M142 76 v16" stroke={S3} />
      <path className="fd" style={fd(0.7)} pathLength={1} d="M92 84 H148" stroke={T} strokeWidth={2.5} />
      <SignalDot cx={120} cy={84} r={3} delay={0.9} />
      <text className="fp" style={fd(0.6)} x="60" y="66" fontSize={lang === 'en' ? 6 : 7} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={0.8} fill={S3} textAnchor="middle">
        {lang === 'en' ? 'broken' : '断点'}
      </text>
      <text className="fp" style={fd(1.1)} x="120" y="66" fontSize={lang === 'en' ? 6.5 : 7.5} fontFamily={lang === 'en' ? MONO : undefined} letterSpacing={1} fill={T} opacity={0.9} textAnchor="middle">
        {lang === 'en' ? 'reconnected' : '接成实线'}
      </text>
      <Traveler d="M28 84 H212" dur="6s" active={active} rm={rm} />
    </Svg>
  );
}

/* ————————————————————— 剧创 AI ————————————————————— */

/* 背景：虚线的方法论，落成一条实体的生产线 */
function FigMethodToLine({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { method: 'METHOD', product: 'PRODUCT', stages: ['brief', 'shots', 'film'] }
      : { method: '方法论', product: '产品', stages: ['简报', '分镜', '成片'] };
  return (
    <Svg active={active} rm={rm}>
      {/* the idea — dashed, weightless */}
      <circle className="fd" style={fd(0.1)} pathLength={1} cx="46" cy="76" r="24" stroke={S2} strokeDasharray="4 4" />
      <text className="fp" style={fd(0.25)} x="46" y="79" fontSize={7} letterSpacing={1.2} fill={S2} textAnchor="middle">
        {L.method}
      </text>
      {/* materializes into the line */}
      <path className="fd" style={fd(0.35)} pathLength={1} d="M76 76 H104" stroke={S2} />
      <path className="fd" style={fd(0.42)} pathLength={1} d="M100 72 l6 4 -6 4" stroke={S2} />
      {/* the production line — solid blocks, one per stage */}
      <path className="fd" style={fd(0.5)} pathLength={1} d="M110 76 H222" stroke={S3} />
      {[124, 162, 200].map((x, i) => (
        <g key={x}>
          <rect className="fp" style={fd(0.55 + i * 0.12)} x={x - 12} y={68} width={24} height={16} stroke={i === 2 ? T : S} />
          <text className="fp" style={fd(0.65 + i * 0.12)} x={x} y={98} fontSize={6.4} letterSpacing={1} fill={S2} textAnchor="middle">
            {L.stages[i]}
          </text>
        </g>
      ))}
      <text className="fp" style={fd(0.95)} x="166" y="52" fontSize={6.4} letterSpacing={1.4} fill={T} opacity={0.85} textAnchor="middle">
        {L.product}
      </text>
      <Traveler d="M76 76 H222" dur="6s" active={active} rm={rm} r={2.2} />
    </Svg>
  );
}

/* 命题：同一次生成发散出无数可能，生产却要求每一步确定 */
function FigCertainty({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { gen: 'GENERATION', prod: 'PRODUCTION', locks: ['v1', 'v2', 'v3'] }
      : { gen: '生成 · 不确定', prod: '生产 · 确定', locks: ['v1', 'v2', 'v3'] };
  return (
    <Svg active={active} rm={rm}>
      <text className="fp" style={fd(0.1)} x="16" y="34" fontSize={6.4} letterSpacing={1.2} fill={S2}>
        {L.gen}
      </text>
      {/* one prompt, fanning into divergent drafts */}
      <circle className="fp" style={fd(0.15)} cx="26" cy="56" r="4" stroke={S} />
      {[34, 56, 78].map((y, i) => (
        <g key={y}>
          <path className="fd" style={fd(0.25 + i * 0.08)} pathLength={1} d={`M32 56 C56 56 52 ${y} 76 ${y}`} stroke={S3} strokeDasharray="3 3" />
          <rect className="fp" style={fd(0.35 + i * 0.08)} x={80} y={y - 7} width={16} height={14} stroke={S2} strokeDasharray="3 3" />
        </g>
      ))}
      <text className="fp" style={fd(0.55)} x="16" y="126" fontSize={6.4} letterSpacing={1.2} fill={T} opacity={0.85}>
        {L.prod}
      </text>
      {/* the same work, versioned and locked */}
      <path className="fd" style={fd(0.6)} pathLength={1} d="M16 142 H140" stroke={S2} />
      {[34, 80, 126].map((x, i) => (
        <g key={x}>
          <rect className="fp" style={fd(0.68 + i * 0.1)} x={x - 11} y={134} width={22} height={16} stroke={S} />
          <path className="fd" style={fd(0.78 + i * 0.1)} pathLength={1} d={`M${x - 4} 142 l3 3 5 -6`} stroke={T} strokeWidth={1.1} />
          <text className="fp" style={fd(0.84 + i * 0.1)} x={x} y={126} fontSize={6} letterSpacing={1} fill={S3} textAnchor="middle">
            {L.locks[i]}
          </text>
        </g>
      ))}
      {/* the bridge: order is built around the model, not by it */}
      <path className="fd" style={fd(0.9)} pathLength={1} d="M150 142 C186 142 190 90 196 60" stroke={S2} />
      <rect className="fp" style={fd(1.0)} x={192} y={44} width={22} height={18} stroke={T} />
      <path className="fd" style={fd(1.1)} pathLength={1} d="M198 53 l3 3 6 -7" stroke={T} strokeWidth={1.2} />
      <Traveler d="M16 142 H140" dur="5s" active={active} rm={rm} r={2.2} />
    </Svg>
  );
}

/* 工作流：G1–G5 五道批准门，未批准不进入正式时间线 */
function FigGates({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { stages: ['brief', 'plan', 'cast', 'board', 'cut', 'ship'], gates: ['G1', 'G2', 'G3', 'G4', 'G5'] }
      : { stages: ['简报', '方案', '角色', '分镜', '成片', '导出'], gates: ['G1', 'G2', 'G3', 'G4', 'G5'] };
  const y = 76;
  const stageX = [22, 62, 102, 142, 182, 222];
  const gateX = [42, 82, 122, 162, 202];
  return (
    <Svg active={active} rm={rm}>
      <path className="fd" style={fd(0.15)} pathLength={1} d={`M14 ${y} H230`} stroke={S3} />
      {stageX.map((x, i) => (
        <g key={`s${x}`}>
          <rect className="fp" style={fd(0.2 + i * 0.14)} x={x - 9} y={y - 7} width={18} height={14} stroke={i === stageX.length - 1 ? T : S} />
          <text className="fp" style={fd(0.3 + i * 0.14)} x={x} y={y + 22} fontSize={6.2} letterSpacing={0.8} fill={S2} textAnchor="middle">
            {L.stages[i]}
          </text>
        </g>
      ))}
      {/* the five human gates — the line pauses at each */}
      {gateX.map((x, i) => (
        <g key={`g${x}`}>
          <circle className="fd" style={fd(0.5 + i * 0.14)} pathLength={1} cx={x} cy={y} r="6" stroke={T} />
          <path className="fd" style={fd(0.6 + i * 0.14)} pathLength={1} d={`M${x - 2.4} ${y} l1.8 2 l3.4 -3.8`} stroke={T} strokeWidth={1.1} />
          <text className="fp" style={fd(0.68 + i * 0.14)} x={x} y={y - 12} fontSize={5.6} letterSpacing={0.8} fill={T} opacity={0.8} textAnchor="middle">
            {L.gates[i]}
          </text>
        </g>
      ))}
      <Traveler d={`M14 ${y} H230`} dur="9s" active={active} rm={rm} r={2.2} />
    </Svg>
  );
}

/* 信任：AI 的建议停在草稿层，保存才穿越边界成为事实 */
function FigDraftFact({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { draft: 'DRAFT · undoable', fact: 'SOURCE OF TRUTH', save: 'save' }
      : { draft: '草稿 · 可撤销', fact: '事实源', save: '保存' };
  return (
    <Svg active={active} rm={rm}>
      {/* the boundary */}
      <path className="fd" style={fd(0.2)} pathLength={1} d="M16 84 H224" stroke={S3} strokeDasharray="3 4" />
      <text className="fp" style={fd(0.1)} x="16" y="30" fontSize={6.4} letterSpacing={1.2} fill={S2}>
        {L.draft}
      </text>
      <text className="fp" style={fd(0.15)} x="16" y="118" fontSize={6.4} letterSpacing={1.2} fill={T} opacity={0.85}>
        {L.fact}
      </text>
      {/* drafts above — dashed, with a way back */}
      {[30, 62, 94].map((x, i) => (
        <rect key={x} className="fp" style={fd(0.25 + i * 0.1)} x={x} y={44} width={22} height={16} stroke={S2} strokeDasharray="3 3" />
      ))}
      <path className="fd" style={fd(0.55)} pathLength={1} d="M94 68 C70 78 44 76 34 66" stroke={S3} />
      <path className="fp" style={fd(0.62)} d="M31 69 l1 -6 5 4" stroke={S3} />
      {/* the only way across — the save gate */}
      <path className="fd" style={fd(0.7)} pathLength={1} d="M150 52 V108" stroke={S2} />
      <circle className="fd" style={fd(0.8)} pathLength={1} cx="150" cy="84" r="8" stroke={T} />
      <text className="fp" style={fd(0.9)} x="168" y="87" fontSize={6.4} letterSpacing={1} fill={T} opacity={0.9}>
        {L.save}
      </text>
      <rect className="fp" style={fd(0.75)} x={139} y={44} width={22} height={16} stroke={S2} strokeDasharray="3 3" />
      {/* fact below — solid, permanent */}
      <rect className="fp" style={fd(1.0)} x={139} y={124} width={22} height={16} stroke={T} />
      <path className="fd" style={fd(1.1)} pathLength={1} d="M40 132 H120" stroke={S} />
      <path className="fd" style={fd(1.15)} pathLength={1} d="M40 138 H100" stroke={S3} />
      <Traveler d="M150 52 V108" dur="4s" active={active} rm={rm} r={2.2} />
    </Svg>
  );
}

/* 工程：已用时是真实计时，预估只是明确标注的猜想 */
function FigHeartbeat({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { elapsed: 'ELAPSED', estimate: 'ESTIMATE · a labeled guess', recover: 'auto-recover' }
      : { elapsed: '已用时', estimate: '参考预估 · 明确标注的猜想', recover: '断线自愈' };
  return (
    <Svg active={active} rm={rm}>
      {/* the real clock */}
      <circle className="fd" style={fd(0.15)} pathLength={1} cx="34" cy="52" r="13" stroke={S} />
      <path className="fd" style={fd(0.25)} pathLength={1} d="M34 44 V52 L40 56" stroke={T} strokeWidth={1.3} />
      <text className="fp" style={fd(0.35)} x="56" y="55" fontSize={6.4} letterSpacing={1.2} fill={S}>
        {L.elapsed}
      </text>
      {/* heartbeats — the job is alive, second by second */}
      <path className="fd" style={fd(0.45)} pathLength={1} d="M16 96 H50 l5 -9 6 16 5 -11 4 4 H120" stroke={S} />
      {[84, 104].map((x, i) => (
        <path key={x} className="fd" style={fd(0.55 + i * 0.1)} pathLength={1} d={`M${x} 92 V100`} stroke={S3} />
      ))}
      {/* the estimate — drawn faint, labeled as a guess */}
      <path className="fd" style={fd(0.65)} pathLength={1} d="M120 96 H200" stroke={S3} strokeDasharray="3 4" />
      <text className="fp" style={fd(0.75)} x="124" y="86" fontSize={6} letterSpacing={0.8} fill={S3}>
        {L.estimate}
      </text>
      {/* recovery loop */}
      <path className="fd" style={fd(0.85)} pathLength={1} d="M200 96 C214 96 216 120 202 124 C188 128 178 118 184 108" stroke={S2} />
      <path className="fp" style={fd(0.95)} d="M181 105 l1 6 5 -3" stroke={S2} />
      <text className="fp" style={fd(1.05)} x="199" y="142" fontSize={6} letterSpacing={1} fill={S3} textAnchor="middle">
        {L.recover}
      </text>
      <Traveler d="M16 96 H50 l5 -9 6 16 5 -11 4 4 H120" dur="5s" active={active} rm={rm} r={2.2} />
    </Svg>
  );
}

/* 成果：从一句话出发的闭环，落在一支可播放的成片上 */
function FigClosedLoop({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { nodes: ['one line', 'versions', 'timeline', 'picture'], files: 'MP4 · SRT · VTT' }
      : { nodes: ['一句话', '版本', '时间线', '成片'], files: 'MP4 · SRT · VTT' };
  const cx = 104;
  const cy = 78;
  const r = 44;
  const pts = [0, 1, 2, 3].map((i) => {
    const a = (-90 + i * 90) * (Math.PI / 180);
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  });
  return (
    <Svg active={active} rm={rm}>
      {/* the loop */}
      <circle className="fd" style={fd(0.2)} pathLength={1} cx={cx} cy={cy} r={r} stroke={S3} />
      {pts.map(([x, y], i) => (
        <g key={i}>
          <circle className="fp" style={fd(0.3 + i * 0.14)} cx={x} cy={y} r="6" stroke={i === 3 ? T : S} />
          <text
            className="fp"
            style={fd(0.4 + i * 0.14)}
            x={x}
            y={y + (i === 0 ? -12 : i === 2 ? 20 : 3)}
            fontSize={6.2}
            letterSpacing={0.8}
            fill={S2}
            textAnchor="middle"
          >
            {L.nodes[i]}
          </text>
        </g>
      ))}
      {/* the playable result at the center */}
      <circle className="fd" style={fd(0.85)} pathLength={1} cx={cx} cy={cy} r="14" stroke={T} />
      <path className="fp" style={fd(0.95)} d={`M${cx - 3.5} ${cy - 5.5} L${cx + 6} ${cy} L${cx - 3.5} ${cy + 5.5} Z`} fill={T} stroke="none" />
      <text className="fp" style={fd(1.05)} x={cx} y={cy + 32} fontSize={6} letterSpacing={1.2} fill={S3} textAnchor="middle">
        {L.files}
      </text>
      {/* open source mark */}
      <path className="fd" style={fd(1.1)} pathLength={1} d="M196 60 v16 M188 68 h16" stroke={S3} />
      <circle className="fp" style={fd(1.15)} cx="196" cy="68" r="12" stroke={S3} />
      <Traveler d={`M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r}`} dur="8s" active={active} rm={rm} r={2.2} />
    </Svg>
  );
}

/* ————————————————————— registry + host ————————————————————— */

type FigComponent = (props: FigProps) => ReactElement;

/* Indexed by section position — section i is the same stage in zh and en.
 * Reflection sections intentionally map to undefined: they stay typographic. */
const FIGURES: Record<string, (FigComponent | undefined)[]> = {
  'manufacturing-copilot': [FigDecompose, FigBarrier, FigScreen, FigDivision, FigBlueprint, undefined],
  'briefing-agent': [FigShuffle, FigCarousel, FigTiers, FigPipeline, FigAlign, undefined],
  'nora-hiring': [FigSink, FigBalance, FigTwoSides, FigRadar, FigRing, undefined],
  'ux-metrics': [FigDiscord, FigTimeline, FigQuadrants, FigCascade, FigDashHonest, undefined],
  'dg-portal': [FigSwarm, FigPaths, FigHalve, undefined],
  icustomer: [FigDeskToPhone, FigDayJourney, FigIntoPhone, undefined],
  'bk-ostore': [FigMaze, FigLanes, FigReconnect, undefined],
  'ai-short-drama': [FigMethodToLine, FigCertainty, FigGates, FigDraftFact, FigHeartbeat, FigClosedLoop, undefined],
};

export default function CaseFigure({
  projectId,
  sectionIndex,
  caption,
}: {
  projectId: string;
  sectionIndex: number;
  caption?: string;
}) {
  const Figure = FIGURES[projectId]?.[sectionIndex];
  const rm = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !Figure) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setActive(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [Figure]);

  if (!Figure) return null;

  return (
    <FigPlate innerRef={ref} no={String(sectionIndex + 1).padStart(2, '0')} caption={caption}>
      <Figure active={active} rm={rm} />
    </FigPlate>
  );
}
