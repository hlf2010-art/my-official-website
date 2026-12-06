/* Consulting-grade slide rendered as one SVG (16:9, 960×540 user units), so
   the same page reads crisply as a thumbnail and as the full canvas.
   Two layouts of the same page (03 · 推荐路径与代价) carry one action title:
     A · 观点 + 证据 — three numbered findings left, supporting chart right
     B · 全宽图表   — annual net impact bars + cumulative line, with callouts
   Data is internally consistent: annual Δ net (亿元) −0.8, −0.6, +1.5, +1.0,
   +1.3 → cumulative −0.8, −1.4, +0.1, +1.1, +2.4 (turns positive in year 3). */

const INK = '#1B1F1D';
const MID = '#4A514D';
const LOW = '#7C837F';
const RULE = '#C9CDCA';
const HAIR = '#E3E6E4';
const GREEN = '#147B58';
const GREEN_LT = '#9CCBB6';
const NEG = '#B9BEBB';
const SANS = `'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif`;
const NUM = `'Geist', 'Noto Sans SC', sans-serif`;

const YEARS = ['2026E', '2027E', '2028E', '2029E', '2030E'];
const ANNUAL = [-0.8, -0.6, 1.5, 1.0, 1.3];
const CUMUL = [-0.8, -1.4, 0.1, 1.1, 2.4];

const TITLE_L1 = '建议选择路径 B：前两年累计让利 1.4 亿元换取头部客户，';
const TITLE_L2 = '第三年起累计净收益转正，2030 年累计达 2.4 亿元';

const fmt = (v: number) => (v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1));

function Frame({ children, page }: { children: React.ReactNode; page: string }) {
  return (
    <>
      <rect width="960" height="540" fill="#FFFFFF" />
      {/* tracker + draft sticker */}
      <text x="48" y="40" fontFamily={SANS} fontSize="12" fill={LOW} letterSpacing="0.5">三、推荐路径与实施代价</text>
      <rect x="836" y="26" width="76" height="22" fill="none" stroke={MID} strokeWidth="1" />
      <text x="874" y="41.5" fontFamily={SANS} fontSize="11.5" fill={MID} textAnchor="middle">讨论稿</text>
      {/* action title */}
      <text fontFamily={SANS} fontSize="23" fontWeight="700" fill={INK}>
        <tspan x="48" y="84">{TITLE_L1}</tspan>
        <tspan x="48" y="116">{TITLE_L2}</tspan>
      </text>
      <line x1="48" y1="136" x2="912" y2="136" stroke={INK} strokeWidth="1.2" />
      {children}
      {/* footnote + source + page */}
      <line x1="48" y1="490" x2="912" y2="490" stroke={HAIR} strokeWidth="1" />
      <text x="48" y="507" fontFamily={SANS} fontSize="10.5" fill={LOW}>注：E 为预测值；净收益为路径 B 相对维持现状的增量，按税前口径</text>
      <text x="48" y="523" fontFamily={SANS} fontSize="10.5" fill={LOW}>来源：客户管理层访谈（n=12）；行业协会 2019—2025 年数据；项目组分析</text>
      <text x="912" y="523" fontFamily={NUM} fontSize="11" fill={LOW} textAnchor="end">{page}</text>
    </>
  );
}

/* combo chart in a box: x,y,w,h; annual bars + cumulative line + labels */
function Combo({ x, y, w, h, compact }: { x: number; y: number; w: number; h: number; compact?: boolean }) {
  const max = 2.6;
  const min = -1.6;
  const sy = (v: number) => y + ((max - v) / (max - min)) * h;
  const zero = sy(0);
  const slot = w / YEARS.length;
  const bw = slot * (compact ? 0.42 : 0.36);
  const cx = (i: number) => x + slot * i + slot / 2;
  const fs = compact ? 12 : 13;
  return (
    <g>
      <line x1={x} y1={zero} x2={x + w} y2={zero} stroke={MID} strokeWidth="1" />
      {ANNUAL.map((v, i) => {
        const top = v >= 0 ? sy(v) : zero;
        const bh = Math.abs(sy(v) - zero);
        return (
          <g key={YEARS[i]}>
            <rect x={cx(i) - bw / 2} y={top} width={bw} height={bh} fill={v >= 0 ? GREEN_LT : NEG} />
            <text x={cx(i)} y={top + 16} fontFamily={NUM} fontSize={fs - 1} fill={v >= 0 ? '#0E4F38' : MID} textAnchor="middle">{fmt(v)}</text>
            <text x={cx(i)} y={y + h + 20} fontFamily={NUM} fontSize={fs} fill={MID} textAnchor="middle">{YEARS[i]}</text>
          </g>
        );
      })}
      <polyline
        points={CUMUL.map((v, i) => `${cx(i)},${sy(v)}`).join(' ')}
        fill="none" stroke={GREEN} strokeWidth="2.4"
      />
      {CUMUL.map((v, i) => (
        <g key={`c${i}`}>
          <circle cx={cx(i)} cy={sy(v)} r="4.2" fill="#FFFFFF" stroke={GREEN} strokeWidth="2.2" />
          <text
            x={cx(i) - bw / 2 - 7}
            y={sy(v) + 4.5}
            fontFamily={NUM} fontSize={fs} fontWeight="700" fill={GREEN}
            textAnchor="end"
            stroke="#FFFFFF" strokeWidth="4" strokeLinejoin="round" paintOrder="stroke"
          >
            {fmt(v)}
          </text>
        </g>
      ))}
    </g>
  );
}

function Legend({ x, y }: { x: number; y: number }) {
  return (
    <g fontFamily={SANS} fontSize="12" fill={MID}>
      <rect x={x} y={y - 9} width="11" height="11" fill={GREEN_LT} />
      <text x={x + 17} y={y}>年度净收益（正）</text>
      <rect x={x + 124} y={y - 9} width="11" height="11" fill={NEG} />
      <text x={x + 141} y={y}>年度净收益（负）</text>
      <line x1={x + 252} y1={y - 4} x2={x + 274} y2={y - 4} stroke={GREEN} strokeWidth="2.4" />
      <circle cx={x + 263} cy={y - 4} r="3.6" fill="#FFFFFF" stroke={GREEN} strokeWidth="2" />
      <text x={x + 281} y={y}>累计净收益</text>
    </g>
  );
}

const FINDINGS = [
  { lead: '首年毛利让利 18%，锁定 3 家头部客户', sub: ['头部客户占品类采购额 46%，', '合同周期均为 3 年'] },
  { lead: '次年产能利用率升至 85%', sub: ['单位成本下降 11%，', '让利幅度随之收窄至 6%'] },
  { lead: '第三年累计净收益转正', sub: ['市场份额达 27%，', '较维持现状高 9 个百分点'] },
];

function LayoutA() {
  return (
    <g>
      <text x="48" y="168" fontFamily={SANS} fontSize="14" fontWeight="700" fill={INK}>关键判断</text>
      <line x1="48" y1="178" x2="420" y2="178" stroke={RULE} strokeWidth="1" />
      {FINDINGS.map((f, i) => {
        const y0 = 214 + i * 92;
        return (
          <g key={f.lead}>
            <circle cx="62" cy={y0 - 6} r="13" fill={GREEN} />
            <text x="62" y={y0 - 1} fontFamily={NUM} fontSize="14" fontWeight="700" fill="#FFFFFF" textAnchor="middle">{i + 1}</text>
            <text x="88" y={y0} fontFamily={SANS} fontSize="15.5" fontWeight="700" fill={INK}>{f.lead}</text>
            <text fontFamily={SANS} fontSize="13" fill={MID}>
              <tspan x="88" y={y0 + 24}>{f.sub[0]}</tspan>
              <tspan x="88" y={y0 + 44}>{f.sub[1]}</tspan>
            </text>
          </g>
        );
      })}
      <line x1="450" y1="160" x2="450" y2="470" stroke={HAIR} strokeWidth="1" />
      <text x="482" y="168" fontFamily={SANS} fontSize="14" fontWeight="700" fill={INK}>
        路径 B 相对维持现状的净收益
        <tspan fontWeight="400" fill={LOW}>，亿元</tspan>
      </text>
      <line x1="482" y1="178" x2="912" y2="178" stroke={RULE} strokeWidth="1" />
      <Combo x={482} y={214} w={430} h={206} compact />
      <g transform="translate(482 470) scale(0.92)"><Legend x={0} y={0} /></g>
    </g>
  );
}

function LayoutB() {
  return (
    <g>
      <text x="48" y="168" fontFamily={SANS} fontSize="14" fontWeight="700" fill={INK}>
        路径 B 相对维持现状的年度与累计净收益
        <tspan fontWeight="400" fill={LOW}>，亿元，2026E—2030E</tspan>
      </text>
      <line x1="48" y1="180" x2="912" y2="180" stroke={RULE} strokeWidth="1" />
      <Combo x={48} y={206} w={640} h={214} />
      <Legend x={48} y={472} />
      {/* callouts */}
      <g fontFamily={SANS}>
        <rect x="716" y="200" width="196" height="270" fill="#F3F5F4" />
        <text x="732" y="226" fontSize="13" fontWeight="700" fill={INK}>投入期：2026E—2027E</text>
        <text fontSize="12.5" fill={MID}>
          <tspan x="732" y="248">累计让利 1.4 亿元，</tspan>
          <tspan x="732" y="268">用于锁定 3 家头部客户</tspan>
        </text>
        <line x1="732" y1="290" x2="896" y2="290" stroke={RULE} strokeWidth="1" />
        <text x="732" y="316" fontSize="13" fontWeight="700" fill={GREEN}>回收期：2028E 起</text>
        <text fontSize="12.5" fill={MID}>
          <tspan x="732" y="338">产能利用率 85%，</tspan>
          <tspan x="732" y="358">累计净收益当年转正</tspan>
        </text>
        <line x1="732" y1="380" x2="896" y2="380" stroke={RULE} strokeWidth="1" />
        <text x="732" y="406" fontSize="13" fontWeight="700" fill={INK}>关键假设</text>
        <text fontSize="12.5" fill={MID}>
          <tspan x="732" y="428">头部客户续约率 ≥ 90%</tspan>
          <tspan x="732" y="448">原材料价格波动 ±5% 以内</tspan>
        </text>
      </g>
    </g>
  );
}

export default function DeckSlide({ variant, page = '7' }: { variant: 'A' | 'B'; page?: string }) {
  return (
    <svg viewBox="0 0 960 540" width="100%" style={{ display: 'block', height: 'auto' }} role="img" aria-label={`${TITLE_L1}${TITLE_L2}`}>
      <Frame page={page}>{variant === 'A' ? <LayoutA /> : <LayoutB />}</Frame>
    </svg>
  );
}

export const SLIDE_TITLE = `${TITLE_L1}${TITLE_L2}`;
