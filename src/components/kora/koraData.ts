/* Design tokens & script for the Nora cross-border hiring showcase —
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

export const FONT = `'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif`;

/* ---------- employer side ---------- */

export const SEARCH_TEXT = 'Senior Frontend Engineer';

export interface MatchDim {
  label: string;
  v: number;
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
  score: number;
  overlap: string; // timezone overlap, e.g. '4h w/ SF'
  visa: string; // sponsorship need
  breakdown: MatchDim[]; // explainable match score
}

export const CANDIDATES: Candidate[] = [
  {
    id: 'c1', initials: 'WC', tint: '#4F46E5', photo: 'images/avatars/c1.jpg', name: 'Wei Chen', loc: 'Shanghai, CN', exp: '6 yrs',
    summary: 'Full-stack engineer, 4 yrs React — led a cross-border e-commerce rebuild.',
    tags: ['React', 'TypeScript', 'Node'], score: 90,
    overlap: '4h w/ SF', visa: 'H-1B sponsorship',
    breakdown: [
      { label: 'Hard Skills', v: 94 },
      { label: 'Soft Skills', v: 86 },
      { label: 'Experience', v: 90 },
      { label: 'Timezone Overlap', v: 84 },
      { label: 'English', v: 88 },
    ],
  },
  {
    id: 'c2', initials: 'AB', tint: '#0EA5E9', photo: 'images/avatars/c2.jpg', name: 'Amanda Bai', loc: 'Beijing, CN', exp: '5 yrs',
    summary: 'Frontend lead shipping fintech dashboards for EU markets, fluent English.',
    tags: ['React', 'GraphQL', 'Design Sys'], score: 86,
    overlap: '5h w/ London', visa: 'H-1B sponsorship',
    breakdown: [
      { label: 'Hard Skills', v: 88 },
      { label: 'Soft Skills', v: 90 },
      { label: 'Experience', v: 82 },
      { label: 'Timezone Overlap', v: 78 },
      { label: 'English', v: 94 },
    ],
  },
  {
    id: 'c3', initials: 'CW', tint: '#16A34A', photo: 'images/avatars/c3.jpg', name: 'Corey Wang', loc: 'Hangzhou, CN', exp: '7 yrs',
    summary: 'Ex-Alibaba — deep WebPerf track record, 3 yrs on US-remote teams.',
    tags: ['React', 'Next.js', 'WebPerf'], score: 85,
    overlap: '4h w/ SF', visa: 'No sponsorship needed',
    breakdown: [
      { label: 'Hard Skills', v: 90 },
      { label: 'Soft Skills', v: 80 },
      { label: 'Experience', v: 92 },
      { label: 'Timezone Overlap', v: 82 },
      { label: 'English', v: 78 },
    ],
  },
  {
    id: 'c4', initials: 'LT', tint: '#8B5CF6', photo: 'images/avatars/c4.jpg', name: 'Lily Tang', loc: 'Chengdu, CN', exp: '4 yrs',
    summary: 'Strong UI craft; limited large-scale app experience so far.',
    tags: ['React', 'CSS', 'Figma'], score: 74,
    overlap: '6h w/ Berlin', visa: 'H-1B sponsorship',
    breakdown: [
      { label: 'Hard Skills', v: 72 },
      { label: 'Soft Skills', v: 84 },
      { label: 'Experience', v: 66 },
      { label: 'Timezone Overlap', v: 88 },
      { label: 'English', v: 70 },
    ],
  },
];

export const REPLACEMENT: Candidate = {
  id: 'c5', initials: 'JL', tint: '#E11D74', photo: 'images/avatars/c5.jpg', name: 'Jiale Li', loc: 'Shenzhen, CN', exp: '5 yrs',
  summary: 'Scaled design-engineering at a US SaaS, remote-first teams.',
  tags: ['React', 'TypeScript', 'Node'], score: 84,
  overlap: '4h w/ SF', visa: 'No sponsorship needed',
  breakdown: [
    { label: 'Hard Skills', v: 86 },
    { label: 'Soft Skills', v: 88 },
    { label: 'Experience', v: 80 },
    { label: 'Timezone Overlap', v: 80 },
    { label: 'English', v: 90 },
  ],
};

/* rejection reasons — every "Not a Fit" flows back as training signal */
export const REJECT_REASONS = ['Rate too high', 'Not senior enough', 'Timezone mismatch'];

/* the feedback loop made visible: what Nora learns from each reason,
   and how remaining candidates' match scores re-weight in response */
export const LEARNINGS: Record<string, { text: string; deltas: Record<string, number> }> = {
  'Rate too high': {
    text: 'rate sensitivity noted — comp expectations re-weighted',
    deltas: { c1: -1, c2: -2, c5: -2 },
  },
  'Not senior enough': {
    text: 'seniority bar raised — junior-leaning profiles deprioritized',
    deltas: { c2: -2, c3: +1, c5: -1 },
  },
  'Timezone mismatch': {
    text: 'overlap window tightened — sub-4h profiles deprioritized',
    deltas: { c1: -1, c3: -1, c5: -1 },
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

export const TOAST = 'Preference recorded — Nora will deprioritize similar profiles';

/* ---------- seeker side ---------- */

export const RADAR = {
  axes: ['Hard Skills', 'Soft Skills', 'Global Readiness'],
  values: [0.9, 0.78, 0.84],
  score: 86,
};

export const FILES = [
  { name: 'My Resume.pdf', meta: '2.4 MB · Updated 2d ago' },
  { name: 'Portfolio_v3.pdf', meta: '18 MB · Updated 1w ago' },
];

export const BANNER = 'Nora AI has automatically applied to 10+ jobs on your behalf!';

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
  disclaimer: 'Nora can make mistakes. Check important info.',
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
export const SEEKER_NAV = ['Skill Map', 'Applications', 'Nora Chat'];
