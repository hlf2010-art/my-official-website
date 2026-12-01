/* Design tokens & script for the HireNow cross-border hiring showcase —
   the portfolio's only LIGHT-themed product: pale blue-gray surfaces,
   white cards, indigo primary, semantic green/blue/purple/gray states */

export const K = {
  bgTop: '#EDF1F8',
  bgBottom: '#DDE4F1',
  card: '#FFFFFF',
  cardSoft: '#F5F7FC',
  border: '#E3E8F2',
  borderSoft: 'rgba(30,41,59,0.06)',
  textHi: '#1E293B',
  textMid: '#64748B',
  textLow: '#9AA5B8',
  indigo: '#4F46E5',
  indigoDeep: '#3730A3',
  indigoDim: 'rgba(79,70,229,0.08)',
  nav: '#282362',
  navDeep: '#1E1A4E',
  navText: '#BDB9EE',
  green: '#16A34A',
  greenDim: 'rgba(22,163,74,0.1)',
  blue: '#3B82F6',
  blueDim: 'rgba(59,130,246,0.1)',
  purple: '#8B5CF6',
  purpleDim: 'rgba(139,92,246,0.1)',
  gray: '#8A93A6',
  grayDim: 'rgba(138,147,166,0.14)',
};

export const FONT = `'Noto Sans SC', 'Noto Sans SC Full', 'PingFang SC', 'Microsoft YaHei', sans-serif`;

/* Stage body height — window bar (45) + this + board border (2) locks the
   desktop canvas at 1120×667. Poster and live stage must both derive from
   this constant so the facade swap lands at zero height delta. */
export const KORA_BODY_H = 620;

/* ---------- employer side ---------- */

export const SEARCH_TEXT = 'Senior Frontend Engineer';

export const DIMS = ['Hard Skills', 'Soft Skills', 'Experience', 'Timezone Overlap', 'English', 'Comp Fit'] as const;
export type DimLabel = (typeof DIMS)[number];

export interface MatchDim {
  label: DimLabel;
  v: number;
}

/* the match model: the headline score IS the weighted sum of the breakdown
   dims, so the explainable UI is honest by construction. weights are
   normalized by their sum at scoring time, so a boost never has to
   re-balance the other weights by hand. */
export const MATCH_WEIGHTS: Record<DimLabel, number> = {
  'Hard Skills': 0.28,
  'Soft Skills': 0.13,
  Experience: 0.22,
  'Timezone Overlap': 0.14,
  English: 0.1,
  'Comp Fit': 0.13,
};

export function computeMatchScore(
  breakdown: MatchDim[],
  weights: Record<DimLabel, number> = MATCH_WEIGHTS
): number {
  let acc = 0;
  let wSum = 0;
  for (const d of breakdown) {
    const w = weights[d.label] ?? 0;
    acc += d.v * w;
    wSum += w;
  }
  return wSum > 0 ? Math.round(acc / wSum) : 0;
}

/* live model state: current weights + per-candidate dimension nudges
   accumulated from rejection feedback */
export interface MatchModel {
  weights: Record<DimLabel, number>;
  adjust: Record<string, Partial<Record<DimLabel, number>>>;
}

export const baseModel = (): MatchModel => ({ weights: { ...MATCH_WEIGHTS }, adjust: {} });

export interface Learning {
  text: string;
  boost: DimLabel; // the dimension whose weight rises
  boostBy: number; // absolute weight added (renormalized at scoring time)
  adjust?: Record<string, Partial<Record<DimLabel, number>>>; // dim nudges for profiles similar to the rejected one
}

export function applyLearning(model: MatchModel, L: Learning): MatchModel {
  const adjust: MatchModel['adjust'] = { ...model.adjust };
  for (const [cid, dims] of Object.entries(L.adjust ?? {})) {
    const cur = { ...(adjust[cid] ?? {}) };
    for (const [dim, dv] of Object.entries(dims)) {
      const k = dim as DimLabel;
      cur[k] = (cur[k] ?? 0) + (dv ?? 0);
    }
    adjust[cid] = cur;
  }
  return { weights: { ...model.weights, [L.boost]: model.weights[L.boost] + L.boostBy }, adjust };
}

export function adjustedBreakdown(c: Candidate, model: MatchModel): MatchDim[] {
  const a = model.adjust[c.id];
  if (!a) return c.breakdown;
  return c.breakdown.map((d) => ({ ...d, v: Math.max(0, Math.min(100, d.v + (a[d.label] ?? 0))) }));
}

export function modelScore(c: Candidate, model: MatchModel): number {
  return computeMatchScore(adjustedBreakdown(c, model), model.weights);
}

export interface Candidate {
  id: string;
  initials: string;
  tint: string; // avatar background
  photo: string; // profile pic
  name: string;
  loc: string;
  exp: string;
  summary: string;
  tags: string[];
  score: number; // derived — computeMatchScore(breakdown, MATCH_WEIGHTS), never hand-set
  overlap: string; // timezone overlap, e.g. '4h w/ SF'
  visa: string; // sponsorship need
  breakdown: MatchDim[]; // explainable match score
}

const withScore = (c: Omit<Candidate, 'score'>): Candidate => ({ ...c, score: computeMatchScore(c.breakdown) });

export const CANDIDATES: Candidate[] = [
  withScore({
    id: 'c1', initials: 'WC', tint: '#4F46E5', photo: 'images/avatars/c1.jpg', name: 'Wei Chen', loc: 'Shanghai, CN', exp: '6 yrs',
    summary: 'Full-stack engineer, 4 yrs React — led a cross-border e-commerce rebuild.',
    tags: ['React', 'TypeScript', 'Node'],
    overlap: '4h w/ SF', visa: 'H-1B sponsorship',
    breakdown: [
      { label: 'Hard Skills', v: 94 },
      { label: 'Soft Skills', v: 86 },
      { label: 'Experience', v: 90 },
      { label: 'Timezone Overlap', v: 84 },
      { label: 'English', v: 88 },
      { label: 'Comp Fit', v: 92 },
    ],
  }),
  withScore({
    id: 'c2', initials: 'AB', tint: '#0EA5E9', photo: 'images/avatars/c2.jpg', name: 'Amanda Bai', loc: 'Beijing, CN', exp: '5 yrs',
    summary: 'Frontend lead shipping fintech dashboards for EU markets, fluent English.',
    tags: ['React', 'GraphQL', 'Design Sys'],
    overlap: '5h w/ London', visa: 'H-1B sponsorship',
    breakdown: [
      { label: 'Hard Skills', v: 88 },
      { label: 'Soft Skills', v: 90 },
      { label: 'Experience', v: 82 },
      { label: 'Timezone Overlap', v: 78 },
      { label: 'English', v: 94 },
      { label: 'Comp Fit', v: 88 },
    ],
  }),
  withScore({
    id: 'c3', initials: 'CW', tint: '#16A34A', photo: 'images/avatars/c3.jpg', name: 'Corey Wang', loc: 'Hangzhou, CN', exp: '7 yrs',
    summary: 'Ex-Alibaba — deep WebPerf track record, 3 yrs on US-remote teams.',
    tags: ['React', 'Next.js', 'WebPerf'],
    overlap: '4h w/ SF', visa: 'No sponsorship needed',
    breakdown: [
      { label: 'Hard Skills', v: 90 },
      { label: 'Soft Skills', v: 80 },
      { label: 'Experience', v: 92 },
      { label: 'Timezone Overlap', v: 82 },
      { label: 'English', v: 78 },
      { label: 'Comp Fit', v: 76 },
    ],
  }),
  withScore({
    id: 'c4', initials: 'LT', tint: '#8B5CF6', photo: 'images/avatars/c4.jpg', name: 'Lily Tang', loc: 'Chengdu, CN', exp: '4 yrs',
    summary: 'Strong UI craft; limited large-scale app experience so far.',
    tags: ['React', 'CSS', 'Figma'],
    overlap: '6h w/ Berlin', visa: 'H-1B sponsorship',
    breakdown: [
      { label: 'Hard Skills', v: 72 },
      { label: 'Soft Skills', v: 84 },
      { label: 'Experience', v: 66 },
      { label: 'Timezone Overlap', v: 88 },
      { label: 'English', v: 70 },
      { label: 'Comp Fit', v: 74 },
    ],
  }),
];

export const REPLACEMENT: Candidate = withScore({
  id: 'c5', initials: 'JL', tint: '#E11D74', photo: 'images/avatars/c5.jpg', name: 'Jiale Li', loc: 'Shenzhen, CN', exp: '5 yrs',
  summary: 'Scaled design-engineering at a US SaaS, remote-first teams.',
  tags: ['React', 'TypeScript', 'Node'],
  overlap: '4h w/ SF', visa: 'No sponsorship needed',
  breakdown: [
    { label: 'Hard Skills', v: 86 },
    { label: 'Soft Skills', v: 88 },
    { label: 'Experience', v: 80 },
    { label: 'Timezone Overlap', v: 80 },
    { label: 'English', v: 90 },
    { label: 'Comp Fit', v: 82 },
  ],
});

/* rejection reasons — every "Not a Fit" flows back as training signal */
export const REJECT_REASONS = ['Rate too high', 'Not senior enough', 'Timezone mismatch'];

/* the feedback loop made visible: each reason raises one dimension's weight
   and trims that dimension on profiles similar to the rejected one — totals
   recompute from the model, nothing is hand-delta'd */
export const LEARNINGS: Record<string, Learning> = {
  'Rate too high': {
    text: 'rate sensitivity noted — comp expectations re-weighted',
    boost: 'Comp Fit',
    boostBy: 0.1,
    adjust: { c1: { 'Comp Fit': -6 }, c2: { 'Comp Fit': -8 }, c5: { 'Comp Fit': -8 } },
  },
  'Not senior enough': {
    text: 'seniority bar raised — junior-leaning profiles deprioritized',
    boost: 'Experience',
    boostBy: 0.1,
    adjust: { c2: { Experience: -6 }, c4: { Experience: -8 }, c5: { Experience: -4 } },
  },
  'Timezone mismatch': {
    text: 'overlap window tightened — sub-4h profiles deprioritized',
    boost: 'Timezone Overlap',
    boostBy: 0.1,
    adjust: { c1: { 'Timezone Overlap': -6 }, c3: { 'Timezone Overlap': -6 }, c5: { 'Timezone Overlap': -6 } },
  },
};

export const PROFILE = {
  name: 'Wei Chen',
  photo: 'images/avatars/c1.jpg',
  role: 'Senior Frontend Engineer',
  bars: [
    { label: 'Hard Skills', v: 92 },
    { label: 'Soft Skills', v: 85 },
    { label: 'Global Readiness', v: 88 },
  ],
  meta: 'GMT+8 · $85/h · Available in 2 weeks',
  cta: 'Invite to Interview',
};

export const TOAST = 'Preference recorded — HireNow will deprioritize similar profiles';

/* ---------- seeker side ---------- */

export const RADAR = {
  axes: ['Hard Skills', 'Soft Skills', 'Global Readiness'],
  values: [0.9, 0.78, 0.84],
};

export const FILES = [
  { name: 'My Resume.pdf', meta: '2.4 MB · Updated 2d ago' },
  { name: 'Portfolio_v3.pdf', meta: '18 MB · Updated 1w ago' },
];

export const BANNER = 'HireNow AI has automatically applied to 10+ jobs on your behalf!';

export interface TrackRow {
  title: string;
  company: string;
  rate: string;
  status: string;
  tone: 'green' | 'purple' | 'gray';
  time: string;
  action?: string; // next-step CTA for the interactive demo
}

export const TRACKER: TrackRow[] = [
  { title: 'Frontend Engineer', company: 'AI Startup · SF', rate: '$300/h', status: 'Confirmed interview', tone: 'green', time: 'Applied 2d ago', action: 'Pick a time slot' },
  { title: 'Backend Engineer', company: 'Fintech · London', rate: '$240/h', status: 'Awaiting Response', tone: 'purple', time: 'Applied 5d ago', action: 'Nudge recruiter' },
  { title: 'ML Engineer', company: 'SaaS · Berlin', rate: '—', status: 'Application Failed', tone: 'gray', time: 'Applied 1w ago', action: 'View feedback' },
];

export const CHAT = {
  question: 'What roles fit me best right now?',
  answer:
    "Based on your [Skill Map](board:skillmap), **senior frontend roles at overseas startups** are your sweet spot. I've queued **[12 new matches](board:matches)** — 3 offer **full remote with visa sponsorship**.",
  disclaimer: 'HireNow can make mistakes. Check important info.',
};

/* ---------- AI-queued job matches (chat cards) ---------- */

export interface MatchJob {
  title: string;
  company: string;
  rate: string;
  badges: string[];
  score: number;
}

export const MATCHES: MatchJob[] = [
  { title: 'Senior Frontend Engineer', company: 'AI Startup · SF', rate: '$300/h', badges: ['Full Remote', 'Visa Sponsor'], score: 94 },
  { title: 'Frontend Engineer, Design Systems', company: 'Fintech · London', rate: '$240/h', badges: ['Full Remote', 'Visa Sponsor'], score: 91 },
  { title: 'Staff Frontend Engineer', company: 'SaaS · Berlin', rate: '$260/h', badges: ['Full Remote', 'Visa Sponsor'], score: 88 },
];

/* sidebar nav — crossfades between the two halves */
export const EMPLOYER_NAV = ['AI Recommended', 'Your Jobs', 'Hiring Status'];
export const SEEKER_NAV = ['Skill Map', 'Applications', 'HireNow Chat'];
