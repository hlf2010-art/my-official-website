/* Design tokens for the Briefing Agent showcase — warm amber "executive
   narrative" identity, deliberately distinct from the Copilot's cool teal */

export const B = {
  bgDeep: '#17140E',
  bgCard: '#221E15',
  bgCardHover: '#2A251A',
  border: '#3D3524',
  borderSoft: 'rgba(255,255,255,0.07)',
  textHi: '#F4EEE2',
  textMid: '#A89F8C',
  textLow: '#6B6353',
  amber: '#E5B45B',
  amberDim: 'rgba(229,180,91,0.14)',
  green: '#7BC47F',
  greenDim: 'rgba(123,196,127,0.14)',
  info: '#7FA8E0',
  glowAmber: 'rgba(229,180,91,0.09)',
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

/* Act 2 — generated narrative outline */
export interface OutlineRow {
  no: string;
  title: string;
  type: string;
  note: string;
  flagship?: boolean;
}

export const OUTLINE: OutlineRow[] = [
  { no: '01', title: '市场拐点已至', type: '封面 · 观点', note: '数据取自「市场数据.xlsx」' },
  { no: '02', title: '三种破局路径', type: '对比页', note: '引用「竞品截图 ×3」' },
  { no: '03', title: '推荐路径与代价', type: '决策页', note: '高价值页面 · 需人工确认', flagship: true },
  { no: '04', title: '落地路线图', type: '路线图', note: '已重建旧版 deck 第 7 页截图' },
];

/* Act 3 — human decision on the flagship page */
export const DECISION = {
  badge: '需人工确认',
  optionA: '左右分栏 · 观点 + 证据',
  optionB: '全宽图表 · 数据先行',
  confirm: '确认版式',
  stamped: '已确认',
  exportReady: '初稿已就绪 —— 18 页，全部可继续编辑',
  exportCta: '导出 PPTX',
};
