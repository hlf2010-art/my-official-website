/* Design tokens for the 剧创 AI showcase — screening-room warmth
   (projection-booth amber on deep reel-house ink: hue locked to warm gold,
   saturation pulled down so the accent glows like a marquee on dark without
   the neon glare), deliberately distinct from DeckBuddy's emerald and the
   Copilot's cool teal */

export const D = {
  bgDeep: '#171209',
  bgCard: '#231B10',
  bgCardHover: '#2C2316',
  border: '#3E3220',
  borderSoft: 'rgba(255,255,255,0.07)',
  textHi: '#F6EFE1',
  textMid: '#BFB096',
  textLow: '#8D7F66', // 4.3:1 on bgCard — readable meta text
  gold: '#B8832F', // solid brand moments (white text 4.6:1)
  goldMid: '#D9A44C', // ramp midpoint — gradient stops between brand and accent
  accent: '#EFC57A', // muted marquee amber — luminous on dark, no neon glare
  accentDim: 'rgba(239,197,122,0.13)', // derived from accent, not the deep brand gold
  info: '#8FB4E8',
  infoDim: 'rgba(143,180,232,0.12)',
  ok: '#7BC47F',
  warn: '#E8B45A',
  glowGold: 'rgba(217,164,76,0.13)',
};

export const FONT = `'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif`;

/* Stage body height — window bar (46) + this + board border (2) locks the
   desktop canvas at 1120×668. Poster and live stage must both derive from
   this constant so the facade swap lands at zero height delta. */
export const DRX_BODY_H = 620;
export const MONO = `'SFMono-Regular', 'Menlo', 'Consolas', monospace`;

export const DSTEPS = ['导演方案', '角色锁定', '分镜确认', '合成质检', '导出交付'];

/* The one-line idea a first-time user walks in with */
export const IDEA = {
  text: '35 岁被裁员的她，在雨夜决定接手母亲留下的老店。',
  genre: '都市情感 · 女性成长',
  length: '60 秒 · 竖屏 9:16',
  note: '普通用户的真实起点——没有剧本、没有分镜，只有一句话',
};

/* ---------- G1 · 导演方案 ---------- */

export interface Act {
  no: string;
  title: string;
  logline: string;
  shots: number;
  secs: number;
  tone: string;
}

export const ACTS: Act[] = [
  { no: '一幕', title: '坠落', logline: '让观众看到她失去熟悉生活的瞬间', shots: 2, secs: 18, tone: '冷蓝 · 雨夜' },
  { no: '二幕', title: '觉醒', logline: '用一个可执行的选择替代说教式转折', shots: 3, secs: 22, tone: '蓝灰转暖' },
  { no: '三幕', title: '重新选择', logline: '用行动证明她建立了新的生活秩序', shots: 3, secs: 20, tone: '暖金 · 灯火' },
];

export const TREATMENT = {
  totalShots: 8,
  totalSecs: 60,
  aspect: '9:16 · 竖屏短视频',
  grading: '冷蓝雨夜 → 暖金灯火，色温随三幕递进',
  camera: '手持为主，三幕收束为固定机位——晃动感随命运落定',
  music: '雨声底噪 → 单钢琴 → 弦乐进入，对白始终置顶',
};

export const DIRECTOR_STEPS = [
  '解析一句话想法，定位题材与受众…',
  '按三幕结构拆分 8 个镜头，分配 60 秒时长…',
  '生成影调与运镜方案，锁定视觉一致性…',
];

/* ---------- G2 · 角色锁定 ---------- */

export interface CastCandidate {
  id: 'A' | 'B';
  label: string;
  look: string;
  detail: string;
  reason: string;
}

export const LEAD = {
  name: '林悦',
  age: '35 岁 · 前市场总监',
  arc: '从「被定义」到「自定义」',
};

export const CAST: CastCandidate[] = [
  {
    id: 'A',
    label: '写实 · 电影感',
    look: '素颜感妆面，湿发贴面，眼神有疲态',
    detail: '面部参考 12 张 · 角色 LoRA 已训练',
    reason: '推荐：坠落段的脆弱感需要真实的皮肤质感，电影感光比更压得住雨夜',
  },
  {
    id: 'B',
    label: '柔光 · 剧集感',
    look: '轻妆，轮廓柔化，情绪外放',
    detail: '面部参考 8 张 · 角色 LoRA 已训练',
    reason: '更贴近平台主流短剧的观看习惯，但雨夜的粗粝感会被磨平',
  },
];

/* ---------- G3 · 分镜（8 镜 · 60 秒） ---------- */

export interface Shot {
  id: string;
  act: number; // 1..3
  title: string;
  desc: string;
  line: string | null; // 对白；null = 无对白镜头
  secs: number;
  size: string; // 景别
  move: string; // 运镜
  note?: string; // AI 处理备注
}

export const SHOTS: Shot[] = [
  { id: 'S01', act: 1, title: '雨夜离开公司', desc: '林悦抱着纸箱从写字楼走出，雨水打在玻璃幕墙上。', line: '今天之后，我和这里再没有关系。', secs: 8, size: '全景 WS', move: '跟拍' },
  { id: 'S02', act: 1, title: '被删掉的语音', desc: '手机屏幕亮起又暗下，她把一条未发送的语音逐字删掉。', line: null, secs: 10, size: '特写 CU', move: '固定', note: '无对白 · 静默承载情绪' },
  { id: 'S03', act: 2, title: '妹妹只说半句', desc: '妹妹把一把旧钥匙拍在桌上，话说一半停住。', line: '妈留下的店，你要是不……算了。', secs: 7, size: '中景 MS', move: '手持', note: 'AI 建议已应用 · 只说半句，剩下的威胁交给「手压住钥匙」的动作' },
  { id: 'S04', act: 2, title: '镜中两重影', desc: '洗手间的镜子里，湿透的林悦与十年前入职那天的自己重叠。', line: null, secs: 7, size: '特写 CU', move: '推镜', note: '无对白 · 本集视觉高点' },
  { id: 'S05', act: 2, title: '卷帘门拉开', desc: '尘封的店铺卷帘门被拉起，光从门外涌进来。', line: '灯还亮着。', secs: 8, size: '全景 WS', move: '升降' },
  { id: 'S06', act: 3, title: '第一张手写菜单', desc: '一张手写菜单被贴上橱窗，字迹还带着颤抖。', line: null, secs: 6, size: '特写 CU', move: '俯拍' },
  { id: 'S07', act: 3, title: '第一位客人', desc: '第一位客人推门，风铃响起，林悦抬头。', line: '随便坐，今天试营业。', secs: 8, size: '中景 MS', move: '跟拍' },
  { id: 'S08', act: 3, title: '雨停了', desc: '店门口，雨后的街道泛起灯光，招牌第一次亮起。', line: '第二人生，从一杯热的开始。', secs: 6, size: '远景 LS', move: '固定', note: '画外音收尾 · 品牌句' },
];

export const STORYBOARD_STEPS = [
  '按导演方案逐镜生成画面描述与对白…',
  '校验角色形象一致性 · 林悦 LoRA 已挂载…',
  '标记无对白镜头与视觉高点，控制节奏起伏…',
];

/* ---------- G4 · 合成质检 ---------- */

export interface QcRow {
  item: string;
  result: string;
  ok: boolean;
}

export const QC: QcRow[] = [
  { item: '总时长', result: '60.0 秒 · 与目标一致', ok: true },
  { item: '角色一致性', result: '林悦面部匹配 98.2%', ok: true },
  { item: '对白与字幕', result: '6 处对白全部同步', ok: true },
  { item: '影调曲线', result: '冷蓝 → 暖金过渡平滑', ok: true },
];

export const QC_FIX = '节奏自动修正：S02 静默镜头拉伸 +1.2 秒，坠落段呼吸感达标';

export const COMPOSE_STEPS = [
  '8 镜按时间线合成，挂接转场与音效…',
  '运行质检规则 · 时长 / 一致性 / 字幕 / 影调…',
  '生成可播放小样，等待人工放行…',
];

/* ---------- G5 · 导出 ---------- */

export const EXPORT = {
  ready: '成片已就绪 —— 60 秒 · 9:16 · 2K，可直接发布',
  cta: '导出 MP4',
  done: '已导出 · 竖屏 2K · H.264 · 60.0 秒',
  spec: ['9:16 竖屏', '2K · H.264', '60.0 秒', '字幕内嵌'],
};

/* ---------- 批准门文案（human-in-the-loop 边界，写在用户看得见的地方） ---------- */

export const GATES = {
  g1: { cta: '批准导演方案', done: '导演方案已批准 · 进入角色锁定' },
  g2: { cta: '锁定角色形象', done: '角色已锁定 · 全片一致性生效' },
  g3: { cta: '批准全部分镜', done: '8 镜已批准 · 进入合成' },
  g4: { cta: '批准成片', done: '成片已批准 · 导出已解锁' },
  hint: 'AI 生成 · 人做放行——未经批准，管线不会进入下一步',
};

/* ---------- 生产看板（poster 静止帧 · 复刻真实产品的剧集页） ---------- */

export const BOARD = {
  episode: '第 1 集 · 验证样片',
  project: '她的第二人生',
  progress: 99,
  headline: '故事已成形，先处理 1 个待审版本',
  subline: '已批准 7/8 个镜头，S05 正在生成。未受影响的已批准版本保持可用。',
  stats: [
    { k: '场景', v: '3', s: '1 个进行中' },
    { k: '镜头', v: '8', s: '1 个待审' },
    { k: '目标时长', v: '60 秒', s: '当前 60.0 秒' },
    { k: '时间线', v: '第 16 版', s: '当前基线' },
  ],
  nextAction: '审核 S04 的候选版本',
  nextNote: '候选版本已就绪。批准前可比对白节奏与镜头推进，不会覆盖当前版本。',
  nextCta: '去审核版本',
  scenes: [
    { no: '场景 01', title: '坠落', status: '已批准', shots: 2, secs: 18, note: '未发现阻断风险' },
    { no: '场景 02', title: '觉醒', status: '制作中', shots: 3, secs: 22, note: 'S05 的光线方向需要确认' },
    { no: '场景 03', title: '重新选择', status: '待开始', shots: 3, secs: 20, note: '未发现阻断风险' },
  ],
  aiTip: {
    tag: 'AI 建议 · 规则估算',
    text: '让 S03 的妹妹只说半句',
    detail: '把剩下的威胁放进「手压住钥匙」的动作里，转折会更克制，也能缩短约 1.2 秒对白。',
  },
};
