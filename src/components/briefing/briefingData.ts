/* Design tokens for the Briefing Agent showcase — BCG emerald identity
   (official brand green #147B58, brighter tints derived on the same ladder),
   deliberately distinct from the Copilot's cool teal */

export const B = {
  bgDeep: '#0E1712',
  bgCard: '#182620',
  bgCardHover: '#1F3028',
  border: '#2C4036',
  borderSoft: 'rgba(255,255,255,0.07)',
  textHi: '#EEF3EE',
  textMid: '#9AA8A0',
  textLow: '#5C6A62',
  green: '#147B58', // official BCG green — solid brand moments
  accent: '#4BD583', // brighter emerald tint for luminous accents on dark
  accentDim: 'rgba(20,123,88,0.2)',
  info: '#7FA8E0',
  glowGreen: 'rgba(20,123,88,0.12)',
};

export const FONT = `'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif`;

export const BSTEPS = ['素材整理', '大纲生成', '页面精修', '导出交付'];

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
  confirm: '确认版式',
  stamped: '已应用 · 人工确认',
  sources: ['访谈纪要.docx', '市场数据.xlsx', "语音备忘 2'31''"],
  checked: '4 处引用已核对',
  exportReady: '初稿已就绪 —— 18 页，全部可继续编辑',
  exportCta: '导出 PPTX',
};
