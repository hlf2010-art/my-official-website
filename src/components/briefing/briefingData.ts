/* Design tokens for the DeckBuddy showcase — BCG emerald identity
   (official brand green #147B58; dark-mode tints derived on one muted ladder —
   hue locked to the brand, saturation pulled down so accents glow on dark
   without the neon glare), deliberately distinct from the Copilot's cool teal */

export const B = {
  bgDeep: '#0C1511',
  bgCard: '#17241F',
  bgCardHover: '#1F2F28',
  border: '#2C4036',
  borderSoft: 'rgba(255,255,255,0.07)',
  textHi: '#ECF2EE',
  textMid: '#A0AFA7',
  textLow: '#75867D', // raised from #5C6A62 — 4.2:1 on bgCard, readable meta text
  green: '#147B58', // official BCG green — solid brand moments (white text 5.3:1)
  greenMid: '#2E9E72', // ramp midpoint — gradient stops between brand and accent
  accent: '#5CC693', // muted emerald — luminous on dark, no neon glare (7.7:1 on bgCard)
  accentDim: 'rgba(92,198,147,0.14)', // derived from accent, not the deep brand green
  info: '#7FA8E0',
  glowGreen: 'rgba(46,158,114,0.14)',
};

export const FONT = `'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif`;

/* Stage body height — window bar (45) + this + board border (2) locks the
   desktop canvas at 1120×667. Poster and live stage must both derive from
   this constant so the facade swap lands at zero height delta. */
export const BRIX_BODY_H = 620;

/* generated narrative outline; every page carries its source trail */
export interface OutlineRow {
  no: string;
  title: string;
  type: string;
  note: string;
  src: string;
  flagship?: boolean;
}

export const OUTLINE: OutlineRow[] = [
  { no: '01', title: '市场拐点已至', type: '观点页', note: '数据支撑拐点判断', src: '市场数据.xlsx' },
  { no: '02', title: '三种破局路径', type: '对比页', note: '对标三家竞品', src: '竞品截图 ×3' },
  { no: '03', title: '推荐路径与代价', type: '决策页', note: '需人工确认', src: '访谈纪要.docx、语音备忘', flagship: true },
  { no: '04', title: '落地路线图', type: '路线图', note: '沿用旧版第 7 页', src: '旧版汇报.pdf' },
];

/* Human decision on the flagship page */
export const DECISION = {
  optionA: '观点 + 证据',
  optionB: '全宽图表',
  reasonA: '先给判断再给证据，适合指导委员会',
  reasonB: '以图表为主，适合 CFO 逐项核对数据',
  stamped: '已确认',
  sources: ['访谈纪要.docx', '市场数据.xlsx', "语音备忘 2'31''"],
  checked: '4 处引用已核对',
};

/* drafting pipeline, narrated while the pages stream in */
export const GEN_STEPS = [
  '读取 5 份素材，提取论点与数据',
  '按结论先行搭建叙事结构',
  '套用品牌模板，生成图表与版式',
];

/* ==================================================================
   Interactive demo (project detail page)
   The two-layer story the showcase can't hold: AI 先澄清 brief，再动笔生成。
   Three personas, three depths of ask — 同一个工具，三种交付深度。
   ================================================================== */

export interface BriefQuestion {
  id: string;
  label: string;
  q: string;
  options: string[];
}

export interface Persona {
  id: 'associate' | 'consultant' | 'partner';
  label: string;
  docName: string;
  request: string;
  /* opening line: what the assistant already knows, then how many questions */
  askIntro: string;
  /* material the assistant found on its own, shown read-only in the brief */
  sources?: { label: string; value: string };
  questions: BriefQuestion[];
  /* short acknowledgement after each answer */
  bridges: string[];
  /* closes the last turn, next to the generate button */
  ready: string;
  confirmCta: string;
  outlineTitle: string;
  decisionLine: string;
  exportLine: string;
  exportCta: string;
  exportDone: string;
  /* exported deck: a real file lands in downloads */
  fileName?: string;
}

export const PERSONAS: Persona[] = [
  {
    id: 'associate',
    label: 'Associate',
    docName: '项目周会材料',
    request: 'PL 已经定好方向和框架，帮我把这几页改到可以上会的程度。',
    askIntro: '方向和框架保持不变，开始前确认一点。',
    questions: [
      { id: 'frame', label: '框架', q: '是否沿用 PL 确认的框架？', options: ['沿用，只优化表达', '允许微调局部结构'] },
    ],
    bridges: ['好，框架不动，只调整措辞、图表和版式。'],
    ready: '可以开始精修。',
    confirmCta: '开始精修',
    outlineTitle: '精修清单',
    decisionLine: '请确认版式',
    exportLine: '精修完成，可同步至项目共享盘',
    exportCta: '同步至共享盘',
    exportDone: '已同步，PL 已收到审阅提醒',
  },
  {
    id: 'consultant',
    label: 'Consultant',
    docName: '客户进展汇报',
    request: '把这周的客户洞察整理成一份进展汇报。',
    askIntro: '已读取市场数据.xlsx 与 3 份访谈纪要。开始起草前，需要确认两件事。',
    sources: { label: '素材', value: '市场数据.xlsx，访谈纪要 3 份' },
    questions: [
      { id: 'audience', label: '汇报对象', q: '汇报对象是谁？', options: ['CFO，关注成本与回报', 'CEO，关注增长'] },
      { id: 'argument', label: '核心论点', q: '核心论点是什么？', options: ['先让利换份额', '稳毛利守存量'] },
    ],
    bridges: [
      '好，措辞和图表按 CFO 的关注点组织。',
      '收到，这将作为汇报的核心判断。',
    ],
    ready: '信息已齐，可以生成初稿，每页都会标注数据来源。',
    confirmCta: '生成初稿',
    outlineTitle: '叙事大纲',
    decisionLine: '决策页，请确认版式',
    exportLine: '初稿共 18 页，均可继续编辑',
    exportCta: '导出 PPTX',
    exportDone: '已导出 18 页',
    fileName: '客户进展汇报-初稿-v3.pptx',
  },
  {
    id: 'partner',
    label: 'Partner',
    docName: '指导委员会汇报',
    request: '客户对方案仍有顾虑，帮我调整汇报叙事，推动客户做出决定。',
    askIntro: '关键在叙事的切入点，需要先确认两件事。',
    questions: [
      { id: 'objection', label: '主要顾虑', q: '客户最大的顾虑是什么？', options: ['价格与短期回报', '组织变革风险'] },
      { id: 'venue', label: '汇报场合', q: '汇报场合是？', options: ['指导委员会，20 分钟', '董事会，5 分钟'] },
    ],
    bridges: [
      '收到，这个顾虑会单独成章，正面回应。',
      '好，页数和节奏按这个时长控制。',
    ],
    ready: '信息已齐，可以生成叙事方案。',
    confirmCta: '生成叙事方案',
    outlineTitle: '叙事方案',
    decisionLine: '请选择说服路径',
    exportLine: '终版叙事已确定，附 12 条顾虑应答',
    exportCta: '导出 PPTX 与附录',
    exportDone: '已导出，含应答附录',
    fileName: '指导委员会汇报-终版-v3.pptx',
  },
];

/* generated outline per persona; consultant reuses the showcase outline */
export const INTERACTIVE_OUTLINES: Record<Persona['id'], OutlineRow[]> = {
  associate: [
    { no: '01', title: '标题改为结论句', type: '措辞', note: '「市场概况」改为「市场拐点已至」', src: '第 01 页' },
    { no: '02', title: '图表前置，论证后置', type: '结构', note: '符合 CFO 阅读顺序', src: '第 02 页' },
    { no: '03', title: '推荐路径与代价', type: '决策页', note: '需人工确认', src: '第 03 页', flagship: true },
    { no: '04', title: '配色与版式对齐模板', type: '视觉', note: '自动套用', src: '全篇' },
  ],
  consultant: OUTLINE,
  partner: [
    { no: '01', title: '开场回应成本顾虑', type: '叙事', note: '先共情，再给答案', src: '访谈纪要.docx' },
    { no: '02', title: '顾虑单独成章', type: '叙事', note: '正面回应质疑', src: '市场数据.xlsx' },
    { no: '03', title: '推荐路径与让步空间', type: '决策页', note: '需人工确认', src: '访谈纪要.docx、语音备忘', flagship: true },
    { no: '04', title: '附录：顾虑应答', type: '附录', note: '12 条问答', src: '旧版汇报.pdf' },
  ],
};
