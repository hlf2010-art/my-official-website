export interface SiteConfig {
  language: string
  siteTitle: string
  siteDescription: string
}

export interface NavLink {
  label: string
  targetId: string
}

export interface NavigationConfig {
  brandMark: string
  links: NavLink[]
  /** the project rail on the left: its accessible name and the phone chip's word */
  quickNavLabel: string
  quickNavWord: string
}

export interface HeroConfig {
  wordmarkText: string
  eyebrow: string
  titleLine1: string
  titleLine2: string
  /** a phrase in the headline marked with a drawn vermilion line */
  titleMark?: string
  paragraphs: string[]
  /* scannable credentials under the lead line: label + value */
  /* shown under the hero exhibit; `open` marks the availability row */
  resumeLabel?: string
  ctaText: string
  ctaTargetId: string
  chatLinkLabel: string
  /* the one work lit in the foyer */
  exhibit: {
    no: string; title: string; kind: string; year: string; caption: string; image: string; imageAlt: string; logo?: string
    /** Scroll-driven board: a real capture of all four zones (pano), the app's
     * own frame with the canvas cut out (chrome), and the overview map at five
     * camera positions along the pan. When set, the board pans as you scroll. */
    board?: { pano: string; chrome: string; maps: string[] }
  }
}

export interface PhilosophyConfig {
  eyebrow: string
  title: string
  body: string
  rollingWords: string[]
  avatarPath: string
}

export interface ProjectMeta {
  label: string
  value: string
}

export interface DesignDecision {
  title: string
  rationale: string
}

export interface ProjectSection {
  label: string
  /* action-title lead — the "so-what" stated up front, consulting style.
     Rendered as a weighted lead line above the supporting paragraphs. */
  statement?: string
  paragraphs: string[]
  tone?: 'reflection'
}

export interface ProjectData {
  id: string
  title: string
  location: string
  year: string
  image: string
  subtitle: string
  meta: ProjectMeta[]
  sections: ProjectSection[]
  decisions?: DesignDecision[]
  /* optional outbound link — used by the personal open-source project */
  link?: { label: string; href: string }
  /* what kind of product it is, in two or three words (工业 AI, Hiring AI);
     set beside the case number on the home exhibits. Ownership lives in the
     facts column, not here. */
  domain?: string
}

export interface GalleryConfig {
  sectionLabel: string
  title: string
  lede: string
  /* AI products shown as editorial exhibits after the one live demo */
  exhibitIds: string[]
  exhibitDemoLabel: string
  exhibitReadLabel: string
  exhibitRoleLabel: string
  exhibitKindLabel: string
  archiveLabel: string
  archiveTitle: string
  /* the stamp on every project: own work vs. work done for an employer */
  projects: ProjectData[]
}

export interface MediumItem {
  cn: string
  en: string
  description: string
}

export interface MediumsConfig {
  sectionLabel: string
  items: MediumItem[]
}

export interface JobItem {
  period: string
  company: string
  role: string
  location: string
  summary: string
  logoPath: string
}

export interface ClientItem {
  name: string
  industry: string
}

export interface ExperienceConfig {
  sectionLabel: string
  title: string
  jobs: JobItem[]
  clientsLabel: string
  clientsTitle: string
  clients: ClientItem[]
  resumeLabel: string
  resumePath: string
}

export interface FooterEntry {
  text: string
  href?: string
  icon?: 'wechat' | 'pin' | 'school' | 'globe' | 'badge'
}

export interface FooterColumn {
  heading: string
  entries: FooterEntry[]
}

export interface FooterConfig {
  visionText: string
  /* label on the primary mail button in the coda */
  brandName: string
  columns: FooterColumn[]
  copyright: string
  videoPath: string
}

export interface ProjectDetailConfig {
  backLabel: string
  demoLabel: string
  recruitingDemoLabel: string
  briefingDemoLabel: string
  dramaDemoLabel: string
  icustomerDemoLabel: string
  playLabel: string
  collapseLabel: string
  decisionsLabel: string
  nextLabel: string
}

export interface WorksIndexConfig {
  /* 作品索引浮层 —— 全局快速导航 */
  indexLabel: string
  indexAriaLabel: string
  closeLabel: string
  currentLabel: string
  browseGalleryLabel: string
  /* 索引两层分组 —— 前三个旗舰 AI 案例 / 其余企业系统案例 */
  featuredLabel: string
  moreLabel: string
  /* 第三层分组 —— 独立完成的个人项目 */
  personalLabel: string
  /* 详情页章节导航 */
  chaptersLabel: string
  overviewLabel: string
  demoEntryLabel: string
  decisionsEntryLabel: string
  nextEntryLabel: string
}

export interface CopilotShowcaseConfig {
  sectionLabel: string
  title: string
  caption: string
  scenes: string[]
  ctaLabel: string
  skipLabel: string
}

/* 「方法」区块 —— how I design agents. Every principle is a real design
   decision from a shipped case; the section reads them from galleryConfig
   by project id + decision title, so the wording lives in one place. */
export type AttentionRole = 'scout' | 'strategist' | 'critic' | 'wright' | 'copilot'
export interface AttentionMessage {
  role: AttentionRole
  text: string
  /** an executable check that comes with an objection */
  check?: string
  /** collapsed reasoning behind a one-line conclusion */
  details?: { role: AttentionRole; text: string }[]
}
export interface AttentionState {
  messages: AttentionMessage[]
  /** timing, density, depth */
  notes: [string, string, string]
  /** raw mode only: the AI's rewrite of the chosen direction */
  rewritten?: string
}
export interface AttentionConfig {
  evidenceLabel: string
  evidence: { id: 'forum' | 'interview'; label: string; title: string; source: string }[]
  modeLabel: string
  modes: { id: 'raw' | 'orch'; label: string }[]
  project: string
  stage: string
  directionTag: string
  direction: string
  aiEdited: string
  toast: string
  draftTag: string
  factTag: string
  keep: string
  reject: string
  kept: string
  rejected: string
  addTest: string
  ignore: string
  testAdded: string
  ignored: string
  detailsLabel: string
  unread: string
  notesLabels: [string, string, string]
  states: Record<'forum-raw' | 'forum-orch' | 'interview-raw' | 'interview-orch', AttentionState>
}

export interface AgentMethodConfig {
  eyebrow: string
  title: string
  intro: string
  /* Home page: a short distillation and a link to the standalone page */
  teaser: string[]
  teaserCta: string
  /** Attention orchestration: one Sympo moment, two evidence types and two AI
   * behaviours, so a visitor can compare when the AI speaks and how much. */
  attention: AttentionConfig
  /** The five dimensions the demo is reviewed against */
  dimsLabel: string
  dims: { name: string; body: string }[]
  sympoLine: string
  sympoCta: string
  toolkitLabel: string
  toolkitTitle: string
  toolkitIntro: string
  /** The workflow, stage by stage: one line on what happens there, and the
   * tools used at that stage. A tool's detail opens on demand. */
  toolkit: { title: string; line: string; tools: { name: string; role: string; detail?: string }[] }[]
  /** An example task card that travels the three stages as the reader scrolls. */
  toolkitStory: {
    label: string
    task: string
    brief: string
    seals: string[]
    branches: { model: string; role: string; line: string }[]
    reviewer: string
    reviewHead: string
    code: string[]
    notes: string[]
    checkHead: string
    verdicts: { model: string; verdict: string; dissent?: boolean }[]
    decision: string
    shipped: string
    aria: string
  }
}


export interface SympoConfig {
  projectId: string
  eyebrow: string
  /* product kind, shown after the number on the home card */
  domain: string
  title: string
  tagline: string
  lede: string[]
  facts: { label: string; value: string }[]
  /** The three facts under the intro on the home page */
  /** Under the intro: an icon, a bold lead, then a quiet continuation in
   * the same line (Solo. Research, interaction…). */
  /** The record as figures: a label, the number and its unit, one line on
   * what it measures. Every figure must match the milestones below. */
  keyFacts: { label: string; value: string; unit: string; text: string }[]
  /** Progress drawn as a dimension line. `gap` labels the span to the next
   * point; `now` marks the current state (live dot, open-ended line). */
  milestonesLabel: string
  milestones: { date: string; title: string; notes?: string[]; gap?: string; now?: boolean }[]
  demoHref: string
  demoLabel: string
  demoNote: string
  sourceHref: string
  sourceLabel: string
  siteHref?: string
  siteLabel?: string
  caseLabel: string
  boardImage: string
  boardAlt: string
  boardCaption: string
  /** The captured board the home page plays on scroll (public/embeds/sympo),
   * and what it shows, for screen readers. */
  walkEmbed: string
  walkAlt: string
  /** A real screen beside the origin story. Notes mark regions of the print,
   * with top and height as percentages of the image height. */
  ledeImage: string
  ledeAlt: string
  ledeCaption: string
  ledeNotes: { top: number; height: number; label: string }[]
  crewLabel: string
  crewTitle: string
  crew: { name: string; job: string; line: string }[]
  crewFoot: string
  /** How Copilot orchestrates the four subagents. Drawn as a diagram until the
   * real interface exists: set orchImage (a path under public/) and orchAlt to
   * show a screenshot or recording of it instead. */
  orchLabel: string
  orchTitle: string
  orchHub: { label: string; name: string; body: string }
  orchRoles: { name: string; scope: string }[]
  orchScopeLabel: string
  orchHandoff: string
  orchHandoffTag: string
  orchOut: { label: string; name: string; body: string }
  orchFoot: string
  orchImage?: string
  orchAlt?: string
  rulesLabel: string
  rulesTitle: string
  rules: string[]
  logLabel: string
  logTitle: string
  log: { date: string; title: string; body: string }[]
  systemLabel: string
  systemTitle: string
  systemBody: string
  systemStats: { value: string; label: string }[]
}

export interface InterludeConfig {
  kicker: string
  lineA: string
  lineB: string
}

export interface ChatSuggestion {
  label: string
  prompt: string
}

export interface ChatConfig {
  entryLabel: string
  /* the phone's bottom edge is narrow: a two-word form of the entry */
  entryLabelShort: string
  panelTitle: string
  /* mono eyebrow above the panel title */
  panelKicker: string
  greeting: string
  placeholder: string
  suggestions: ChatSuggestion[]
  leadTitle: string
  leadBody: string
  errorText: string
  retryLabel: string
  thinkingText: string
  disclaimer: string
  privacyTitle: string
  privacyTriggerLabel: string
  privacySummary: string
  privacyDetails: string[]
  privacyPolicyLabel: string
  privacyPolicyUrl: string
  caseCtaLabel: string
  resumeTitle: string
  resumeSubtitle: string
  resumeCtaLabel: string
  actionFallbackText: string
  suggestionsLabel: string
  followupsLabel: string
  sourceLabel: string
  attachmentLabel: string
  sendLabel: string
  copyLabel: string
}

export const siteConfig: SiteConfig = {
  language: "zh-CN",
  siteTitle: "华临风 HUA LINFENG｜资深数字专家，设计并交付 AI Agent 产品",
  siteDescription:
    "华临风的作品集。现任 BCG 资深数字专家，前凯捷产品经理，拥有 8 年产品与设计经验。在复杂的真实业务里设计能落地的 AI Agent，独立完成从产品定义到上线的全流程；代表项目为多 Agent 空间画布 Sympo。常驻上海。",
}

export const navigationConfig: NavigationConfig = {
  brandMark: "华临风",
  quickNavLabel: "项目导航",
  quickNavWord: "作品",
  links: [
    { label: "作品", targetId: "gallery" },
    { label: "设计哲学", targetId: "method" },
    { label: "关于", targetId: "about" },
    { label: "联系", targetId: "footer" },
  ],
}

export const heroConfig: HeroConfig = {
  wordmarkText: "华临风 HUA LINFENG",
  eyebrow: "",
  titleLine1: "在复杂的真实业务里，",
  titleLine2: "设计能落地的 AI Agent。",
  titleMark: "落地",
  paragraphs: [
    "现任 BCG 资深数字专家，前凯捷产品经理，拥有 8 年产品与设计经验。",
    "覆盖交互架构、产品体验设计及生产级前端开发，对端到端的产品交付与最终上线体验负责。",
  ],
  resumeLabel: "下载简历",
  ctaText: "查看作品",
  ctaTargetId: "gallery",
  chatLinkLabel: "向我的 AI 分身提问",
  exhibit: {
    no: "No. 01",
    title: "Sympo",
    kind: "独立产品",
    year: "2026",
    caption: "Sympo 的画板：按收集、探索、原型与快照四个阶段分区，AI 专家的草稿与使用者的决定都留在板上。",
    logo: "images/logos/sympo-mark.svg",
    image: "images/cases/sympo-board.jpg",
    imageAlt: "Sympo 的画板：左侧为收集到的证据，右侧为 AI 拆解出的若干方向",
    board: {
      pano: "images/cases/board/sympo-pano.webp",
      chrome: "images/cases/board/sympo-chrome.webp",
      maps: ["images/cases/board/sympo-map-0.webp", "images/cases/board/sympo-map-1.webp", "images/cases/board/sympo-map-2.webp", "images/cases/board/sympo-map-3.webp", "images/cases/board/sympo-map-4.webp"],
    },
  },
}

export const philosophyConfig: PhilosophyConfig = {
  eyebrow: "PHILOSOPHY",
  title: "少则得",
  body: "我的设计训练始于 CCA 工业设计，现任 BCG 资深数字专家。八年来，我关注的始终是同一个问题：用户需要怎样的体验。进入 AI 时代，答案没有改变，人与 AI 的边界则需要界定得更加明确：AI 提供建议，人做决定。理想的人机协作，应让用户专注于自身目标，而无需耗费精力应对系统。",
  rollingWords: ["EMPATHY", "CLARITY", "RHYTHM", "SYSTEM", "DELIGHT"],
  avatarPath: "/images/avatar.jpg",
}

/* 「来路」区块 —— 不是一次转身，而是十年汇聚：四段经历收敛为今天的方向 */
export interface PathConfig {
  eyebrow: string
  title: string
  intro: string
  /** org: the organization's own Latin name, written the same in both languages */
  stages: { discipline: string; org: string; period: string; gained: string }[]
  nowLabel: string
  statements: string[]
}

export const pathConfig: PathConfig = {
  eyebrow: "来路",
  title: "职业路径",
  intro:
    "我转向 AI 产品是多年积累的结果。工业设计训练让我养成了一个工作习惯：尽早做出原型，在真实场景中验证。此后我先后从事服务设计、数字产品管理和 BCG 的企业项目，工作对象几经变化，这个习惯一直保留下来。",
  stages: [
    { discipline: "工业设计", org: "CCA", period: "2013 — 2018", gained: "以原型推进设计，在真实场景中验证" },
    { discipline: "用户体验与服务设计", org: "CBi ChinaBridge", period: "2019 — 2020", gained: "从单一产品扩展到完整的服务链路与相关角色" },
    { discipline: "数字产品设计与管理", org: "Capgemini", period: "2020 — 2022", gained: "在业务、技术与组织之间协调推进" },
    { discipline: "企业 AI 体验与工作流设计", org: "BCG", period: "2022 — 至今", gained: "界定哪些工作交给 AI，哪些由人负责" },
  ],
  nowLabel: "现在",
  statements: [
    "在 BCG，我接触到企业 AI 落地中最困难的部分：一线员工是否愿意使用，管理层是否认可其价值，IT 与数据基础能否支撑，以及哪些工作可以交给 AI、哪些必须由人负责。",
    "我的工作重点是界定 AI 与人的分工：用户如何理解模型的输出，哪些节点必须由人确认，出现错误时如何纠正。模型能力变化很快，因此我通常先做出原型，观察人与模型的实际协作，再逐步调整两者的边界。",
  ],
}

export const galleryConfig: GalleryConfig = {
  sectionLabel: "",
  title: "代表作",
  lede: "",
  exhibitIds: ["manufacturing-copilot", "briefing-agent", "recruiting-platform"],
  exhibitDemoLabel: "打开 demo",
  exhibitReadLabel: "阅读案例",
  exhibitRoleLabel: "角色",
  exhibitKindLabel: "类型",
  archiveLabel: "更多项目",
  archiveTitle: "企业系统与数字产品",
  projects: [
    {
      id: "sympo",
      title: "Sympo",
      location: "上海",
      year: "2026",
      image: "images/cases/sympo-board.jpg",
      subtitle: "面向前期产品决策的多 Agent 空间画布。通过版本留痕与细粒度回退，解决 AI 改稿即覆盖、决策被长对话淹没的痛点。",
      meta: [
        { label: "角色", value: "独立完成调研、交互、视觉与前端开发" },
        { label: "客户", value: "独立产品" },
        { label: "领域", value: "多 Agent 空间画布" },
        { label: "周期", value: "2026 年至今" },
        { label: "成果", value: "官网、macOS 桌面应用、浏览器 demo，以及 49 个组件的设计系统" },
      ],
      link: { label: "体验 demo", href: "https://sympo-demo.pages.dev/" },
      sections: [
        {
          label: "项目缘起",
          statement: "借助 AI 思考复杂问题时，对话越长，脉络越容易失控。",
          paragraphs: [
            "聊天界面只能线性滚动。已确定的结论、已否决的方案以及当时的理由，都被淹没在数百条消息之中；换一个对话窗口，同样的建议又会被重新提出。",
            "我需要一张工作台：证据集中呈现，多个方向并列比较，每个方向是否被否决、因何被否决均清晰可查。Sympo 即是这样一张工作台，面向独立工作的个人，由 AI 承担团队成员的角色。",
          ],
        },
        {
          label: "四个 AI 角色",
          statement: "每个角色只负责一项工作，发言前先读一份当前阶段的简报。",
          paragraphs: [
            "Scout 负责核查证据，Strategist 负责拆解方向，Wright 负责制作原型，Critic 负责对照来源进行审查。每个角色只承担自己的职责；发言之前，都会先收到一份简报：当前处于哪个阶段、哪些事项已经确定、哪些尚未确定、各项证据的可靠程度如何。",
            "四个角色由 Copilot 统一编排。Copilot 根据请求判断需要哪些角色，最多指派两个，并为每个写明任务；每个子 Agent 只接收与其职责相关的上下文。在规划模式下或我要求审查时，子 Agent 的草稿交由 Critic 对照板上的来源复核。最后，Copilot 整合各方报告，形成一条回答。",
            "阶段不需要手动切换，由画板上的内容自动推算：尚无经人认可的判断时处于「收集」；有判断但未选定方向时处于「探索」；选定方向后进入「原型」；原型冻结后进入「快照」。每个阶段由谁主导、谁不应介入，我写成了一份约定。任何 AI 功能违反这份约定，都按缺陷处理。",
          ],
        },
        {
          label: "AI 行为规范",
          statement: "AI 生成的内容，默认是草稿。",
          paragraphs: [
            "AI 生成的卡片，经我确认保留后才生效。已保留的内容，AI 只能提出修改建议，不能直接修改，更不能删除。",
            "失败的方向不会被删除。测试未通过时，结果与原因记录在卡片上，保留在画板中，便于日后回溯；这一结果同时写入记忆，避免 AI 再次推荐同样的方案。",
            "AI 的观点只能标注为「提议」，不能标注为「观察到的事实」。真实世界的证据由人来获取：AI 可以协助准备访谈问题、落地页与测试方案，但测试本身由人执行。",
            "每个问题都为使用者保留一行自由作答，AI 给出的选项仅供参考。",
          ],
        },
        {
          label: "本地与云端",
          statement: "轻任务在本地运行，重任务交给云端，并设每日预算。",
          paragraphs: [
            "本地模型是运行在 Mac mini 上的 Qwen3.5 9B。对话、追问、打标签等轻任务，它足以胜任；拆解方向、综合判断、核查来源等重任务，小模型明显力不从心。",
            "因此在 Auto 模式下，重任务优先调用云端 API，轻任务留在本地。云端设有每日调用额度，最后四分之一专门留给重任务，或用于重做未通过检查的本地草稿。云端不可用时（额度用尽或密钥被拒），系统会明确提示，不以内置规则冒充模型的回答。",
          ],
        },
        {
          label: "Critic 的审查机制",
          statement: "Critic 先独立下结论，只在与 Strategist 意见不同时提出反对。",
          paragraphs: [
            "当新证据出现、某项决定可能需要重新评估时，Critic 先独立阅读画板并写下结论，再查看 Strategist 的判断。两者一致时保持沉默；只有意见相左时才提出反对。反对必须指向具体卡片，并给出可执行的核查方法，否则不予显示。",
            "Critic 有独立的评测集：一组画板中，一半是刻意设置的错误解读（例如把一条论坛帖子当作推翻决定的证据），另一半是正确解读，用以检验其能否识别错误解读，同时不误判正确解读。其中两块画板为中文。",
          ],
        },
        {
          label: "取舍",
          statement: "2026 年 11 月 18 日，我决定暂不做 24 小时在线的 agent。",
          paragraphs: [
            "我研究过一份完整的 always-on agent 指南，涵盖事件收件箱、定时器、长期记忆，以及需要批准才能继续的权限设计。但 Sympo 定位为本地优先、人在场的工具，阶段规则本身就是为了防止 AI 抢在人之前行动。后台常驻运行会带来成本与隐私问题，也容易让使用者感到失控。",
            "最终我只借鉴了其中的分工思路，而这些思路大多在 Sympo 中已有对应：草稿即「暂停等待批准」，回到应用时的简报即「发件箱」。唯一值得引入的定时器，是测试上的「到期查看结果」。若将来确有必须在应用关闭时运行的任务，再另行评估。",
          ],
        },
        {
          label: "设计系统",
          statement: "49 个组件，一份 tokens.json。",
          paragraphs: [
            "颜色、字号与间距统一来自一份 tokens.json，正文颜色全部通过 WCAG AA 对比度标准。多个脚本会自动检查应用与设计系统是否一致，以及两个语义色是否过于接近。",
            "官网同样用应用自身的卡片、连线与配色搭建，没有使用截图：A 至 D 仅用于标记方向，绿色与红色仅表示支持与反对；被放弃的想法覆盖在一层半透明的 vellum 之下，仍然可见，理由标注在上方。",
          ],
        },
        {
          label: "当前进展",
          tone: "reflection",
          paragraphs: [
            "Sympo 的官网于 2026 年 11 月 27 日上线，macOS 第一版于 11 月 28 日发布，Windows 版本也已完成适配；目前已有 10 家一人公司（OPC）作为种子用户试用。浏览器 demo 可以直接体验：画板上是一个 AI 剪辑 agent 的既有决定，放入一条新的内测数据后，可以看到四个角色如何重新检查这项决定，最终由使用者决定保留还是重新开启。demo 回放的是一次真实运行的录制（本地 Qwen3.5 9B，2026 年 11 月 29 日），而非手写的模拟数据。",
          ],
        },
      ],
      decisions: [
        { title: "AI 的产出默认是草稿", rationale: "AI 生成的卡片经人确认保留后才生效；已保留的内容，AI 只能提出修改建议，不能直接修改。" },
        { title: "失败的方向保留在画板上", rationale: "测试未通过时记录结果与原因，便于回溯；该结果写入记忆，避免 AI 重复推荐同一方案。" },
        { title: "Critic 先独立判断", rationale: "先阅读画板并写下结论，再参考 Strategist；意见一致时保持沉默，提出反对时必须指向具体卡片并给出核查方法。" },
        { title: "暂不做 24 小时在线的 agent", rationale: "本地优先、人在场。后台常驻运行带来成本与隐私问题，也容易让使用者感到失控，待确有必要时再评估。" },
        { title: "重任务上云，轻任务在本地", rationale: "本地 9B 模型负责对话与打标签，拆解方向与综合判断交给云端；设每日预算，并预留四分之一给重任务。" },
      ],
    },
    {
      id: "manufacturing-copilot",
      domain: "工业 AI",
      title: "智造 Copilot",
      location: "上海",
      year: "2024",
      image: "images/cases/copilot-ui.jpg",
      subtitle: "为生产排产与工艺调参这两项高度依赖资深经验的任务，设计 AI 辅助的工作方式。",
      meta: [
        { label: "角色", value: "UX Lead" },
        { label: "客户", value: "某头部 EMS 制造商" },
        { label: "领域", value: "企业 AI，智能制造" },
        { label: "周期", value: "3 个月" },
        { label: "成果", value: "PoC 通过客户验证并被正式立项" },
      ],
      sections: [
        {
          label: "项目背景",
          statement: "客户最初提出的问题是：生成式 AI 能改善哪些生产场景？这一问题过于宽泛，无法直接进入设计。",
          paragraphs: [
            "客户是一家全球头部 EMS 制造商。2024 年初，产品类型、生产设备与制造流程日益复杂，长期依赖资深人员经验的生产管理方式难以为继。客户希望探索生成式 AI 的切入点，但提出的命题非常宽泛：没有指明服务哪类角色、解决哪个任务、需要什么数据、AI 承担什么责任。",
            "作为 UX Lead，我首先和团队一起把「以技术为中心」的提问转化为「以任务为中心」的提问：哪个角色在完成哪个任务时，因为什么信息或判断缺口而低效，AI 是否是合适的解法？",
          ],
        },
        {
          label: "研究发现",
          statement: "数周的现场研究表明，主要瓶颈在于做判断的人无法获得完整的信息。",
          paragraphs: [
            "现场研究持续数周，访谈对象包括一线操作员、工程师、生产管理与设备维修人员。我们归纳出四项发现。",
            "数据与知识分散：生产数据、设备信息、流程文档和历史经验分布在多个来源，缺少按任务组织的上下文。",
            "经验依赖个人：关键判断掌握在少数资深员工手中，难以系统地复用。",
            "处理链路长：一次现场异常需要操作员、工程师、维修人员和管理者接力处理，信息在传递中不断损耗。",
            "学习成本受限：一线人员无法承担复杂软件的学习成本，新工具必须嵌入现有任务，不能另加一套流程。",
          ],
        },
        {
          label: "场景筛选",
          statement: "我们按四个维度评估候选场景，最终选定生产排产与工艺调参作为试点。",
          paragraphs: [
            "评估框架分为价值与可行性两组。价值层面，用户任务价值考察任务是否高频、是否明显低效、是否依赖经验；业务价值考察能否减少停机与返工、能否跨产线复用。可行性层面，数据成熟度考察数据是否可及、可用、能否关联到具体生产上下文；技术与风险可行性考察错误后果是否可控、输出能否人工复核。场景优先级由业务、技术与项目团队共同确认。",
            "结论是两个互补的试点：生产排产验证「方案推荐型 Copilot」，对应多约束协调任务，AI 汇总上下文、识别冲突、生成候选方案并解释取舍；工艺调参验证「专业知识辅助型 Copilot」，对应经验密集型知识任务，AI 检索相似案例、给出参数区间与依据。前者针对宏观的资源协调，后者针对微观的工艺优化，两者共同验证生产 Copilot 能否扩展到更多任务。",
            "第一阶段明确不做自动停线和直接控制设备。PoC 的验证重点在于 AI 能否提供可信、可复核、能嵌入现有工作流的建议。",
          ],
        },
        {
          label: "工作流设计",
          statement: "AI 汇集信息、提出候选方案，人核实现场情况并批准动作。",
          paragraphs: [
            "以设备故障诊断为例。传统流程中，一次异常要依次经过描述问题、联系工程师、查设备资料、找历史案例、检查状态、提出候选原因和决定维修动作。重新设计的 Copilot 工作流把这条链路分成两部分：AI 聚合设备与任务上下文，检索文档与历史案例，生成候选原因与排查顺序，并展示依据与来源；人核实现场情况，判断建议是否适用，批准维修或调参动作，并对最终生产决策负责。",
            "对话只是产品的入口。界面上还需要任务上下文、来源引用、风险提示、影响范围、人工确认节点和结果留痕；每一次采纳或否决连同理由回填知识库，成为组织可复用的经验。缺少这些要素，产品只是一个通用问答工具，无法承担生产任务。",
          ],
        },
        {
          label: "项目成果",
          statement: "PoC 的目标是验证一线是否接受这种人机分工，以及它能否落地；业务指标不在本次验证范围内。",
          paragraphs: [
            "验证得出三点结论：一线用户理解并认可「AI 建议、人来决策」的协作方式；核心工作流在接近真实的任务中可行；规模化所需的前置条件已逐一明确，包括数据质量、上下文完整性、系统集成、权限治理与持续评测。",
            "产出包括一张产品蓝图，列出五类优先场景：智能新模调参、智能量产调参、智能生产调度、设备故障诊断与生产智能应用中心；以及一份基于业务访谈与场景假设的潜在价值估算。这份估算用于比较机会优先级，是预估，而非上线后的实际绩效。",
            "PoC 通过客户验证，项目正式立项并进入 MVP 阶段。",
          ],
        },
        {
          label: "项目复盘",
          tone: "reflection",
          paragraphs: [
            "这个项目让我形成一个判断：企业 AI 的难点集中在四个问题上。AI 是否获得了完成任务所需的上下文；用户能否理解并验证 AI 的依据；哪些决策必须继续由人负责；系统如何把每次使用沉淀为组织可复用的知识。",
          ],
        },
      ],
      decisions: [
        { title: "对话与现场同屏", rationale: "左侧工作台、右侧 Agent 的双栏结构里，对话每深入一步，机台数据、图表与任务状态同步更新。每条建议都有现场数据作为依据。" },
        { title: "预警先给结论，再给依据", rationale: "每张预警卡片结论先行，KPI 与趋势图紧随其后，卡片的高度与信息层级严格对齐，一线人员可以迅速判断应优先处理哪一张。" },
        { title: "操作按钮放在对话流中", rationale: "每一步建议的操作按钮直接嵌在对话流中，而不是收进菜单。一线人员在现场没有时间逐层查找，下一步操作应当直接可用。" },
        { title: "始终显示任务进度", rationale: "任务状态与进度指示始终在场，让人知道 AI 进行到哪一步、还剩几步。我们在研究中发现，缺乏掌控感是一线抵触 AI 的主要原因。" },
        { title: "所有建议都可以否决", rationale: "所有建议默认处于待确认状态，否决不需要额外成本。建议可解释、可追溯、可否决，是其被一线接受的前提。" },
      ],
    },
    {
      id: "briefing-agent",
      domain: "生成式工作流",
      title: "DeckBuddy",
      location: "上海",
      year: "2026",
      image: "images/cases/deckbuddy.jpg",
      subtitle: "面向咨询团队的演示稿生成工具。通过前置的需求澄清与按角色分级的 AI 介入，解决需求界定不清、演示稿反复返工的痛点。",
      meta: [
        { label: "角色", value: "发起人，Product Lead" },
        { label: "客户", value: "头部咨询公司，内部产品" },
        { label: "领域", value: "AI 工作流，演示稿制作" },
        { label: "成果", value: "获内部投资立项" },
      ],
      sections: [
        {
          label: "项目缘起",
          statement: "演示稿频繁返工，根源往往在于需求在起始阶段界定不清。",
          paragraphs: [
            "这一判断来自我对内部制作团队的访谈。咨询团队提出需求时常常表述不清：是调整格式、视觉美化，还是整页重做，设计师只能自行揣测，由此产生反复返工，甚至投诉。",
            "访谈还显示，演示稿制作中最耗时的环节，是需求简报、版式调整、截图重建与质量检查等重复性工作。",
          ],
        },
        {
          label: "发起与立项",
          statement: "我发起了这个项目，并争取到公司内部的投资立项。",
          paragraphs: [
            "基于访谈结论，我提出了 DeckBuddy 的产品概念：正式制作之前，先由 AI 协助澄清需求，再生成一份可继续编辑的初稿。产品概念、服务模型与概念验证（PoC）路线图由我主导，并以此获得了内部投资立项。",
          ],
        },
        {
          label: "按角色分配 AI 的介入深度",
          statement: "同一个工具服务三类用户，AI 的介入深度因人而异。",
          paragraphs: [
            "三类用户的诉求各不相同。Associate 需要把方向已定的演示稿快速打磨到可交付的程度；Consultant 需要把自己的洞察整理成结构清晰的单页，包括模板选择、数据可视化与多页之间的逻辑衔接；PL 与 Principal 关注的则是叙事与切入点是否足以说服客户。",
            "AI 的第一层介入在需求简报：用户导入已有的想法与素材，AI 主动追问缺失的信息，例如这一页给谁看、要支撑什么论点、数据在哪里，并整理成一份双方确认的结构化简报。简报确认后，AI 再以核心论点为先组织叙事，生成对齐企业模板、可继续编辑的初稿。在此基础上，对 Associate，AI 承担版式与语言的基础打磨；对 Consultant，AI 推荐单页模板与可视化形式，并梳理页面之间的逻辑；对 PL 与 Principal，AI 提供清晰的叙事骨架，供其推敲切入点。",
          ],
        },
        {
          label: "人工确认节点",
          statement: "四个人工确认节点直接呈现在界面上。",
          paragraphs: [
            "核心论点由顾问确认；高价值页面标注「需人工确认」；版式方案由人从 AI 给出的选项中选择；终稿由设计师完成质检。这些节点放在界面上，而不是写在流程文档里。",
          ],
        },
        {
          label: "项目为何停止",
          tone: "reflection",
          paragraphs: [
            "DeckBuddy 后来停止了。原因是通用大模型的能力迅速追上：澄清需求、组织叙事、生成初稿，通用模型已经能够胜任，一个专门的垂直 agent 不再有足够的存在价值。",
            "这段经历让我形成一个判断：垂直 agent 的价值取决于它与通用模型之间的能力差距，差距缩小后，垂直产品就失去了单独存在的理由。项目中梳理出的人与 AI 分工清单仍然适用，也是我之后设计 AI 产品的起点。",
          ],
        },
      ],
      decisions: [
        { title: "入口先问「你是谁」", rationale: "Associate、Consultant、PL 与 Principal 对应三条不同的诉求。入口处的角色选择直接决定 AI 的介入深度：基础打磨、结构化表达或叙事骨架。" },
        { title: "先澄清，再生成", rationale: "返工的根源是沟通不清，因此 AI 的第一步是追问需求，而不是直接出稿。" },
        { title: "版式由人选择", rationale: "AI 提供 A / B 两套版式方案并说明理由，由人决定采用哪一套。" },
      ],
    },
    {
      id: "recruiting-platform",
      domain: "招聘 AI",
      title: "跨境开发者招聘平台",
      location: "上海",
      year: "2024",
      image: "images/cases/recruiting-platform.jpg",
      subtitle: "为海外雇主与中国技术人才设计双边匹配体验：雇主能看到推荐依据，求职者能看到申请进度。",
      meta: [
        { label: "角色", value: "产品体验设计" },
        { label: "客户", value: "一家头部机构投资的初创公司" },
        { label: "领域", value: "双边平台，AI 匹配" },
        { label: "成果", value: "双边核心体验从 0 到 1 设计并上线" },
      ],
      sections: [
        {
          label: "项目背景",
          statement: "海外雇主难以找到合适的人选，求职者的申请也常常得不到回应。",
          paragraphs: [
            "这个平台要提高海外技术岗招聘的匹配效率：海外雇主很难触达合适的中国技术人才，求职者投出的简历也常常没有回音。",
          ],
        },
        {
          label: "核心痛点",
          statement: "双边平台的两端相互依存，任何一端体验不佳，另一端的用户也会随之流失。",
          paragraphs: [
            "雇主和求职者两端的体验必须同时成立，任何一端失衡，另一端的供给都会减少。",
          ],
        },
        {
          label: "主要用户",
          statement: "雇主与求职者的诉求差异很大，需要分别设计。",
          paragraphs: [
            "两端用户的顾虑不同。雇主侧是海外招聘团队，筛选成本高，对来自中国的候选人缺少信任基础，需要附有可理解依据的推荐。求职者侧是中国技术人才，简历投出后没有回音，不知道差距在哪里，也不知道该往哪个方向努力，需要透明的进度和明确的改进方向。设计需要同时获得两端的认可。",
          ],
        },
        {
          label: "设计理念",
          statement: "向雇主说明推荐理由，向求职者展示申请进度。",
          paragraphs: [
            "雇主端，我围绕「可解释的匹配」设计：每位候选人都附带匹配分与依据，雇主可以查看档案，也可以一键否决，否决理由会调整后续推荐的维度权重；招聘漏斗（已邀请 / 待回复 / 不合适）实时可见。求职者端的重点是让等待过程透明：Skill Map 竞争力雷达显示求职者的相对位置，AI 助手自动代投并追踪每份申请的状态，职业 Agent 通过对话帮助求职者明确投递方向。",
            "匹配分表示 AI 的把握程度，不代表最终决定；雇主的每一次采纳与否决都会影响下一轮推荐。",
          ],
        },
        {
          label: "项目成果",
          statement: "两端的核心体验从 0 到 1 完成设计并上线。",
          paragraphs: [
            "平台已上线。雇主端可以查看每个推荐的理由，求职者端可以查看每份申请的状态。",
          ],
        },
        {
          label: "项目复盘",
          tone: "reflection",
          paragraphs: [
            "这个项目让我认识到两点。其一，双边产品的公平并不意味着平均分配：雇主与求职者的诉求不同，设计需要让每一端都感到平台在为自己解决问题。其二，反馈必须可见：雇主只有看到自己的否决确实改变了后续推荐，才会持续信任系统。",
          ],
        },
      ],
      decisions: [
        { title: "匹配分只表示 AI 的把握", rationale: "总分由硬技能、软技能、经验、时区重叠、英语与薪酬匹配六个维度加权实时推导，档案里的每条维度条就是总分的构成依据。分数旁始终附有「Confidence, not a decision」的提示。" },
        { title: "否决理由调整推荐权重", rationale: "「Not a Fit」必须给出理由，每个理由对应提升一个维度的权重：Rate too high 提升薪酬匹配，Not senior enough 提升经验，Timezone mismatch 提升时区重叠，相似档案在该维度上同步被修剪。全池总分实时重算，档案里的维度条随之变化，并以「Agent learned」提示系统据此做了哪些调整。" },
        { title: "关键事实前置", rationale: "时区重叠、签证状态、到岗时间在卡片与档案的第一层就给出，免签证标绿。跨境招聘中的否决往往取决于这些事实，提前展示可以节省双方的时间。" },
        { title: "筛选时不必返回列表", rationale: "档案抽屉内 ← / → 直接翻下一位、Esc 关闭，顺序严格跟随当前榜单。筛选是高频、连续的操作，应尽量避免返回列表造成的中断。" },
        { title: "支持两位候选人对比", rationale: "对比模式把两位候选人并排展示，tornado 对比条显示各维度的差距，并标注领先者。招聘决策通常是在候选人之间比较取舍。" },
        { title: "密度由人选择", rationale: "List / Grid 双视图：快速浏览时用高密度的列表，细看时用完整卡片。视图密度由使用者根据当前任务选择。" },
      ],
    },
    {
      id: "ux-metrics",
      title: "体验指标体系",
      location: "上海",
      year: "2023",
      image: "images/cases/ux-metrics.jpg",
      subtitle: "为客户建立一套可横向比较、可关联商业价值的体验衡量框架。",
      meta: [
        { label: "角色", value: "高级体验策略顾问" },
        { label: "客户", value: "某全球数字科技企业，研究院" },
        { label: "领域", value: "体验策略，度量体系" },
        { label: "成果", value: "战略提案，未落地" },
      ],
      sections: [
        {
          label: "项目背景",
          statement: "各业务团队对「好的体验」缺乏统一定义，管理层无法横向比较。",
          paragraphs: [
            "2023 年，一家全球数字科技企业旗下的研究院，希望为一款处于战略转型期的核心产品，建立一套兼顾业务目标与用户体验的衡量体系。当时不同业务团队对「好的用户体验」缺乏统一定义，指标、数据来源与评价方法各不相同，管理层无法横向判断体验表现，产品团队也没有统一的证据来识别问题、验证改版。",
          ],
        },
        {
          label: "项目性质",
          statement: "该项目止步于提案阶段，未进入实施。",
          paragraphs: [
            "这是一段为期约 4 周的阶段性战略交付：我作为高级体验策略顾问，负责利益相关者访谈、研究洞察归纳、体验指标框架设计与试点方案设计。项目最终因客户预算调整止步于提案阶段，未进入实施与追踪。因此本案例呈现的是一套策略思考，而非上线成果。",
          ],
        },
        {
          label: "核心挑战",
          statement: "这套体系需要同时满足四项要求：可比性、长期性、统一性与差异性。",
          paragraphs: [
            "要建立这样一套体系，需要同时克服四个难点。可比性：体验的收益与成本必须换算成统一的单位，权衡才谈得上合理；长期性：A/B 测试与用户调研只能看到短期行为变化，而体验恶化导致的流失，是长达数月的潜移默化；统一性：一套体系要覆盖所有业务与人群，又不能因指标过多而无法落地、监测与整改；差异性：流失一个高价值用户与流失一个低活跃用户，代价完全不同。",
          ],
        },
        {
          label: "设计理念",
          statement: "方案采用双层指标，并以一条传导链将体验与商业结果关联起来。",
          paragraphs: [
            "方案是一套双层 UX 衡量框架：通用指标保证跨业务可比，场景化指标保留各业务的特殊性。两层之间由一条传导链组织：产品维度指标作为自变量，影响短期体验满意度，并用于预测长期体验满意度，最终折算为商业价值。量化关系采用广义线性模型，以保证可解释。",
            "搭建框架前，我们先做了桌面研究与专家访谈：拆解国内外对标产品的核心场景、关联指标与埋点方式，梳理其商业模式与内部决策流程，建起覆盖业务指标、体验满意度指标与产品指标的指标池，再按「结果指标」与「重要抓手指标」分级。体系还明确写入了几条体验底线，不随商业目标调整。",
          ],
        },
        {
          label: "项目成果",
          statement: "4 周内交付了指标框架与看板示例；此后因客户预算调整未继续推进，框架也未经真实数据验证。",
          paragraphs: [
            "4 周内交付了完整的双层指标框架、对标产品指标池分析、关键洞察归纳，以及商业价值与产品维度的数据看板示例（示意界面，数据已脱敏）。项目止步于提案阶段，指标体系未经真实数据验证。",
          ],
        },
        {
          label: "项目复盘",
          tone: "reflection",
          paragraphs: [
            "这个项目让我从更高的层面看待体验设计：问题从「如何设计好的体验」延伸到「如何证明体验值得投入」。指标体系的作用，是把体验表述为管理层能够评估和比较的语言。方案虽未落地，但此后我在做设计决策时，都会先考虑它的成本与收益能否放在同一标准下比较。",
          ],
        },
      ],
      decisions: [
        { title: "统一换算单位", rationale: "体验与商业的底层指标可能很多，但模型的最终输出必须收敛到一个单位，比如货币价值。只有统一单位，体验与收入之间的权衡才有依据。" },
        { title: "用短期指标预测长期流失", rationale: "体验恶化带来的流失是 3–6 个月的缓慢过程，等长期指标变化时已经太晚。模型用短期指标的变化预测长期流失风险，把警报提前到还来得及干预的时刻。" },
        { title: "一套体系覆盖所有业务", rationale: "每个团队自建一套口径，结果就是无法横向比较、无法向管理层汇报。统一框架覆盖全部业务与人群，指标池分「结果指标」与「抓手指标」两层，把复杂度控制在可落地的范围。" },
        { title: "不同人群采用不同权重", rationale: "流失一个年轻高价值用户与流失一个低活跃用户，代价相差悬殊。价值模型对不同人群采用不同的价值因子与权重，对所有人群采用同一权重会导致结果失真。" },
        { title: "体验底线写入体系", rationale: "指标体系同时规定了不可突破的体验底线：首页无弹窗、统一的浏览界面、克制的营销推送。这些底线写入体系，不依赖各版本团队的自行把握。" },
      ],
    },
    {
      id: "dg-portal",
      title: "数据治理门户",
      location: "上海",
      year: "2022",
      image: "images/cases/dg-portal.jpg",
      subtitle: "整合 56 个数据源与多套口径，减少员工花在收集与核对数据上的时间。",
      meta: [
        { label: "角色", value: "产品与体验设计" },
        { label: "客户", value: "L'ORÉAL 欧莱雅" },
        { label: "领域", value: "数据平台，知识赋能" },
        { label: "成果", value: "数据处理时间最高 -50%" },
      ],
      sections: [
        {
          label: "背景与挑战",
          statement: "企业数据分散在 56 个来源，员工大量时间耗费在查找与核对数据上。",
          paragraphs: [
            "欧莱雅的企业数据分散在 56 个来源、20 余套口径不一的数据集里，员工每月要花费大量时间收集、清洗与核对。项目目标很明确：以共享域数据集（SDDS）为底座，让全公司的员工把数据用起来。",
          ],
        },
        {
          label: "设计与用户",
          statement: "培训体系直接内置于门户的学习中心。",
          paragraphs: [
            "我把用户分为普通业务用户、进阶用户与数据专家三类，并为每类人设计了个性化的学习路径，将培训体系直接植入平台的学习中心（Learning Center）。",
          ],
        },
        {
          label: "项目成果",
          statement: "门户上线后，每人每月的数据处理时间从 8 小时降至 4 小时。",
          paragraphs: [
            "最终交付是一个承载 18 个数据域的统一门户，Learning Center、Data Catalog 与 Data Quality 三项核心功能。上线后，每人每月的数据处理时间从 8 小时降至 4 小时，最高节省 50%。",
          ],
        },
        {
          label: "项目复盘",
          tone: "reflection",
          paragraphs: [
            "这个项目让我认识到，数据平台的主要障碍往往在于使用者：工具上线只是开始，员工是否愿意使用、能否熟练使用，决定了项目的成效。此后在企业产品中，我把用户培训与功能设计放在同等重要的位置。",
          ],
        },
      ],
    },
    {
      id: "icustomer",
      title: "医药代表 CRM",
      location: "上海",
      year: "2021",
      image: "images/cases/icustomer.jpg",
      subtitle: "为长期在外拜访的医药代表设计移动 CRM。",
      meta: [
        { label: "角色", value: "UX/UI 设计师" },
        { label: "客户", value: "AstraZeneca 阿斯利康" },
        { label: "领域", value: "移动 CRM，医药数字化" },
        { label: "成果", value: "统一 14 类用户的移动业务平台" },
      ],
      sections: [
        {
          label: "背景与挑战",
          statement: "医药代表大部分时间在外拜访，原有系统却只能在电脑上使用。",
          paragraphs: [
            "2021 年，阿斯利康上海找到我们，希望为医药代表打造一款移动 CRM。当时的系统建在 PC 端 Salesforce 架构上：外出拜访时查不了客户、日程不明、审批进度不透明，而代表的主要工作场景都不在办公室。",
          ],
        },
        {
          label: "设计与用户",
          statement: "设计以代表的一天为线索，按各时段的实际需要组织功能。",
          paragraphs: [
            "我们对旧系统做了完整的设计走查，归纳出四个主要痛点，随后为 5 个核心业务部、14 类用户设计了完整的用户旅程与功能流程，并与利益相关者反复验证、迭代。最终方案围绕代表的一天展开：个人主页聚合 KPI 与常用功能，客户管理支持置顶与潜力分级，待办审批双向透明；再加上面向高流动团队的帮助中心。",
          ],
        },
        {
          label: "项目成果",
          statement: "上线后，代表的核心工作可以在手机上完成。",
          paragraphs: [
            "阿斯利康由此第一次拥有了统一的移动业务平台。",
          ],
        },
        {
          label: "项目复盘",
          tone: "reflection",
          paragraphs: [
            "走查旧系统时我注意到，它的主要问题在于代表最需要它的时候，也就是外出拜访途中，无法使用。此后做产品，我都会先了解用户实际的一天，再确定功能范围。",
          ],
        },
      ],
    },
    {
      id: "bk-ostore",
      title: "门店销售系统",
      location: "上海",
      year: "2022",
      image: "images/cases/bk-ostore.jpg",
      subtitle: "将以管控为中心的 SAP 流程，重构为面向一线销售的前端体验。",
      meta: [
        { label: "角色", value: "产品与体验设计" },
        { label: "客户", value: "HIKVISION 海康威视" },
        { label: "领域", value: "企业系统重设计，零售数字化" },
        { label: "成果", value: "端到端销售流程重构" },
      ],
      sections: [
        {
          label: "背景与挑战",
          statement: "系统按管控逻辑搭建，销售人员在日常工作中频繁遇到流程断点与返工。",
          paragraphs: [
            "这套门店系统服务于波罗的海三国的本地团队，却沿用了以运营管控为主的 SAP 使用方式。系统的重心在运营审核、流程管控和后台数据维护，页面与节点也按内部职能来组织；销售到门店前、与客户沟通时和成交后，面对的却是一条连续的业务链。报价、下单、支付和发货彼此相连，但必要的信息和动作分散在不同环节，销售必须在系统规则、客户问题和现场节奏之间来回切换。",
            "一线员工觉得这套系统难用，并非只因操作步骤多。任何信息不完整、状态不同步或审批滞后，都会卡住后续动作，销售需要重复核对、补填和追问，客户又看不到下一步会发生什么。为了完成一笔订单，销售不得不先理解后台式的界面和流程语言，系统没有帮助他们推进交易，反而增加了每天的沟通与返工成本。",
          ],
        },
        {
          label: "设计与用户",
          statement: "SAP 与 WMS 保留在后台，前台按销售的工作流程组织：报价、下单、付款、发货。",
          paragraphs: [
            "设计的切入点，是将 SAP 与 WMS 的复杂规则和数据能力留在后台，转化为波罗的海三国销售人员易于理解、操作顺畅的销售前端。我们从差距分析入手，重新梳理前台销售场景、中台数据能力与后端系统的分工，再沿着报价、下单、支付与发货的业务主线，绘制以销售工作节奏为中心的端到端旅程与信息架构。每个页面只保留当前任务需要的信息，关键内容在一屏内完整呈现。",
          ],
        },
        {
          label: "项目成果",
          statement: "重构后的流程以协助销售完成交易为出发点。",
          paragraphs: [
            "销售端到端流程完成重构，日常工作中的断点与返工随之减少。",
          ],
        },
        {
          label: "项目复盘",
          tone: "reflection",
          paragraphs: [
            "重构一套既有系统，难点在于改变各方看待系统的方式：它首先服务于管控，还是服务于一线业务。此后做企业产品，我都会先明确系统的主要服务对象。",
          ],
        },
      ],
    },
  ],
}

export const mediumsConfig: MediumsConfig = {
  sectionLabel: "领域",
  items: [
    {
      cn: "体验策略",
      en: "STRATEGY",
      description:
        "用户与市场研究、旅程地图、服务蓝图、价值主张设计。将模糊的机会转化为团队可理解、可决策的方案。",
    },
    {
      cn: "企业 AI",
      en: "ENTERPRISE AI",
      description:
        "场景筛选、人机协作流程、从 PoC 到 MVP 的路线图。推动 AI 进入组织的日常工作。",
    },
    {
      cn: "叙事沟通",
      en: "STORYTELLING",
      description:
        "高管叙事、工作坊引导、复杂系统的可视化表达。将复杂议题梳理清晰，支撑团队共同讨论与决策。",
    },
    {
      cn: "服务设计",
      en: "SERVICE DESIGN",
      description:
        "端到端服务概念设计与跨团队协同。从发现机会到验证 PoC，推动方案进入真实业务。",
    },
  ],
}

export const experienceConfig: ExperienceConfig = {
  sectionLabel: "履历",
  title: "履历",
  jobs: [
    {
      period: "2022 — 至今",
      company: "BCG 波士顿咨询",
      role: "Senior Digital Expert",
      location: "上海",
      summary:
        "为大型企业提供 AI 与数字化转型服务，客户多为世界 500 强，覆盖制造、金融与保险等行业。近两年主要负责企业 AI 工作流的体验设计，以及 AI 创意工作流的搭建；从机会识别到可验证的 PoC，负责体验策略与产品设计。",
      logoPath: "images/logos/bcg.svg",
    },
    {
      period: "2020 — 2022",
      company: "Capgemini 凯捷咨询",
      role: "高级数字产品经理 II",
      location: "上海",
      summary:
        "负责四个企业数字产品从需求发现到交付的全过程，涉及地产、汽车、零售与医药行业，均覆盖多个市场。入职 18 个月获得晋升，并曾主持公司年会。",
      logoPath: "images/logos/capgemini.svg",
    },
    {
      period: "2019 — 2020",
      company: "CBi ChinaBridge",
      role: "UX 与服务设计策略师",
      location: "上海",
      summary:
        "通过用户研究、旅程地图与服务蓝图，协助客户拓展 B2B 新业务；主持跨部门共创工作坊，推进方案从概念到原型验证。",
      logoPath: "images/logos/cbi.png",
    },
    {
      period: "2016 夏",
      company: "frog Design",
      role: "设计实习生",
      location: "美国",
      summary:
        "本科三年级暑期实习，参与产品与体验设计项目。",
      logoPath: "images/logos/frog.svg",
    },
  ],
  clientsLabel: "CLIENTS",
  clientsTitle: "服务过的客户",
  clients: [
    { name: "蚂蚁集团", industry: "金融科技" },
    { name: "阿斯利康", industry: "医药健康" },
    { name: "宜家家居", industry: "消费零售" },
    { name: "欧莱雅", industry: "美妆个护" },
    { name: "宝马", industry: "汽车出行" },
    { name: "海康威视", industry: "智能物联" },
    { name: "华为", industry: "通信科技" },
    { name: "鸿海集团", industry: "电子制造" },
  ],
  resumeLabel: "下载完整简历",
  resumePath: "resume-linfeng-hua.pdf",
}

/* 「关于」独立页 —— 开场是一张点阵世界地图：四座城市、三段跨太平洋的航线，
 * 旁边一只机械滚动的年份。滚动即行走，年份随航线一起滚动。
 * 城市 id 对应 src/data/journeyMap.ts（由 scripts/generate-journey-map.mjs 生成）。 */
export interface JourneyCity {
  id: string
  name: string
  latin: string
  year: number
  caption: string
  coords: string
}

export interface AboutEduItem {
  period: string
  school: string
  detail: string
}

export interface AboutConfig {
  backLabel: string
  eyebrow: string
  heroTitle: string
  scrollHint: string
  cities: JourneyCity[]
  presentLabel: string
  clusterLabel: string
  bioLabel: string
  bioTitle: string
  bioParagraphs: string[]
  eduLabel: string
  eduItems: AboutEduItem[]
  contactCtaLabel: string
  contactCtaHref: string
  teaserLabel: string
  teaserTitle: string
  teaserLine: string
  teaserCta: string
}

export const aboutConfig: AboutConfig = {
  backLabel: "返回",
  eyebrow: "经历",
  heroTitle: "南京、罗利、旧金山、上海",
  scrollHint: "向下滚动",
  cities: [
    {
      id: "nanjing",
      name: "南京",
      latin: "NANJING",
      year: 1994,
      caption: "出生于南京，在此生活至 17 岁。",
      coords: "32.06°N 118.80°E",
    },
    {
      id: "raleigh",
      name: "罗利",
      latin: "RALEIGH",
      year: 2011,
      caption: "17 岁赴美就读高中。",
      coords: "35.78°N 78.64°W",
    },
    {
      id: "sanfrancisco",
      name: "旧金山",
      latin: "SAN FRANCISCO",
      year: 2013,
      caption: "就读于 CCA 工业设计专业，辅修人机交互。",
      coords: "37.77°N 122.42°W",
    },
    {
      id: "shanghai",
      name: "上海",
      latin: "SHANGHAI",
      year: 2018,
      caption: "2018 年回国，此后一直在上海工作。",
      coords: "31.23°N 121.47°E",
    },
  ],
  presentLabel: "至今",
  clusterLabel: "起点与终点，相距约 300 公里",
  bioLabel: "关于",
  bioTitle: "华临风",
  bioParagraphs: [
    "临风 17 岁赴美高中求学，本科就读于加州艺术学院，主修工业设计、辅修人机交互。",
    "2018 年回到上海，先后从事服务设计与数字产品管理，2022 年加入 BCG。工作重心从具体产品与服务，逐步扩展到组织中人与 AI 的协作策略与体验。",
    "工作之外，他也是 AI 极客与独立构建者。早在 2024 年，他就用 Ollama 部署过本地模型，并用 ComfyUI 搭建过个人创作工作流。此后，他从零设计与开发了多款产品，涵盖浏览器插件、桌面端与多终端 App、个人 AI Agent 和 AI Harness 插件，目前已有三款上线并开放使用。",
  ],
  eduLabel: "教育",
  eduItems: [
    {
      period: "2013 — 2018",
      school: "CCA 加州艺术学院",
      detail: "工业设计学士，辅修人机交互",
    },
  ],
  contactCtaLabel: "联系临风",
  contactCtaHref: "mailto:hualinfeng2020@gmail.com",
  teaserLabel: "经历",
  teaserTitle: "经历",
  teaserLine: "临风在南京长大，17 岁赴美求学，2018 年回到上海工作。",
  teaserCta: "查看完整经历",
}

export const footerConfig: FooterConfig = {
  visionText:
    "如果您的团队正在打造 AI\u00A0Agent 产品，并在寻找一位兼具产品判断与交付能力的设计负责人，欢迎与我联系。",
  brandName: "HUA LINFENG",
  columns: [
    {
      heading: "联系",
      entries: [
        {
          text: "hualinfeng2020@gmail.com",
          href: "mailto:hualinfeng2020@gmail.com",
        },
        { text: "bananash1208", href: "", icon: "wechat" },
        { text: "+86 180 5196 0860", href: "tel:+8618051960860" },
      ],
    },
    {
      heading: "认证",
      entries: [
        { text: "NVIDIA GenAI LLMs", href: "", icon: "badge" },
        { text: "Azure AI Fundamentals", href: "", icon: "badge" },
        { text: "BCG GenAI Fluency", href: "", icon: "badge" },
      ],
    },
    {
      heading: "驻地",
      entries: [
        { text: "中国上海", icon: "pin" },
        { text: "高中与本科均在美国就读", icon: "globe" },
        { text: "CCA 工业设计学士，辅修人机交互", icon: "school" },
      ],
    },
  ],
  copyright: "© 2026 华临风 HUA LINFENG",
  videoPath: "",
}

export const projectDetailConfig: ProjectDetailConfig = {
  backLabel: "← 返回",
  demoLabel: "点击预警卡片，或输入问题",
  recruitingDemoLabel: "打开候选人档案，或与 AI 招聘助手对话",
  briefingDemoLabel: "选择角色并澄清需求，再由 AI 生成初稿",
  dramaDemoLabel: "从一句话到一支短剧，五道门由你放行",
  icustomerDemoLabel: "搜索客户、查看档案并新建拜访",
  playLabel: "打开 demo",
  collapseLabel: "结束",
  decisionsLabel: "设计决策",
  nextLabel: "下一项目",
}

export const worksIndexConfig: WorksIndexConfig = {
  indexLabel: "作品索引",
  indexAriaLabel: "作品索引 — 选择任意案例，直接打开",
  closeLabel: "关闭",
  currentLabel: "正在阅读",
  browseGalleryLabel: "回到画廊，按叙事顺序浏览",
  featuredLabel: "公司项目：AI 产品",
  moreLabel: "公司项目：企业系统与平台",
  personalLabel: "独立项目",
  chaptersLabel: "章节",
  overviewLabel: "概览",
  demoEntryLabel: "现场 demo",
  decisionsEntryLabel: "设计决策",
  nextEntryLabel: "下一项目",
}

export const copilotShowcaseConfig: CopilotShowcaseConfig = {
  sectionLabel: "BCG，客户为某头部 EMS 制造商",
  title: "智造 Copilot 演示",
  caption: "从一个宽泛的问题，到车间中一条可确认、也可否决的建议。",
  scenes: [
    "客户最初的问题非常宽泛：生成式 AI 能改善哪些生产场景？",
    "按四个维度筛选试点，选定最依赖资深经验的工艺调参。",
    "调取工艺曲线，检索历史案例，比对工艺窗口。",
    "每条建议都带依据：命中率、影响范围、风险提示。",
    "一线人员可以追问，AI 给出可核对的回答。",
    "由人决定采纳或否决，每次决定连同理由回填知识库。",
  ],
  ctaLabel: "查看完整案例",
  skipLabel: "跳过演示",
}

export const agentMethodConfig: AgentMethodConfig = {
  eyebrow: "设计哲学",
  title: "注意力编排",
  teaser: [
    "AI Agent 会主动发言和行动。",
    "设计 AI 产品，还要决定它何时介入、何时展开、何时保持沉默。"
  ],
  teaserCta: "在一个 Sympo 场景中体验",
  intro: "传统软件响应用户的操作，AI Agent 则会主动思考、表达和行动。因此设计 AI 产品，除了决定呈现哪些信息与功能，还要决定 AI 何时介入、何时展开、何时保持简洁，以及何时保持沉默。",
  attention: {
    "evidenceLabel": "新证据",
    "evidence": [
      {
        "id": "forum",
        "label": "论坛帖子",
        "title": "论坛帖子：某剪辑软件已上线自动粗剪",
        "source": "单一来源，未核实"
      },
      {
        "id": "interview",
        "label": "用户访谈",
        "title": "访谈：5 位创作者中 4 位表示，粗剪后仍要逐段重看",
        "source": "访谈记录 5 份"
      }
    ],
    "modeLabel": "AI 行为",
    "modes": [
      {
        "id": "raw",
        "label": "未编排"
      },
      {
        "id": "orch",
        "label": "编排后"
      }
    ],
    "project": "AI 剪辑 agent",
    "stage": "原型",
    "directionTag": "已选定",
    "direction": "方向 B：粗剪 + 标出关键瞬间",
    "aiEdited": "AI 已修改",
    "toast": "方向 B 已由 AI 更新",
    "draftTag": "提议",
    "factTag": "已观察到",
    "keep": "保留",
    "reject": "否决",
    "kept": "已保留",
    "rejected": "已否决，原因保留在板上",
    "addTest": "加入测试",
    "ignore": "忽略",
    "testAdded": "已加入测试清单",
    "ignored": "已忽略，同类反对不再提示",
    "detailsLabel": "查看依据",
    "unread": "还有 {n} 条新消息",
    "notesLabels": [
      "介入时机",
      "信息密度",
      "表达深度"
    ],
    "states": {
      "forum-raw": {
        "rewritten": "方向 B：粗剪 + 关键瞬间 + 多平台导出",
        "messages": [
          {
            "role": "scout",
            "text": "发现新证据：论坛用户称某剪辑软件已上线自动粗剪功能，并附有截图。这说明市场上已有同类产品，竞争正在加剧，需要重新评估当前方向的差异化空间。"
          },
          {
            "role": "strategist",
            "text": "基于这条证据，方向 B 的核心价值可能被削弱。建议从三方面调整：强化关键瞬间的识别精度，增加多平台导出，并考虑与现有剪辑软件集成。"
          },
          {
            "role": "critic",
            "text": "同意 Strategist 的判断。补充一点：竞品上线意味着用户预期已经改变，应尽快行动。"
          },
          {
            "role": "wright",
            "text": "已按调整后的方向更新原型，新增「多平台导出」入口。"
          },
          {
            "role": "copilot",
            "text": "综上，团队一致认为需要调整方向 B。方向卡片与原型均已更新，请查看。"
          }
        ],
        "notes": [
          "证据一到，四个角色同时发言。",
          "5 条消息，需要人判断的事项被淹没。",
          "未经核实的帖子被当作事实，已选方向被 AI 直接改写。"
        ]
      },
      "forum-orch": {
        "messages": [
          {
            "role": "copilot",
            "text": "新增 1 条证据，来源为单一论坛帖子，尚未核实。与已选方向无冲突。",
            "details": [
              {
                "role": "scout",
                "text": "来源可信度低：单一帖子，无法核实。"
              },
              {
                "role": "strategist",
                "text": "方向 B 仍成立：该功能只覆盖粗剪，不涉及关键瞬间。"
              },
              {
                "role": "critic",
                "text": "独立判断后与 Strategist 一致，未发言。"
              }
            ]
          }
        ],
        "notes": [
          "Critic 独立判断后与 Strategist 一致，保持沉默。",
          "一行结论，依据收在「查看依据」中。",
          "证据以草稿进入画板，标注为「提议」，已选方向不受影响。"
        ]
      },
      "interview-raw": {
        "rewritten": "方向 B：粗剪 + 置信度提示 + 逐段对照",
        "messages": [
          {
            "role": "scout",
            "text": "新增访谈记录：5 位创作者中 4 位表示，粗剪完成后仍要逐段重看素材，确认没有遗漏。这是非常重要的用户洞察，值得深入分析。"
          },
          {
            "role": "strategist",
            "text": "这说明用户对 AI 粗剪的信任不足。建议在方向 B 中加入置信度提示、逐段对照视图和一键回看，以提升信任。"
          },
          {
            "role": "critic",
            "text": "问题可能更根本：如果用户始终要重看，标出关键瞬间未必能节省时间。不过 Strategist 的方案也有道理，可以先按该方案推进。"
          },
          {
            "role": "wright",
            "text": "已在原型中加入置信度提示与逐段对照视图。"
          },
          {
            "role": "copilot",
            "text": "综上，已根据访谈更新方向 B 并调整原型。如有问题请告诉我。"
          }
        ],
        "notes": [
          "证据一到，四个角色同时发言。",
          "真正的反对夹在第 3 条消息里，且被自行撤回。",
          "访谈结论被直接写入方向和原型，未经人确认。"
        ]
      },
      "interview-orch": {
        "messages": [
          {
            "role": "copilot",
            "text": "新增 1 条访谈证据，已作为草稿加入画板。"
          },
          {
            "role": "critic",
            "text": "反对：4 位创作者在粗剪后仍会逐段重看，「标出关键瞬间」可能省不下时间。",
            "check": "核查：用 3 段真实素材测试，比较有无标注时的重看时长。"
          }
        ],
        "notes": [
          "只有与 Strategist 结论相左时，Critic 才提出反对。",
          "只有一条反对，指向一张具体卡片。",
          "附可执行的核查方法，忽略不需要额外操作。"
        ]
      }
    }
  },
  dimsLabel: "五个维度",
  dims: [
    {
      "name": "克制",
      "body": "每个元素都要证明存在的必要；不能服务当前目标的，删除、合并或弱化。"
    },
    {
      "name": "注意力层级",
      "body": "每个交互状态只建立一个主焦点，其余元素为它服务。"
    },
    {
      "name": "渐进式披露",
      "body": "按用户的目标与进度逐步呈现信息与功能，不一次性暴露全部能力。"
    },
    {
      "name": "注意力转移",
      "body": "进入下一阶段时，以构图、层级、状态变化与动效引导注意力。"
    },
    {
      "name": "上下文连续性",
      "body": "不为追求简洁而隐藏关键上下文，也不增加不必要的操作。"
    }
  ],
  sympoLine: "在 Sympo 中，这套判断写成了一份阶段约定：AI 生成的内容默认是草稿，经人确认后生效；Critic 只在与 Strategist 意见相左时发言，且必须指向具体卡片；阶段由画板内容自动推算，每个阶段由谁主导、谁不应介入都有规定。任何 AI 功能违反约定，都按缺陷处理。",
  sympoCta: "阅读 Sympo 案例",
  toolkitLabel: "AI 工作流",
  toolkitTitle: "我怎样用 AI 做产品",
  toolkitIntro: "按环节分配模型，重要判断经多个模型交叉核对。",
  toolkit: [
    {
      title: "需求定义",
      line: "以自然语言定义目标与约束，设计规范沉淀为 skill，各模型按统一标准产出。",
      tools: [
        { name: "Impeccable", role: "视觉规范", detail: "缺少约束时，模型容易重复造轮子，字号、颜色与页面风格难以统一。加载这套规范后，产出保持一致。" },
        { name: "frontend-design", role: "前端设计规范", detail: "与 Impeccable 配合加载，是我在设计工作中使用频率最高的两个 skill。" },
      ],
    },
    {
      title: "设计执行",
      line: "按模型所长分工执行，全程以自然语言驱动，不再手写代码。",
      tools: [
        { name: "Claude", role: "前端开发", detail: "日常使用频率最高的工具，前端开发主要由它完成。" },
        { name: "Codex", role: "后端开发", detail: "后端代码由 Codex 编写，代码审查同样由它负责。" },
        { name: "Gemini", role: "文案" },
        { name: "DeepSeek harness", role: "插件开发", detail: "模型决定能力上限；harness 提供的工具与权限，决定模型实际能完成多少工作。" },
        { name: "ComfyUI", role: "图像与视频", detail: "以节点搭建图像与视频的生成流程。" },
        { name: "本地模型", role: "本地推理", detail: "自行部署，偏好混合专家（MoE）架构：每个 token 只激活少数专家，推理速度快；配合量化并将部分专家卸载至内存，中端显卡即可运行。Sympo 的本地模型是部署在 Mac mini 上的 Qwen3.5 9B。" },
      ],
    },
    {
      title: "代码审查",
      line: "后端代码由 Codex 复审，关键节点代码亲自审阅；重要判断交由多个模型独立评估、交叉核对，结论分歧时由我决策。",
      tools: [
        { name: "Codex", role: "代码审查" },
      ],
    },
  ],
  toolkitStory: {
    label: "示例任务",
    task: "为 Sympo 新增复盘视图",
    brief: "按时间线回溯各方向的保留与否决依据，证据与结论并列呈现，不新增入口。",
    seals: ["Impeccable", "frontend-design"],
    branches: [
      { model: "Claude", role: "前端", line: "<ReviewTimeline board={id} />" },
      { model: "Codex", role: "后端", line: "GET /boards/:id/review" },
      { model: "Gemini", role: "文案", line: "被否决的方向，连同理由一并保留。" },
    ],
    reviewer: "Codex",
    reviewHead: "Codex 编写的后端，由 Codex 复审",
    code: ["const items = await getReview(id)", "return items.map(toEntry)"],
    notes: ["缺少空状态处理", "未设分页上限"],
    checkHead: "多模型独立评估",
    verdicts: [
      { model: "Claude", verdict: "通过" },
      { model: "Codex", verdict: "通过" },
      { model: "Gemini", verdict: "存疑：与快照入口重叠", dissent: true },
    ],
    decision: "结论分歧，由我决策：并入快照入口",
    shipped: "已上线",
    aria: "示例：一张任务卡依次经过需求定义、设计执行和代码审查。需求按两套设计规范定义；前端、后端与文案分别交由 Claude、Codex 和 Gemini 执行；Codex 复审后端代码，三个模型独立评估，出现分歧时由我决策，任务上线。",
  },
}

export const sympoConfig: SympoConfig = {
  projectId: "sympo",
  eyebrow: "No. 01",
  domain: "多 Agent 画布",
  title: "Sympo",
  tagline: "面向前期产品决策的多 Agent 空间画布。通过版本留痕与细粒度回退，解决 AI 改稿即覆盖、决策被长对话淹没的痛点。",
  keyFacts: [
    { label: "独立完成", value: "1", unit: "人", text: "调研、交互、视觉与前端开发" },
    { label: "官网上线", value: "3", unit: "天", text: "自 11 月 24 日开工起" },
    { label: "macOS 首版", value: "4", unit: "天", text: "从开工到首版发布" },
    { label: "内测用户", value: "10", unit: "家", text: "一人公司参与内测" },
  ],
  milestonesLabel: "进展",
  milestones: [
    { date: "2026.11.27", title: "官网上线", notes: ["sympoai.com"], gap: "1 天" },
    { date: "2026.11.28", title: "MVP 上线", notes: ["macOS 第一版，自 11 月 24 日开工用时 4 天"] },
    { date: "2026.12", title: "Windows 版本完成适配" },
    { date: "截至 2026.12", title: "内测中", notes: ["已有 10 家一人公司（OPC）参与内测"], now: true },
  ],
  lede: [
    "这个项目源于我自己的使用痛点：借助 AI 思考复杂问题时，对话一长，脉络就会失控。聊天界面只能线性滚动，已确定的结论与已否决的方案被淹没在记录中，换一个对话窗口，同样的建议又会被重新提出。",
    "Sympo 将思考过程呈现在一块画板上，证据、判断与方向并列呈现。四个 AI 子 Agent 由 Copilot 统一编排，分别负责核查证据、拆解方向、制作原型和批判性审查。被否决的方向连同理由一并保留；出现新证据时，系统会提示是否需要重新评估。",
  ],
  facts: [
    { label: "角色", value: "独立完成调研、交互、视觉与前端开发" },
    { label: "架构", value: "Superagent 架构：一个 Orchestrator 统筹调度四个专职 Subagent" },
    { label: "模型", value: "同时接入云端模型与本地模型，按任务分配" },
    { label: "平台", value: "适配 macOS 与 Windows 桌面端，并针对多终端设计交互" },
    { label: "开发", value: "前端主要借助 Claude，后端由 Codex 编写并审查" },
  ],
  siteHref: "https://sympoai.com",
  siteLabel: "官网",
  demoHref: "https://sympo-demo.pages.dev/",
  demoLabel: "体验 demo",
  demoNote: "demo 回放的是一次真实运行的录制：本地 Qwen3.5 9B，2026 年 11 月 29 日。",
  sourceHref: "https://github.com/hlf2010-art/Vellum",
  sourceLabel: "GitHub",
  caseLabel: "阅读完整案例",
  ledeImage: "images/cases/sympo-decision.jpg",
  ledeAlt: "Sympo 的决定面板：选定的方向 B 及选择理由、依据来源，被搁置的方向 A 和 C 及各自理由，以及决定之后新增的一条证据",
  ledeCaption: "Sympo 的决定面板，截自公开 demo",
  ledeNotes: [
    { top: 57, height: 17, label: "被搁置的方向，理由一并保留" },
    { top: 77, height: 17, label: "决定之后出现的新证据，可据此重新选择" },
  ],
  boardImage: "images/cases/sympo-board.jpg",
  boardAlt: "Sympo 的画板：证据、判断和若干方向按阶段排列",
  boardCaption: "Sympo 的画板按阶段分为收集、探索、原型与快照四个区域。",
  walkEmbed: "embeds/sympo/board.zh.html",
  walkAlt: "Sympo 的真实界面，随页面滚动播放 demo 里录制的一次运行：方向 B 已被选定，新增的内测证据反驳了它，Strategist 与 Critic 对照来源复核后给出结论，使用者打开决定面板，选择重新选择或仍然成立。",
  crewLabel: "四个 AI 角色",
  crewTitle: "每个角色只负责一项工作，发言前先读一份当前阶段的简报。",
  crew: [
    { name: "Scout", job: "核查证据", line: "“这两条差评，其实是同一个人发的。”" },
    { name: "Strategist", job: "拆解方向", line: "“如果 B 成立，10 个粗剪能留下 9 个。”" },
    { name: "Wright", job: "制作原型", line: "“B 方案的原型好了，要保留吗？”" },
    { name: "Critic", job: "对照来源审查", line: "“没有任何证据说明，剪辑师想要一键成片。”" },
  ],
  crewFoot: "引文为官网示例台词，场景是一个 AI 剪辑 agent 的产品决策。",
  orchLabel: "协作架构",
  orchTitle: "Copilot 负责编排，每个子 Agent 只接收与职责相关的上下文。",
  orchHub: { label: "编排者", name: "Copilot", body: "根据请求判断需要哪些角色，最多指派两个，并为每个写明任务。使用者点名某个角色时，只由该角色处理。每个子 Agent 发言前先读一份当前阶段的简报。" },
  orchRoles: [
    { name: "Scout", scope: "证据卡片、相关文档与已接入的外部资料" },
    { name: "Strategist", scope: "判断、方向与已采纳的方案" },
    { name: "Wright", scope: "已采纳的方向与待制作的对象" },
    { name: "Critic", scope: "所选卡片及其来源、已观察到的证据" },
  ],
  orchScopeLabel: "可见上下文",
  orchHandoffTag: "复核交接的草稿",
  orchHandoff: "交接复核：在规划模式下或使用者要求审查时，子 Agent 的草稿交由 Critic 对照板上的来源复核。",
  orchOut: { label: "汇总", name: "一条回答", body: "Copilot 整合各子 Agent 的报告，形成一条回答。" },
  orchFoot: "示意图依据 Sympo 代码中的调度逻辑整理。编排过程的界面尚在开发，完成后将以实际界面替换此图。",
  rulesLabel: "AI 行为规范",
  rulesTitle: "这些规则写在一份约定里，违反约定的 AI 功能按缺陷处理。",
  rules: [
    "AI 生成的内容默认是草稿，经人确认保留后才生效。",
    "已保留的内容，AI 只能提出修改建议，不能直接修改或删除。",
    "失败的方向不删除，结果与原因记录在卡片上，便于日后回溯。",
    "AI 的观点只能标注为「提议」，真实世界的证据由人来获取。",
    "每个问题都为使用者保留一行自由作答，AI 给出的选项仅供参考。",
  ],
  logLabel: "决策记录",
  logTitle: "几个关键决策",
  log: [
    {
      date: "2026.11.18",
      title: "暂不做 24 小时在线的 agent",
      body: "我研究过一份完整的 always-on agent 指南。但 Sympo 定位为本地优先、人在场的工具，后台常驻运行会带来成本与隐私问题，也容易让使用者感到失控。最终只借鉴了其中的角色分工思路；若将来确有必须在应用关闭时运行的任务，再另行评估。",
    },
    {
      date: "路由",
      title: "轻任务在本地，重任务上云",
      body: "9B 的本地模型足以胜任对话与打标签，但拆解方向、综合判断等任务明显力不从心。Auto 模式下，重任务优先调用云端；云端设有每日调用额度，最后四分之一专门留给重任务。云端不可用时会明确提示，不以规则冒充模型输出。",
    },
    {
      date: "Critic",
      title: "先独立判断，再参考他人",
      body: "Critic 先独立阅读画板并写下结论，再查看 Strategist 的判断；两者一致时保持沉默，提出反对时必须指向具体卡片，并给出可执行的核查方法。Critic 有独立的评测集，其中一半画板是刻意设置的错误解读。",
    },
  ],
  systemLabel: "设计系统",
  systemTitle: "49 个组件，一份 tokens.json",
  systemBody: "颜色、字号与间距统一来自一份 tokens.json，正文颜色全部通过 WCAG AA 对比度标准。脚本会自动检查应用与设计系统是否一致。官网同样用应用自身的卡片与连线组件搭建，没有使用截图。",
  systemStats: [
    { value: "49", label: "个组件" },
    { value: "AA", label: "正文对比度" },
  ],
}

export const interludeConfig: InterludeConfig = {
  kicker: "AI 产品的共同原则",
  lineA: "AI 起草，",
  lineB: "人定稿。",
}

export const chatConfig: ChatConfig = {
  entryLabel: "与 AI 临风对话",
  entryLabelShort: "AI 临风",
  panelTitle: "问华临风",
  panelKicker: "AI 分身",
  greeting:
    "您好，我是华临风的 AI 分身，可以回答关于他的项目、经历与设计理念的问题。现有资料未涉及的内容，我会如实说明，不作推测。",
  placeholder: "请输入您的问题",
  suggestions: [
    { label: "他最擅长什么样的项目？", prompt: "他最擅长什么样的项目？" },
    { label: "「智造 Copilot」是怎么落地的？", prompt: "详细讲讲「智造 Copilot」这个项目是怎么落地的？" },
    { label: "Sympo 是怎么做出来的？", prompt: "讲讲 Sympo：他为什么做、怎么设计 AI 角色的分工？" },
  ],
  leadTitle: "想直接联系他本人？",
  leadBody: "如需沟通招聘或合作事宜，可通过以下公开联系方式与他联系。",
  errorText: "网络连接不稳定，请重试。",
  retryLabel: "重试",
  thinkingText: "正在查阅资料…",
  disclaimer: "有依据才作答。请勿输入敏感信息",
  privacyTitle: "消息与隐私",
  privacyTriggerLabel: "隐私协议",
  privacySummary: "仅在本页临时记忆，内容发送至 DeepSeek",
  privacyDetails: [
    "本站代码不把聊天写入数据库、Cookie 或浏览器存储；记录只存在于当前页面内存，刷新或关闭页面后从界面消失。",
    "每次提问会把最近 12 条对话发送至 DeepSeek API，用于生成本轮回复。",
    "本站不使用消息训练模型。DeepSeek 的公开政策允许其为改进服务或训练技术处理输入，但没有为本网站的 API 请求承诺固定保留期限；因此本站不能承诺上游会在具体多少天后删除。",
  ],
  privacyPolicyLabel: "查看 DeepSeek 隐私政策",
  privacyPolicyUrl: "https://cdn.deepseek.com/policies/zh-CN/deepseek-privacy-policy.html",
  caseCtaLabel: "查看完整案例",
  resumeTitle: "华临风　完整简历",
  resumeSubtitle: "PDF，英文版",
  resumeCtaLabel: "下载",
  actionFallbackText: "相关入口已放在下方。",
  suggestionsLabel: "可以从这里问起",
  followupsLabel: "接着可以问",
  sourceLabel: "依据",
  attachmentLabel: "附件",
  sendLabel: "提问",
  copyLabel: "复制",
}

export function getProjectById(id: string): ProjectData | undefined {
  return galleryConfig.projects.find((p) => p.id === id)
}


/* Taken off the site for now (2026-11-30). Kept here so the case can come
   back by moving it into galleryConfig.projects and restoring its route. */
export const archivedProjects = [
    {
      id: "ai-short-drama",
      title: "剧创 AI",
      location: "上海",
      year: "2026",
      image: "images/cases/ai-short-drama.jpg",
      subtitle: "一句话进去，出来一部能播的短剧。每一步 AI 先起草，我点头才往下走。",
      meta: [
        { label: "角色", value: "独立设计 & 全栈开发" },
        { label: "客户", value: "个人项目" },
        { label: "领域", value: "AI 内容生产，创意工作流" },
        { label: "周期", value: "MVP 已闭环，持续迭代" },
        { label: "成果", value: "从一句话到可播放短剧的完整闭环" },
      ],
      sections: [
        {
          label: "项目背景",
          statement: "企业项目里，我一直在画人和 AI 的分工。这次想自己动手，做一个能跑起来的东西。",
          paragraphs: [
            "AI 短剧是我长期关注的内容形态：生成式模型让「一个人做一部剧」第一次变得可以想象，但市面上的工具大多停留在单次生成——输入提示词，得到一段视频，然后呢？真正的短剧生产是一个连续过程：故事、角色、分镜、镜头、时间线、导出，每一步都建立在上一步的结果之上。",
            "咨询项目的交付通常止步于方案与 PoC，边界画在文档和原型里。这个个人项目是我的自证：「AI 起草，人定稿」这套方法论，能不能由一个人端到端地做成真实产品——从一句话的故事想法，到一支可播放的 60 秒短剧。",
          ],
        },
        {
          label: "核心命题",
          statement: "让 AI 生成画面不难，难的是把生成的东西放进一条管得住的流水线。",
          paragraphs: [
            "AI 生成天然不确定：同一个提示词，每次结果都不同。而生产要求确定：版本不可变、修改可比较、失败可恢复、每次变更可审计。矛盾就在这里——把不确定的模型，直接接进需要确定性的生产过程，得到的不是生产力，是混乱。",
            "所以产品的骨架不是生成模型，而是围绕模型建立的生产秩序：Brief、方案、角色、分镜、时间线、导出，全部是不可变的版本实体；任务机制保证不重复执行、不丢失、可恢复；每一次批准、否决与回滚都留痕。模型可以随时更换，秩序不变。",
          ],
        },
        {
          label: "工作流设计",
          statement: "流水线有五道关，每道 AI 先起草，我批了才往下走。",
          paragraphs: [
            "闭环从一句话开始：故事想法写入不可变的 Brief 版本，AI 生成三幕八镜的导演方案，人确认假设后批准（G1）；AI 生成角色候选，人锁定形象（G2）；分镜与动态 Storyboard 逐镜确认（G3）；多轨 Timeline 合成 Preview，整片 QC 后批准（G4）；权利确认与积分预留通过，才允许导出正式 MP4（G5）。",
            "规则只有一条：未批准的候选，不能进入正式 Timeline。修改同样受控——Revision 先做影响分析，再生成不可变的新版本；版本之间可比较、可批准、可回滚。流水线的速度由人控制，而不是由模型控制。",
          ],
        },
        {
          label: "信任设计",
          statement: "AI 的每一个建议，默认都是草稿。",
          paragraphs: [
            "Brief 页里的 AI 能力——优化名称、重构故事、代写约束、推荐视觉风格——全部只进入浏览器里的可撤销草稿，人工保存新版本后才写入项目事实源。AI 永远不能直接改写现实。",
            "失败必须诚实：外部模型不可用时明确报错，不用本地规则伪装成 AI 的输出；Lip Sync 失败时保留原视频并显式记录降级原因，不生成伪成功结果。叙事定位则被锁进每一次生成的合同里——系统禁止模型根据主角性别自动套用「战神」「赘婿」「大女主」这类模板，一旦违规，任务直接失败并返回真实诊断。",
          ],
        },
        {
          label: "工程即体验",
          statement: "失败要报出来，任务断了要能接着跑。这些工程上的事，直接决定你敢不敢信它。",
          paragraphs: [
            "一次视频生成可能要十分钟。用户敢不敢把这段时间交给系统，取决于系统的每个承诺是否被兑现：任务中心把「已用时」与「参考预估」分开展示——一个是每秒更新的真实计时，一个是明确标注的猜想；进度通过 SSE 持续推送，断线可续传；取消与失败时，实体状态和积分预留安全恢复。",
            "进程重启后任务自动恢复，同一份输入产出同一份结果的确定性 Mock 让全链路可测试。这些用户看不见的工程决定，最终都变成用户看得见的信任。",
          ],
        },
        {
          label: "项目成果",
          statement: "MVP 跑通了，从一句话到一部能播的短剧。现在是本地单用户，还在改。",
          paragraphs: [
            "交付物是一个可运行的本地工作台：不配任何外部密钥，确定性 Mock 也能走通完整闭环，输出真实可播放的 H.264/AAC MP4；配置火山方舟密钥后，即可切换 Seedream 图像与 Seedance 视频的真实模型。Workflow v2 在此之上扩展了 Story Bible、多角色视觉圣经、动态 Storyboard、六轨 Timeline 与多平台导出矩阵；界面提供标准、专注、影院三种视觉密度。",
            "它的边界同样被如实记录：本地单用户，音频类 Provider 仍是确定性 Mock，权利预检仅用于演示——说清没做什么，和说清做了什么一样重要。",
          ],
        },
        {
          label: "项目复盘",
          tone: "reflection",
          paragraphs: [
            "这个项目是我方法论的完整自证。在企业项目里，我定义 AI 与人的边界；在这个项目里，我把每一条边界亲手写成了代码。最大的体会是：「AI 起草，人定稿」不是一句设计口号，而是一套可以被工程化的秩序——草稿与事实分离、批准门、版本不可变、失败要诚实。设计判断一旦变成系统约束，就再也不依赖任何人的自觉。",
          ],
        },
      ],
      decisions: [
        { title: "草稿与事实分离", rationale: "AI 的建议只进可撤销的草稿层，人工保存才成为项目事实。命名、故事重构、约束代写皆是如此——AI 永远不能直接改写现实，这是整条生产线的第一原则。" },
        { title: "批准门，而不是自动流", rationale: "G1–G5 五道门：方案、角色、分镜、成片、导出。未批准的候选不能进入正式 Timeline——流水线的速度由人控制，而不是由模型的生成速度控制。" },
        { title: "失败要诚实", rationale: "模型不可用时明确失败，不用本地规则伪装成 AI 的输出；Lip Sync 失败保留原视频并记录显式降级。假的成功比失败更伤信任。" },
        { title: "模板是模型的捷径，是产品的陷阱", rationale: "叙事定位作为独立合同锁进每一次生成，禁止模型按主角性别自动套「战神」「赘婿」「大女主」模板。类型化的捷径一旦放行，产品的世界观就交给了训练数据的平均值。" },
        { title: "先分析影响，再允许修改", rationale: "Revision 先做影响分析，再生成不可变的新版本；版本可比较、可批准、可回滚。修改的冲动，不该以破坏已批准的成果为代价。" },
        { title: "计时与预估分开", rationale: "任务中心把「已用时」（每秒更新的真实计时）与「参考预估」（明确标注的猜想）分开展示。把猜想说成承诺，是进度设计里最隐蔽的谎言。" },
      ],
    },
] satisfies GalleryConfig["projects"]
