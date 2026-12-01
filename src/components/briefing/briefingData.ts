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

export const FONT = `'Noto Sans SC', 'Noto Sans SC Full', 'PingFang SC', 'Microsoft YaHei', sans-serif`;

/* Stage body height — window bar (45) + this + board border (2) locks the
   desktop canvas at 1120×667. Poster and live stage must both derive from
   this constant so the facade swap lands at zero height delta. */
export const BRIX_BODY_H = 620;

export const BSTEPS = ['素材溯源', '大纲生成', '人工确认', '导出交付'];

/* Act 1 — scattered raw inputs. s* = scattered pose, t* = tidied pose (%/deg) */
export interface Frag {
  id: string;
  icon: 'doc' | 'sheet' | 'img' | 'mic' | 'pdf';
  name: string;
  meta: string;
  tag: string;
  sx: number; sy: number; sr: number;
  tx: number; ty: number;
}

export const FRAGS: Frag[] = [
  { id: 'f1', icon: 'doc', name: '访谈纪要.docx', meta: '12 页 · 3.2k 字', tag: '访谈', sx: 4, sy: 6, sr: -7, tx: 2, ty: 4 },
  { id: 'f2', icon: 'sheet', name: '市场数据.xlsx', meta: '8 表 · 2019—2025', tag: '数据', sx: 34, sy: 40, sr: 5, tx: 35, ty: 4 },
  { id: 'f3', icon: 'img', name: '竞品截图 ×3', meta: '官网 · 财报页', tag: '竞品', sx: 62, sy: 2, sr: -4, tx: 68, ty: 4 },
  { id: 'f4', icon: 'mic', name: "语音备忘 2'31''", meta: 'CEO 访谈片段', tag: '访谈', sx: 16, sy: 62, sr: 9, tx: 18, ty: 56 },
  { id: 'f5', icon: 'pdf', name: '旧版汇报.pdf', meta: '去年 Q4 · 42 页', tag: '参考', sx: 58, sy: 68, sr: -6, tx: 52, ty: 56 },
];

/* Act 2 — generated narrative outline; every page carries its source trail */
export interface OutlineRow {
  no: string;
  title: string;
  type: string;
  note: string;
  src: string;
  flagship?: boolean;
}

export const OUTLINE: OutlineRow[] = [
  { no: '01', title: '市场拐点已至', type: '封面 · 观点', note: '拐点判断由数据支撑', src: '市场数据.xlsx' },
  { no: '02', title: '三种破局路径', type: '对比页', note: '横向对标三家竞品', src: '竞品截图 ×3' },
  { no: '03', title: '推荐路径与代价', type: '决策页', note: '高价值页面 · 需人工确认', src: '访谈纪要.docx · 语音备忘', flagship: true },
  { no: '04', title: '落地路线图', type: '路线图', note: '已重建旧版 deck 第 7 页', src: '旧版汇报.pdf' },
];

/* Act 3 — human decision on the flagship page */
export const DECISION = {
  badge: '需人工确认',
  optionA: '左右分栏 · 观点 + 证据',
  optionB: '全宽图表 · 数据先行',
  /* why the AI proposes each layout — a real copilot argues its candidates */
  reasonA: '观点先行：先给判断再上证据，适合指导委员会的快节奏场合',
  reasonB: '数据先行：收益曲线自己说话，适合 CFO 逐格追问的场景',
  confirm: '确认版式',
  stamped: '已应用 · 人工确认',
  sources: ['访谈纪要.docx', '市场数据.xlsx', "语音备忘 2'31''"],
  checked: '4 处引用已核对',
  exportReady: '初稿已就绪 —— 18 页，全部可继续编辑',
  exportCta: '导出 PPTX',
};

/* drafting pipeline — narrated step by step while the outline streams in */
export const GEN_STEPS = [
  '解析 5 份素材，抽取论点与数据点…',
  '按「结论先行」组织叙事骨架…',
  '套用品牌模板 v3，重建图表与版式…',
];

/* ==================================================================
   Interactive demo (project detail page)
   The two-layer story the showcase can't hold: AI 先澄清 brief，再动笔生成。
   Three personas, three depths of ask — 同一个工具，三种交付深度。
   ================================================================== */

export interface BriefQuestion {
  id: string;
  q: string;
  options: string[];
}

export interface Persona {
  id: 'associate' | 'consultant' | 'partner';
  label: string;
  request: string;
  askIntro: string;
  questions: BriefQuestion[];
  /* short acknowledgement after each answer — the interview feels two-way */
  bridges: string[];
  confirmCta: string;
  outlineTitle: string;
  outlineNote: string;
  decisionLine: string;
  exportLine: string;
  exportCta: string;
  exportDone: string;
  /* exported deck — a real file lands in downloads */
  fileName?: string;
}

export const PERSONAS: Persona[] = [
  {
    id: 'associate',
    label: 'Associate',
    request: 'PL 已经把方向和框架定好了——帮我把这页片子 polish 到能上会的程度。',
    askIntro: '收到。方向不动，动笔前只确认一件事：',
    questions: [
      { id: 'frame', q: '框架沿用 PL 已定版本？', options: ['沿用，只优化表达', '微调局部结构'] },
    ],
    bridges: ['好——框架锁定，我只在表达层动刀。'],
    confirmCta: '开始精修',
    outlineTitle: '精修清单 · AI 已按 PL 框架完成',
    outlineNote: '表达升级，方向不动——每一处修改都可追溯：',
    decisionLine: '关键页的版式仍由你确认：AI 排版，人做判断。',
    exportLine: '精修完成 —— 同步至项目共享盘，PL 可直接审阅',
    exportCta: '同步至共享盘',
    exportDone: '已同步 · PL 收到审阅提醒',
  },
  {
    id: 'consultant',
    label: 'Consultant',
    request: '帮我把这周的客户洞察整理成一份进展汇报。',
    askIntro: '在动笔前，我需要确认三件事——brief 越清楚，返工越少：',
    questions: [
      { id: 'audience', q: '这份汇报给谁看？', options: ['CFO · 关注成本与回报', 'CEO · 关注增长叙事'] },
      { id: 'argument', q: '核心论点是什么？', options: ['先压毛利换份额', '稳毛利守存量'] },
      { id: 'data', q: '数据在哪里？', options: ['市场数据.xlsx + 访谈纪要', '还在收集，先用占位'] },
    ],
    bridges: [
      '明白——措辞与图表都按 CFO 的阅读顺序来。',
      '收到，这会成为第 03 页的核心判断。',
      '好，素材够了。引用会逐页标注来源。',
    ],
    confirmCta: '生成初稿',
    outlineTitle: '叙事大纲 · AI 生成',
    outlineNote: '按「结论先行」组织——每页都挂着自己的素材来源：',
    decisionLine: '第 03 页是客户的决策页，版式由你定：',
    exportLine: '初稿已就绪 —— 18 页，全部可继续编辑',
    exportCta: '导出 PPTX',
    exportDone: '已导出 · 18 页均可继续编辑',
    fileName: '客户进展汇报-初稿-v3.pptx',
  },
  {
    id: 'partner',
    label: 'Partner',
    request: '客户对方案还有顾虑——帮我把汇报的叙事做得更有信服力，促成签单。',
    askIntro: '明白，这一单的关键在叙事切入。两个问题：',
    questions: [
      { id: 'objection', q: '客户最大的反对点是什么？', options: ['价格与短期回报', '组织变革风险'] },
      { id: 'venue', q: '汇报的场合？', options: ['指导委员会 · 20 分钟', '董事会 · 5 分钟'] },
    ],
    bridges: [
      '收到——反对点会被写成章节，化质疑为议程。',
      '好，节奏按这个场合掐：每一页都要挣到下一张的时间。',
    ],
    confirmCta: '生成叙事策略',
    outlineTitle: '叙事策略 · 双版本对照',
    outlineNote: '两种切入——A 开门见山先给答案，B 层层递进制造共识：',
    decisionLine: '说服路径由你判断：AI 提供选项，不替你下注。',
    exportLine: '终版叙事已锁定 —— 附 12 条反对点应答',
    exportCta: '导出 PPTX + 应答附录',
    exportDone: '已导出 · 应答附录随附',
    fileName: '签单叙事-终版-v3.pptx',
  },
];

/* generated outline per persona — consultant reuses the showcase outline */
export const INTERACTIVE_OUTLINES: Record<Persona['id'], OutlineRow[]> = {
  associate: [
    { no: '01', title: '标题：从描述改为结论', type: '措辞', note: '「市场概况」→「拐点已至」', src: '第 01 页' },
    { no: '02', title: '数据先行：图表前置，论证殿后', type: '结构', note: '贴合 CFO 阅读习惯', src: '第 02 页' },
    { no: '03', title: '统一措辞锋利度 · 删除 14 处口语化表达', type: '措辞', note: '高价值页 · 需人工确认', src: '第 03 页', flagship: true },
    { no: '04', title: '配色与版式对齐品牌模板 v3', type: '视觉', note: '自动套用，可追溯', src: '全篇' },
  ],
  consultant: OUTLINE,
  partner: [
    { no: '01', title: '开场：把客户的成本焦虑前置', type: '叙事', note: '先共情，再给答案', src: '访谈纪要.docx' },
    { no: '02', title: '代价透明化——把反对点写成章节', type: '叙事', note: '化质疑为议程', src: '市场数据.xlsx' },
    { no: '03', title: '决策页：推荐路径与让步空间', type: '决策页', note: '高价值页 · 需人工确认', src: '访谈纪要.docx · 语音备忘', flagship: true },
    { no: '04', title: '附录：反对点应答手册', type: '附录', note: 'Q&A 预演 12 条', src: '旧版汇报.pdf' },
  ],
};

/* human-in-the-loop boundaries, stated where the user can see them */
export const HITL = {
  aiNote: 'AI 排版 · 人做判断',
  exportLocked: '确认关键页后可导出',
};
