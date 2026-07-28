/**
 * CaseFigures — bespoke animated diagrams for project-detail sections.
 *
 * One figure per (project, section index), code-drawn SVG only — no text, so
 * every figure works in both languages. Shared visual grammar: 1px hairline
 * strokes, white at layered opacities, a single teal signal per figure,
 * draw-on-enter choreography, then a slow idle loop. Reduced motion composes
 * the final state statically (base style = final state).
 *
 * Mapping is index-based because zh/en configs reorder nothing — section i
 * is the same stage in both languages. Reflection sections map to undefined.
 */
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactElement, ReactNode } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useLang } from '../../i18n-hooks';

/* stroke palette */
const S = 'rgba(255,255,255,0.72)';
const S2 = 'rgba(255,255,255,0.28)';
const S3 = 'rgba(255,255,255,0.14)';
const T = '#C8C7BB';

interface FigProps {
  active: boolean;
  rm: boolean;
}

const fd = (d: number) => ({ '--fd': `${d}s` }) as CSSProperties;
const place = (x: number, y: number, r = 0) =>
  ({ '--ox': `${x}px`, '--oy': `${y}px`, '--or': `${r}deg` }) as CSSProperties;

function Svg({ active, rm, children }: { active: boolean; rm: boolean; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 240 160"
      className={'fig' + (active ? ' fig-active' : '') + (rm ? ' fig-static' : '')}
      style={{ display: 'block', width: '100%', height: 'auto' }}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

/* The signature move: one teal dot traveling its path, forever unhurried */
function Traveler({
  d,
  dur,
  begin = '0s',
  active,
  rm,
  r = 3,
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
    <circle r={r} fill={T} stroke="none">
      <animateMotion dur={dur} begin={begin} repeatCount="indefinite" path={d} />
    </circle>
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
      ? { tasks: ['query', 'assess', 'adjust', 'sync'], stepSize: 6.2 }
      : { tasks: ['查询', '判断', '调整', '协调'], stepSize: 7 };
  const ys = [42, 68, 94, 120];
  return (
    <Svg active={active} rm={rm}>
      {/* the broad ask — a dashed, unsettled circle, slowly turning */}
      <Spin cx={52} cy={82} dur="36s" active={active} rm={rm}>
        <circle className="fd" pathLength={1} cx="52" cy="82" r="28" stroke={S2} strokeDasharray="4 5" />
      </Spin>
      <text className="fp" style={fd(0.25)} x="52" y="87" fontSize={14} fill={S2} textAnchor="middle">
        ?
      </text>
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
          <rect className="fp" style={fd(0.5 + i * 0.12)} x="164" y={y - 4.5} width="9" height="9" stroke={S} />
          <text className="fp" style={fd(0.58 + i * 0.12)} x="182" y={y + 2.5} fontSize={L.stepSize} letterSpacing={1} fill={S2}>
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
  return (
    <Svg active={active} rm={rm}>
      <circle className="fd" pathLength={1} cx="58" cy="80" r="20" stroke={S2} strokeDasharray="3 4" />
      <circle className="fp" style={fd(0.3)} cx="58" cy="80" r="3" fill={S2} stroke="none" />
      <path className="fd" style={fd(0.4)} pathLength={1} d="M82 80 H148" stroke={S} />
      <path className="fd" style={fd(0.55)} pathLength={1} d="M140 73 l9 7 -9 7" stroke={S} />
      <path className="fd" style={fd(0.7)} pathLength={1} d="M164 46 V114 M172 46 V114" stroke={S} strokeWidth={1.2} />
      <g className="fpulse" style={{ '--plo': 0.2, '--phi': 0.9 } as CSSProperties}>
        <path d="M153 75 l7 10 M160 75 l-7 10" stroke={T} />
      </g>
    </Svg>
  );
}

/* 筛选：四道评估闸门，唯二场景穿过（排产 · 调参） */
function FigScreen({ active, rm }: FigProps) {
  /* the four dimensions as vertical gates; gaps only at the two pass lanes */
  const gates = [64, 100, 136, 172];
  const lanes = [62, 98]; /* 排产 / 调参 — the two survivors */
  /* candidates that stop at a gate: lane y → resting x */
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
          <path className="fp" style={fd(0.5 + i * 0.08)} d={`M${x - 4} 19 h8`} stroke={S3} />
        </g>
      ))}
      {stops.map((s, i) => (
        <g key={`${s.y}-${s.x}`}>
          <path className="fd" style={fd(0.3 + i * 0.07)} pathLength={1} d={`M26 ${s.y} H${s.x - 5}`} stroke={S3} />
          <circle className="fp" style={fd(0.62 + i * 0.07)} cx={s.x} cy={s.y} r={2.6} stroke={S3} />
        </g>
      ))}
      {lanes.map((y, i) => (
        <g key={y}>
          <path className="fd" style={fd(0.75 + i * 0.18)} pathLength={1} d={`M26 ${y} H196`} stroke={S} />
          <circle className="fd" style={fd(1.05 + i * 0.18)} pathLength={1} cx="206" cy={y} r="8" stroke={T} />
          <circle className="fp" style={fd(1.25 + i * 0.18)} cx="206" cy={y} r="2.2" fill={T} stroke="none" />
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
          stepSize: 6.2,
        }
      : {
          aiTag: 'AI 负责',
          humanTag: '人负责',
          aiSteps: ['聚合', '检索', '建议'],
          humanSteps: ['核实', '判断', '批准'],
          record: '留痕',
          loop: '回流',
          stepSize: 7,
        };
  const xs = [88, 124, 160];
  const yA = 50; /* AI lane */
  const yH = 112; /* human lane */
  return (
    <Svg active={active} rm={rm}>
      {/* origin: an incident enters the chain */}
      <circle className="fp" style={fd(0.05)} cx="22" cy="81" r="4" stroke={S} />
      <path className="fd" style={fd(0.15)} pathLength={1} d="M27 81 H44" stroke={S2} />
      {/* fork into the two lanes */}
      <path className="fd" style={fd(0.25)} pathLength={1} d={`M44 81 C56 81 56 ${yA + 4} 68 ${yA}`} stroke={S2} />
      <path className="fd" style={fd(0.3)} pathLength={1} d={`M44 81 C56 81 56 ${yH - 4} 68 ${yH}`} stroke={S2} />
      {/* lane tags */}
      <text className="fp" style={fd(0.3)} x="14" y={yA - 12} fontSize={7} letterSpacing={1.2} fill={S2}>
        {L.aiTag}
      </text>
      <text className="fp" style={fd(0.35)} x="14" y={yH + 20} fontSize={7} letterSpacing={1.2} fill={T} opacity={0.85}>
        {L.humanTag}
      </text>
      {/* AI lane — thin squares, suggestions only */}
      <path className="fd" style={fd(0.35)} pathLength={1} d={`M68 ${yA} H170`} stroke={S2} />
      {xs.map((x, i) => (
        <g key={`a${x}`}>
          <rect className="fp" style={fd(0.4 + i * 0.1)} x={x - 4} y={yA - 4} width={8} height={8} stroke={S} />
          <text
            className="fp"
            style={fd(0.5 + i * 0.1)}
            x={x}
            y={yA - 10}
            fontSize={L.stepSize}
            letterSpacing={1}
            fill={S2}
            textAnchor="middle"
          >
            {L.aiSteps[i]}
          </text>
          <path className="fd" style={fd(0.55 + i * 0.08)} pathLength={1} d={`M${x} ${yA + 8} V${yH - 8}`} stroke={S3} strokeDasharray="2 3" />
        </g>
      ))}
      {/* human lane — teal gates, the decision lives here */}
      <path className="fd" style={fd(0.5)} pathLength={1} d={`M68 ${yH} H170`} stroke={S2} />
      {xs.map((x, i) => (
        <g key={`h${x}`}>
          <circle className="fd" style={fd(0.62 + i * 0.1)} pathLength={1} cx={x} cy={yH} r="5.5" stroke={T} />
          <path className="fd" style={fd(0.74 + i * 0.1)} pathLength={1} d={`M${x - 2.2} ${yH} l1.7 1.9 l3.2 -3.6`} stroke={T} strokeWidth={1.2} />
          <text
            className="fp"
            style={fd(0.82 + i * 0.1)}
            x={x}
            y={yH + 16}
            fontSize={L.stepSize}
            letterSpacing={1}
            fill={S2}
            textAnchor="middle"
          >
            {L.humanSteps[i]}
          </text>
        </g>
      ))}
      {/* both lanes converge on one recorded decision */}
      <path className="fd" style={fd(0.9)} pathLength={1} d={`M170 ${yA} C186 ${yA} 190 68 198 76`} stroke={S2} />
      <path className="fd" style={fd(0.95)} pathLength={1} d={`M170 ${yH} C186 ${yH} 190 94 198 86`} stroke={S2} />
      <circle className="fp" style={fd(1.05)} cx="206" cy="81" r="5" stroke={T} />
      <circle className="fp" style={fd(1.15)} cx="206" cy="81" r="1.8" fill={T} stroke="none" />
      <text className="fp" style={fd(1.2)} x="206" y="97" fontSize={L.stepSize} letterSpacing={1} fill={S2} textAnchor="middle">
        {L.record}
      </text>
      {/* feedback: every decision returns as reusable knowledge */}
      <path
        className="fd"
        style={fd(1.2)}
        pathLength={1}
        d="M206 88 C206 148 40 148 30 96"
        stroke={S3}
        strokeDasharray="3 4"
      />
      <path className="fp" style={fd(1.35)} d="M27 92 l3 -6 3 6" stroke={S3} />
      <text className="fp" style={fd(1.4)} x="118" y="156" fontSize={L.stepSize} letterSpacing={1} fill={S3} textAnchor="middle">
        {L.loop}
      </text>
      <Traveler d="M206 88 C206 148 40 148 30 96" dur="7s" active={active} rm={rm} r={2.2} />
    </Svg>
  );
}

/* 成果：PoC 验证三件事，虚线之右是蓝图与预估——验证过的不说多，没验证的不说满 */
function FigBlueprint({ active, rm }: FigProps) {
  const { lang } = useLang();
  const L =
    lang === 'en'
      ? { validated: 'VALIDATED', projected: 'PROJECTED', checks: ['adopted', 'feasible', 'mapped'], blueprint: 'blueprint', stepSize: 6.2 }
      : { validated: '已验证', projected: '预估', checks: ['协作认可', '流程可行', '条件明确'], blueprint: '蓝图', stepSize: 6.8 };
  const checks = [58, 81, 104];
  const tiles = [0, 1, 2, 3, 4].map((i) => 120 + i * 22);
  const pilots = new Set([0, 2]); /* 调参 · 调度 — the two validated pilots */
  return (
    <Svg active={active} rm={rm}>
      {/* the red line, literally: validated left, projected right */}
      <path className="fd" style={fd(0.15)} pathLength={1} d="M110 34 V142" stroke={S3} strokeDasharray="3 4" />
      <text className="fp" style={fd(0.1)} x="20" y="28" fontSize={6.4} letterSpacing={1.2} fill={S}>
        {L.validated}
      </text>
      <text className="fp" style={fd(0.2)} x="120" y="28" fontSize={6.4} letterSpacing={1.2} fill={S2}>
        {L.projected}
      </text>
      {/* PoC — three things it actually proved */}
      <text className="fp" style={fd(0.25)} x="20" y="46" fontSize={7.5} letterSpacing={1.5} fill={S}>
        PoC
      </text>
      {checks.map((y, i) => (
        <g key={y}>
          <circle className="fd" style={fd(0.3 + i * 0.12)} pathLength={1} cx="27" cy={y} r="4.5" stroke={T} />
          <path className="fd" style={fd(0.38 + i * 0.12)} pathLength={1} d={`M${27 - 1.8} ${y} l1.4 1.5 l2.7 -3`} stroke={T} strokeWidth={1.1} />
          <text className="fp" style={fd(0.44 + i * 0.12)} x="38" y={y + 2.5} fontSize={L.stepSize} letterSpacing={1} fill={S2}>
            {L.checks[i]}
          </text>
        </g>
      ))}
      {/* hand-off into the blueprint */}
      <path className="fd" style={fd(0.72)} pathLength={1} d="M76 81 H114" stroke={S2} />
      <path className="fd" style={fd(0.8)} pathLength={1} d="M110 77 l6 4 -6 4" stroke={S2} />
      {/* five scenario tiles — solid teal = validated pilots, dashed = blueprint */}
      {tiles.map((x, i) => (
        <rect
          key={x}
          className="fp"
          style={fd(0.85 + i * 0.08)}
          x={x}
          y="60"
          width="17"
          height="26"
          stroke={pilots.has(i) ? T : S2}
          strokeDasharray={pilots.has(i) ? undefined : '3 3'}
        />
      ))}
      <path className="fp" style={fd(1.3)} d="M118 96 H232" stroke={S3} />
      <text className="fp" style={fd(1.35)} x="175" y="110" fontSize={L.stepSize} letterSpacing={1} fill={S3} textAnchor="middle">
        {L.blueprint}
      </text>
      <Traveler d="M76 81 H112" dur="4s" active={active} rm={rm} r={2.2} />
    </Svg>
  );
}

/* ————————————————————— DeckBuddy ————————————————————— */

/* 背景：片子在返工里打转 */
function FigShuffle({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <rect className="fp" style={fd(0.2)} x="82" y="52" width="76" height="50" rx="2" stroke={S3} transform="rotate(-7 120 77)" />
      <rect className="fp" style={fd(0.35)} x="82" y="52" width="76" height="50" rx="2" stroke={S2} transform="rotate(6 120 77)" />
      <Sway cx={120} cy={80} deg={4} dur="6s" active={active} rm={rm}>
        <rect className="fd" style={fd(0.5)} pathLength={1} x="82" y="55" width="76" height="50" rx="2" stroke={S} />
        <path d="M92 71 h40 M92 81 h56 M92 91 h30" stroke={S3} />
      </Sway>
      <Spin cx={120} cy={80} dur="18s" active={active} rm={rm}>
        <path d="M120 22 a58 58 0 0 1 50 29" stroke={S2} strokeDasharray="3 5" />
        <path d="M168 45 l5 11 -11 1" stroke={S2} />
      </Spin>
    </Svg>
  );
}

/* 痛点：重复性工作一圈圈循环 */
function FigCarousel({ active, rm }: FigProps) {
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
            <path className="fd" style={fd(0.2 + i * 0.15)} pathLength={1} d={c.rect} stroke={S} />
            <path className="fd" style={fd(0.35 + i * 0.15)} pathLength={1} d={c.lines} stroke={S3} />
          </g>
        ))}
      </Spin>
      <circle className="fp" style={fd(0.8)} cx="120" cy="82" r="2.5" fill={T} stroke="none" />
    </Svg>
  );
}

/* 用户：三层角色，逐层点亮 */
function FigTiers({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <rect className="fd" pathLength={1} x="50" y="106" width="140" height="28" stroke={S} />
      <rect className="fd" style={fd(0.2)} pathLength={1} x="72" y="72" width="96" height="28" stroke={S} />
      <rect className="fd" style={fd(0.4)} pathLength={1} x="94" y="38" width="52" height="28" stroke={S} />
      {[62, 92, 122].map((x, i) => (
        <rect key={x} className="fp" style={fd(0.5 + i * 0.1)} x={x} y="114" width="22" height="12" stroke={S3} />
      ))}
      <rect className="fp" style={fd(0.8)} x="84" y="80" width="30" height="12" stroke={S3} />
      <rect className="fp" style={fd(0.9)} x="126" y="80" width="30" height="12" stroke={S3} />
      <rect className="fp" style={fd(1.0)} x="108" y="46" width="24" height="12" stroke={S3} />
      {[54, 76, 98].map((x, i) => (
        <path key={x} className="fblink" style={fd(i * 0.9)} d={`M${x} ${i === 0 ? 120 : i === 1 ? 86 : 52} h6`} stroke={T} strokeWidth={2} />
      ))}
    </Svg>
  );
}

/* 理念：简报 → 生成 → 人工确认，三段管线 */
function FigPipeline({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <rect className="fd" pathLength={1} x="38" y="58" width="34" height="46" rx="2" stroke={S} />
      <path className="fp" style={fd(0.3)} d="M45 70 h20 M45 78 h20 M45 86 h12" stroke={S3} />
      <path className="fd" style={fd(0.5)} pathLength={1} d="M78 81 H99 M94 76 l6 5 -6 5" stroke={S2} />
      <path className="fp" style={fd(0.7)} d="M118 67 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 z" stroke={T} />
      <circle className="fpulse" style={{ '--plo': 0.1, '--phi': 0.4 } as CSSProperties} cx="118" cy="81" r="16" stroke={T} />
      <path className="fd" style={fd(0.9)} pathLength={1} d="M136 81 H157 M152 76 l6 5 -6 5" stroke={S2} />
      <rect className="fd" style={fd(1.0)} pathLength={1} x="164" y="58" width="34" height="46" rx="2" stroke={S} />
      <path className="fp" style={fd(1.15)} d="M171 70 h20 M171 78 h20" stroke={S3} />
      <circle className="fd" style={fd(1.25)} pathLength={1} cx="198" cy="60" r="8" stroke={T} />
      <path className="fd" style={fd(1.4)} pathLength={1} d="M194 60 l3 3 5 -6" stroke={T} />
      <Traveler d="M55 52 C90 30 150 30 181 52" dur="6s" active={active} rm={rm} />
    </Svg>
  );
}

/* 成果：散落的版面归入同一套网格 */
function FigAlign({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <g className="fpulse" style={{ '--plo': 0.12, '--phi': 0.35 } as CSSProperties}>
        <path d="M30 52 H210 M30 112 H210" stroke={S3} />
      </g>
      {[
        { x: 44, o: place(-34, -26, -10) },
        { x: 98, o: place(0, 28, 8) },
        { x: 152, o: place(34, -20, 10) },
      ].map((r, i) => (
        <g key={r.x} className="fplace" style={{ ...r.o, ...fd(0.3 + i * 0.25) }}>
          <rect x={r.x} y="64" width="44" height="36" stroke={S} />
          <path d={`M${r.x + 7} 76 h30 M${r.x + 7} 86 h20`} stroke={S3} />
        </g>
      ))}
    </Svg>
  );
}

/* ————————————————————— HireNow ————————————————————— */

/* 背景：简历飞越重洋，石沉大海 */
function FigSink({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <circle className="fd" pathLength={1} cx="52" cy="62" r="15" stroke={S} />
      <circle className="fp" style={fd(0.2)} cx="52" cy="58" r="3" stroke={S2} />
      <path className="fp" style={fd(0.25)} d="M46 70 q6 -6 12 0" stroke={S2} />
      <circle className="fd" style={fd(0.3)} pathLength={1} cx="188" cy="62" r="15" stroke={S} />
      <circle className="fp" style={fd(0.45)} cx="188" cy="58" r="3" stroke={S2} />
      <path className="fp" style={fd(0.5)} d="M182 70 q6 -6 12 0" stroke={S2} />
      <path className="fd" style={fd(0.6)} pathLength={1} d="M67 58 C96 24 144 24 173 58" stroke={S} />
      <path className="fd" style={fd(0.8)} pathLength={1} d="M24 122 H216" stroke={S3} />
      {[112, 120, 128].map((x, i) => (
        <circle key={x} className="fsink" style={fd(i * 1.4)} cx={x} cy="64" r="2.5" fill={S2} stroke="none" />
      ))}
      <circle className="fp" style={fd(1.4)} cx="108" cy="136" r="2" fill={S3} stroke="none" />
      <circle className="fp" style={fd(1.6)} cx="134" cy="140" r="2" fill={S3} stroke="none" />
      <Traveler d="M67 58 C96 24 144 24 173 58" dur="4.5s" active={active} rm={rm} />
    </Svg>
  );
}

/* 痛点：一端失衡，另一端枯竭 */
function FigBalance({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <path className="fd" pathLength={1} d="M112 112 L120 94 L128 112 Z" stroke={S} />
      <Sway cx={120} cy={103} deg={7} dur="8s" active={active} rm={rm}>
        <path className="fd" style={fd(0.2)} pathLength={1} d="M48 82 H192" stroke={S} />
        <path className="fd" style={fd(0.4)} pathLength={1} d="M48 64 h18 v16 h-18 z" stroke={S} />
        <path className="fd" style={fd(0.6)} pathLength={1} d="M174 64 h18 v16 h-18 z" stroke={T} />
      </Sway>
      {[52, 62, 72].map((x, i) => (
        <circle key={x} className="fblink" style={fd(i * 0.7)} cx={x} cy="132" r="2.5" fill={S2} stroke="none" />
      ))}
      {[168, 178, 188].map((x, i) => (
        <circle key={x} className="fp" style={fd(1.0 + i * 0.1)} cx={x} cy="132" r="2.5" fill={S} stroke="none" />
      ))}
    </Svg>
  );
}

/* 用户：一端在筛，一端在等 */
function FigTwoSides({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <rect className="fd" pathLength={1} x="22" y="42" width="88" height="78" stroke={S} />
      <path className="fp" style={fd(0.3)} d="M32 56 h68 M32 68 h68 M32 80 h68 M32 92 h68 M32 104 h68" stroke={S3} />
      <g className="fscan">
        <circle cx="66" cy="56" r="9" stroke={T} />
        <path d="M73 63 l7 7" stroke={T} />
      </g>
      <rect className="fd" style={fd(0.2)} pathLength={1} x="130" y="42" width="88" height="78" stroke={S} />
      <circle className="fd" style={fd(0.5)} pathLength={1} cx="174" cy="74" r="14" stroke={S} />
      <Spin cx={174} cy={74} dur="5s" active={active} rm={rm}>
        <path d="M174 74 V62" stroke={T} />
      </Spin>
      <circle className="fblink" cx="174" cy="106" r="3" fill={S2} stroke="none" />
    </Svg>
  );
}

/* 理念：六维匹配，扫描不息 */
function FigRadar({ active, rm }: FigProps) {
  const cx = 120;
  const cy = 82;
  const bars = [
    { a: 0, h: 34 },
    { a: 60, h: 26 },
    { a: 120, h: 40 },
    { a: 180, h: 22 },
    { a: 240, h: 31 },
    { a: 300, h: 28 },
  ];
  return (
    <Svg active={active} rm={rm}>
      {[16, 32, 48].map((r, i) => (
        <circle key={r} className="fd" style={fd(i * 0.15)} pathLength={1} cx={cx} cy={cy} r={r} stroke={S3} />
      ))}
      {bars.map((b) => (
        <path
          key={`ax${b.a}`}
          className="fd"
          style={fd(0.45)}
          pathLength={1}
          d={`M${cx} ${cy} L${cx + 48 * Math.sin((b.a * Math.PI) / 180)} ${cy - 48 * Math.cos((b.a * Math.PI) / 180)}`}
          stroke={S3}
        />
      ))}
      {bars.map((b, i) => {
        const rad = (b.a * Math.PI) / 180;
        const x2 = cx + Math.sin(rad) * b.h;
        const y2 = cy - Math.cos(rad) * b.h;
        /* grow/shrink via SMIL on endpoint coordinates — no CSS transforms */
        const low = { x: cx + Math.sin(rad) * b.h * 0.55, y: cy - Math.cos(rad) * b.h * 0.55 };
        return (
          <line key={`bar${b.a}`} x1={cx} y1={cy} x2={x2} y2={y2} stroke={T} strokeWidth={3} opacity={0.7}>
            {active && !rm && (
              <>
                <animate attributeName="x2" values={`${low.x};${x2};${low.x}`} keyTimes="0;0.5;1" calcMode="spline" keySplines="0.37 0 0.63 1;0.37 0 0.63 1" dur="6s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
                <animate attributeName="y2" values={`${low.y};${y2};${low.y}`} keyTimes="0;0.5;1" calcMode="spline" keySplines="0.37 0 0.63 1;0.37 0 0.63 1" dur="6s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
              </>
            )}
          </line>
        );
      })}
      <Spin cx={cx} cy={cy} dur="9s" active={active} rm={rm}>
        <path d={`M${cx} ${cy} L${cx} ${cy - 46} L${cx + 24} ${cy - 41} Z`} fill={T} stroke="none" opacity={0.12} />
      </Spin>
    </Svg>
  );
}

/* 成果：两道弧合成一个环 */
function FigRing({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <path className="fd" pathLength={1} d="M120 30 A50 50 0 0 0 120 130" stroke={S} />
      <path className="fd" style={fd(0.35)} pathLength={1} d="M120 30 A50 50 0 0 1 120 130" stroke={T} />
      <path className="fp" style={fd(1.2)} d="M113 130 l5 5 9 -10" stroke={T} strokeWidth={1.4} />
      <circle className="fpulse" style={{ '--plo': 0.2, '--phi': 0.9 } as CSSProperties} cx="120" cy="30" r="4" stroke={T} />
      <Traveler d="M120 30 A50 50 0 0 0 120 130" dur="7s" active={active} rm={rm} />
      <Traveler d="M120 30 A50 50 0 0 1 120 130" dur="7s" begin="-3.5s" active={active} rm={rm} />
    </Svg>
  );
}

/* ————————————————————— UX Metrics ————————————————————— */

/* 背景：四套口径，各自为政 */
function FigDiscord({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <path className="fp" d="M120 30 V130 M40 80 H200" stroke={S3} opacity={0.5} />
      <g className="fpulse" style={{ '--plo': 0.3, '--phi': 0.9 } as CSSProperties}>
        <path d="M46 66 v-10 M54 66 v-18 M62 66 v-14" stroke={S2} strokeWidth={2.5} />
      </g>
      <path className="fpulse" style={{ '--plo': 0.3, '--phi': 0.9, ...fd(0.7) } as CSSProperties} d="M148 64 l12 -8 12 6 12 -10" stroke={S2} />
      <g className="fpulse" style={{ '--plo': 0.3, '--phi': 0.9, ...fd(1.3) } as CSSProperties}>
        <circle cx="58" cy="106" r="10" stroke={S2} />
        <path d="M58 96 a10 10 0 0 1 9 13" stroke={S} />
      </g>
      <g className="fpulse" style={{ '--plo': 0.3, '--phi': 0.9, ...fd(1.9) } as CSSProperties}>
        <circle cx="152" cy="100" r="2" fill={S2} stroke="none" />
        <circle cx="164" cy="110" r="2" fill={S2} stroke="none" />
        <circle cx="176" cy="102" r="2" fill={S2} stroke="none" />
        <circle cx="186" cy="112" r="2" fill={S2} stroke="none" />
      </g>
    </Svg>
  );
}

/* 性质：四周，走到提案为止 */
function FigTimeline({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <path className="fd" pathLength={1} d="M30 92 H206" stroke={S} />
      <path className="fp" style={fd(0.3)} d="M74 86 v12 M118 86 v12 M162 86 v12" stroke={S2} />
      {[30, 74, 118, 162].map((x, i) => (
        <circle key={x} className="fp" style={fd(0.2 + i * 0.2)} cx={x} cy="92" r="3.5" fill={S} stroke="none" />
      ))}
      <path className="fd" style={fd(1.0)} pathLength={1} d="M206 92 V54" stroke={S} />
      <path className="fp" style={fd(1.2)} d="M206 54 l18 7 -18 7 z" stroke={T} strokeDasharray="2 3" />
      <Traveler d="M30 92 H206" dur="5s" active={active} rm={rm} />
    </Svg>
  );
}

/* 挑战：四个难点，各占一格 */
function FigQuadrants({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <rect className="fd" pathLength={1} x="44" y="24" width="152" height="112" stroke={S} />
      <path className="fd" style={fd(0.3)} pathLength={1} d="M120 24 V136 M44 80 H196" stroke={S3} />
      <g className="fp" style={fd(0.5)}>
        <path d="M82 42 v20" stroke={S2} />
        <path d="M68 48 h28" stroke={S2} />
        <path d="M68 48 l-4 9 h8 z M96 48 l-4 9 h8 z" stroke={S2} />
      </g>
      <g className="fp" style={fd(0.7)}>
        <path d="M156 42 h16 l-8 11 8 11 h-16 l8 -11 z" stroke={S2} />
      </g>
      <g className="fp" style={fd(0.9)}>
        <rect x="66" y="94" width="10" height="10" stroke={S2} />
        <rect x="80" y="94" width="10" height="10" stroke={S2} />
        <rect x="66" y="108" width="10" height="10" stroke={S2} />
        <rect x="80" y="108" width="10" height="10" stroke={S2} />
      </g>
      <g className="fp" style={fd(1.1)}>
        <path d="M160 94 q10 -8 12 2" stroke={S2} />
        <circle cx="166" cy="106" r="7" stroke={S2} />
      </g>
    </Svg>
  );
}

/* 理念：双层框架，信号沿传导链下行 */
function FigCascade({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <rect className="fd" pathLength={1} x="40" y="22" width="160" height="26" stroke={S} />
      {[60, 100, 140, 180].map((x, i) => (
        <circle key={x} className="fp" style={fd(0.3 + i * 0.08)} cx={x} cy="35" r="2.5" fill={S2} stroke="none" />
      ))}
      <rect className="fd" style={fd(0.6)} pathLength={1} x="40" y="112" width="160" height="26" stroke={S} />
      {[52, 84, 116, 148, 180].map((x, i) => (
        <circle key={x} className="fp" style={fd(0.8 + i * 0.08)} cx={x} cy="125" r="2.5" fill={S2} stroke="none" />
      ))}
      <rect className="fd" style={fd(0.9)} pathLength={1} x="104" y="66" width="32" height="22" stroke={T} />
      <path className="fd" style={fd(1.05)} pathLength={1} d="M124 72 h-10 l7 5.5 -7 5.5 h10" stroke={T} />
      <path className="fd" style={fd(1.2)} pathLength={1} d="M120 48 V66 M120 88 V112" stroke={S2} />
      <path className="fd" style={fd(1.3)} pathLength={1} d="M70 48 C80 60 90 66 102 72" stroke={S3} />
      <path className="fd" style={fd(1.4)} pathLength={1} d="M170 48 C160 60 150 66 138 72" stroke={S3} />
      <circle className="fsink" cx="120" cy="52" r="2" fill={T} stroke="none" />
      <circle className="fsink" style={fd(2.1)} cx="120" cy="52" r="2" fill={T} stroke="none" />
    </Svg>
  );
}

/* 成果：看板成形，未验证的一格留虚线 */
function FigDashHonest({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <rect className="fd" pathLength={1} x="30" y="24" width="180" height="112" stroke={S} />
      <path className="fd" style={fd(0.2)} pathLength={1} d="M30 40 H210" stroke={S3} />
      <g className="fp" style={fd(0.4)}>
        <rect x="42" y="50" width="48" height="24" stroke={S2} />
        <path d="M48 58 h20 M48 66 h28" stroke={S3} />
      </g>
      <g className="fp" style={fd(0.55)}>
        <rect x="96" y="50" width="48" height="24" stroke={S2} />
        <path d="M102 58 h20 M102 66 h28" stroke={S3} />
      </g>
      <rect className="fp" style={fd(0.7)} x="150" y="50" width="48" height="24" stroke={S2} strokeDasharray="3 3" opacity={0.6} />
      <path className="fd" style={fd(1.0)} pathLength={1} d="M42 118 C70 108 90 96 118 100 S170 84 198 80" stroke={T} />
      <path className="fp" style={fd(1.2)} d="M42 126 h156" stroke={S3} />
    </Svg>
  );
}

/* ————————————————————— DG Portal ————————————————————— */

/* 背景：散点归队成三个数据域 */
function FigSwarm({ active, rm }: FigProps) {
  const cols = [70, 120, 170];
  const scatter = [
    place(-38, -26), place(30, -34), place(-18, 30), place(44, 18), place(-46, 6), place(26, 40),
    place(-30, 22), place(38, -14), place(-42, -18), place(22, 34), place(-26, -38), place(48, -28),
    place(-36, 38), place(28, -8), place(-48, -8), place(36, 28), place(-20, -32), place(42, 42),
  ];
  const dots = cols.flatMap((x, c) =>
    [40, 56, 72, 88, 104, 120].map((y, r) => ({ x, y, key: `${c}-${r}`, teal: r === 2 }))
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
      <path className="fp" style={fd(1.2)} d="M70 80 H170" stroke={S3} />
      {[70, 120, 170].map((x, i) => (
        <path key={x} className="fp" style={fd(1.0 + i * 0.1)} d={`M${x - 6} 30 h12`} stroke={S2} />
      ))}
    </Svg>
  );
}

/* 用户：三条学习路径，各自向上 */
function FigPaths({ active, rm }: FigProps) {
  const paths = [
    { d: 'M34 128 L82 128 L82 88 L130 88 L130 48 L206 48', s: S, dur: '6s' },
    { d: 'M34 128 L62 128 L62 108 L96 108 L96 88 L130 88 L130 68 L164 68 L164 48 L206 48', s: S2, dur: '7.5s' },
    { d: 'M34 128 L52 128 L52 116 L74 116 L74 104 L96 104 L96 92 L118 92 L118 80 L140 80 L140 68 L206 68', s: S3, dur: '9s' },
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
    </Svg>
  );
}

/* 成果：8 小时到 4 小时 */
function FigHalve({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <circle className="fd" pathLength={1} cx="86" cy="80" r="42" stroke={S3} />
      <path className="fd" style={fd(0.4)} pathLength={1} d="M86 38 A42 42 0 0 1 86 122" stroke={T} strokeWidth={2} />
      <path className="fd" style={fd(0.6)} pathLength={1} d="M146 128 H202" stroke={S2} />
      <path className="fd" style={fd(0.8)} pathLength={1} d="M164 128 V56" stroke={S} strokeWidth={3} />
      <path className="fd" style={fd(1.0)} pathLength={1} d="M188 128 V92" stroke={T} strokeWidth={3} />
      <path className="fp" style={fd(1.2)} d="M156 92 h16" stroke={S3} />
    </Svg>
  );
}

/* ————————————————————— iCustomer ————————————————————— */

/* 背景：系统留在桌上，人走在路上 */
function FigDeskToPhone({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <rect className="fd" pathLength={1} x="26" y="44" width="92" height="58" rx="2" stroke={S} />
      <path className="fd" style={fd(0.2)} pathLength={1} d="M66 102 v10 M52 112 h28" stroke={S} />
      <path className="fp" style={fd(0.35)} d="M36 58 h72 M36 70 h72 M36 82 h72" stroke={S3} />
      <path className="fp" style={fd(0.55)} d="M100 50 l10 10 M110 50 l-10 10" stroke={S2} />
      <path className="fp" style={fd(0.7)} d="M124 84 C146 70 158 68 172 76" stroke={S2} strokeDasharray="2 4" />
      <rect className="fd" style={fd(0.85)} pathLength={1} x="172" y="50" width="36" height="62" rx="6" stroke={T} />
      <path className="fp" style={fd(1.0)} d="M180 62 h20 M180 70 h14" stroke={T} opacity={0.5} />
      <path className="fp" style={fd(1.1)} d="M186 104 h8" stroke={T} />
      <g className="fpulse" style={{ '--plo': 0.2, '--phi': 0.7 } as CSSProperties}>
        <path d="M182 40 q8 -8 16 0 M176 32 q14 -14 28 0" stroke={T} />
      </g>
      <Traveler d="M124 84 C146 70 158 68 172 76" dur="5s" active={active} rm={rm} />
    </Svg>
  );
}

/* 用户：代表的一天 */
function FigDayJourney({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <path className="fd" pathLength={1} d="M24 118 H216" stroke={S3} />
      <path className="fd" style={fd(0.2)} pathLength={1} d="M48 118 A72 72 0 0 1 192 118" stroke={S2} />
      <path className="fd" style={fd(0.4)} pathLength={1} d="M44 118 C84 56 156 56 196 118" stroke={S} />
      <path className="fp" style={fd(0.7)} d="M38 118 l6 -7 6 7 M40 116 v6 h8 v-6" stroke={S} />
      <path className="fp" style={fd(0.9)} d="M120 76 a6 6 0 0 1 6 6 c0 4 -6 10 -6 10 s-6 -6 -6 -10 a6 6 0 0 1 6 -6 z" stroke={T} />
      <path className="fp" style={fd(1.1)} d="M190 116 l4 5 8 -9" stroke={T} />
      <path className="fp" style={fd(1.25)} d="M64 118 v4 M96 118 v4 M128 118 v4 M160 118 v4" stroke={S3} />
      <Traveler d="M44 118 C84 56 156 56 196 118" dur="8s" active={active} rm={rm} />
    </Svg>
  );
}

/* 成果：散落的应用收进一部手机 */
function FigIntoPhone({ active, rm }: FigProps) {
  const tiles = [
    { x: 103, y: 50, o: place(-72, -32, -12) },
    { x: 128, y: 50, o: place(62, -38, 10) },
    { x: 103, y: 82, o: place(-86, 22, 8) },
    { x: 128, y: 82, o: place(72, 28, -8) },
    { x: 103, y: 114, o: place(-58, 46, -14) },
    { x: 128, y: 114, o: place(68, 52, 12) },
  ];
  return (
    <Svg active={active} rm={rm}>
      <rect className="fd" pathLength={1} x="95" y="26" width="50" height="108" rx="8" stroke={S} />
      <path className="fd" style={fd(0.2)} pathLength={1} d="M95 42 H145" stroke={S3} />
      <path className="fp" style={fd(1.2)} d="M95 74 H145 M95 106 H145 M120 42 V134" stroke={S3} opacity={0.5} />
      {tiles.map((t, i) => (
        <rect key={i} className="fplace" style={{ ...t.o, ...fd(0.35 + i * 0.13) }} x={t.x} y={t.y} width="14" height="16" stroke={S2} />
      ))}
    </Svg>
  );
}

/* ————————————————————— BK Ostore ————————————————————— */

/* 背景：直线被堵，只能绕格子走 */
function FigMaze({ active, rm }: FigProps) {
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
        strokeWidth={1.6}
      />
      <circle className="fp" style={fd(0.75)} cx="32" cy="45" r="3.5" fill={S} stroke="none" />
      <circle className="fp" style={fd(2.6)} cx="208" cy="101" r="3.5" fill={T} stroke="none" />
    </Svg>
  );
}

/* 用户：三条主线，各自通畅 */
function FigLanes({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <path className="fd" pathLength={1} d="M24 50 H216 M24 82 H216 M24 114 H216" stroke={S2} />
      <path className="fp" style={fd(0.3)} d="M80 44 v12 M80 76 v12 M80 108 v12 M160 44 v12 M160 76 v12 M160 108 v12" stroke={S3} />
      {[80, 160].flatMap((x) => [50, 82, 114].map((y) => ({ x, y }))).map((n, i) => (
        <circle key={i} className="fp" style={fd(0.4 + i * 0.08)} cx={n.x} cy={n.y} r="3" fill={S} stroke="none" />
      ))}
      <Traveler d="M24 50 H216" dur="5s" active={active} rm={rm} />
      <Traveler d="M24 82 H216" dur="6.5s" begin="-2s" active={active} rm={rm} />
      <Traveler d="M24 114 H216" dur="8s" begin="-4s" active={active} rm={rm} />
    </Svg>
  );
}

/* 成果：断点被接成一条实线 */
function FigReconnect({ active, rm }: FigProps) {
  return (
    <Svg active={active} rm={rm}>
      <path className="fp" d="M28 84 H92" stroke={S2} strokeDasharray="4 4" />
      <path className="fp" style={fd(0.2)} d="M148 84 H212" stroke={S2} strokeDasharray="4 4" />
      <circle className="fp" style={fd(0.3)} cx="28" cy="84" r="4" stroke={S} />
      <circle className="fp" style={fd(0.4)} cx="212" cy="84" r="4" stroke={S} />
      <path className="fp" style={fd(0.5)} d="M98 78 v12 M142 78 v12" stroke={S3} />
      <path className="fd" style={fd(0.7)} pathLength={1} d="M92 84 H148" stroke={T} strokeWidth={2} />
      <circle className="fpulse" style={{ '--plo': 0.2, '--phi': 0.9 } as CSSProperties} cx="120" cy="84" r="5" stroke={T} />
      <Traveler d="M28 84 H212" dur="6s" active={active} rm={rm} />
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
};

export default function CaseFigure({ projectId, sectionIndex }: { projectId: string; sectionIndex: number }) {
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
    <div
      ref={ref}
      style={{
        border: '1px solid rgba(255,255,255,0.1)',
        background: 'rgba(255,255,255,0.02)',
        padding: 8,
      }}
    >
      <Figure active={active} rm={rm} />
    </div>
  );
}
