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
}

export interface HeroConfig {
  wordmarkText: string
  eyebrow: string
  titleLine1: string
  titleLine2: string
  paragraphs: string[]
  ctaText: string
  ctaTargetId: string
  paletteHint: string
  chatLinkLabel: string
  /* the one work lit in the foyer */
  exhibit: { no: string; title: string; kind: string; year: string; caption: string; image: string; imageAlt: string }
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
  archiveLabel: string
  archiveTitle: string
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
  icon?: 'wechat'
}

export interface FooterColumn {
  heading: string
  entries: FooterEntry[]
}

export interface FooterConfig {
  visionText: string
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
export interface AgentMethodConfig {
  eyebrow: string
  title: string
  intro: string
  loopLabel: string
  loop: { key: string; detail: string }[]
  sourceLabel: string
  principles: { title: string; body: string; projectId: string }[]
  toolkitLabel: string
  toolkitTitle: string
  toolkitIntro: string
  toolkit: { name: string; detail: string; projectId?: string }[]
}

export interface PaletteConfig {
  placeholder: string
  ariaLabel: string
  empty: string
  groups: { work: string; go: string; contact: string; settings: string }
  sections: { id: string; label: string; hint: string }[]
  copyEmail: string
  copied: string
  resume: string
  chat: string
  switchLang: string
  footHint: string
}

export interface SympoConfig {
  projectId: string
  eyebrow: string
  title: string
  tagline: string
  lede: string[]
  facts: { label: string; value: string }[]
  demoHref: string
  demoLabel: string
  demoNote: string
  sourceHref: string
  sourceLabel: string
  caseLabel: string
  boardImage: string
  boardAlt: string
  boardCaption: string
  crewLabel: string
  crewTitle: string
  crew: { name: string; job: string; line: string }[]
  crewFoot: string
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
  panelTitle: string
  panelSubtitle: string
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
}

export const siteConfig: SiteConfig = {
  language: "zh-CN",
  siteTitle: "华临风 HUA LINFENG — 产品设计师 · AI 产品",
  siteDescription:
    "华临风的作品集。工业设计出身，现在在 BCG 做企业 AI 项目，也自己从零做了一个叫 Sympo 的 AI 思考工具。现居上海。",
}

export const navigationConfig: NavigationConfig = {
  brandMark: "华临风",
  links: [
    { label: "Sympo", targetId: "sympo" },
    { label: "作品", targetId: "gallery" },
    { label: "工作方式", targetId: "method" },
    { label: "履历", targetId: "experience" },
    { label: "关于", targetId: "about" },
    { label: "联系", targetId: "footer" },
  ],
}

export const heroConfig: HeroConfig = {
  wordmarkText: "华临风 HUA LINFENG",
  eyebrow: "产品设计师，常驻上海",
  titleLine1: "每个项目，",
  titleLine2: "都经得起追问。",
  paragraphs: [
    "工业设计出身，毕业于加州艺术学院（CCA），现任 BCG 资深体验设计师，专注企业级 AI 产品。",
    "近年的项目以 AI 产品为主。在 BCG，我负责两个客户项目的体验设计：一个是面向制造业排产与工艺调参的智造 Copilot，另一个是跨境招聘平台。此外还有 DeckBuddy，帮助顾问把模糊的需求整理成演示稿。",
    "Sympo 是我独立发起的 AI 思考工具，从概念到可交互 demo 都由我一人完成。开发上，前端主要借助 Claude，后端代码由 Codex 审查。",
    "下方作品中，凡能交互的都附有 demo。",
  ],
  ctaText: "查看 Sympo",
  ctaTargetId: "sympo",
  paletteHint: "搜索作品",
  chatLinkLabel: "向我的 AI 分身提问",
  exhibit: {
    no: "No. 01",
    title: "Sympo",
    kind: "自己的产品",
    year: "2026",
    caption: "一块让 AI 帮你把事情想清楚的板子。拍板的只能是你。",
    image: "images/cases/sympo-board.jpg",
    imageAlt: "Sympo 的板子：左边一列是收集来的证据，右边是 AI 拆出来的几个方向",
  },
}

export const philosophyConfig: PhilosophyConfig = {
  eyebrow: "PHILOSOPHY",
  title: "少则得",
  body: "我的设计训练始于 CCA 的工业设计，现在在 BCG 做体验策略。八年来，我一直在想同一个问题：人真正需要怎样的体验？到了 AI 时代，答案依然没变，只是边界更要说清楚：AI 提供建议，人做决定。最丝滑的协作体验，不会让用户感到自己在和机器周旋，只会觉得事情自然地按照自己的意志向前推进。",
  rollingWords: ["EMPATHY", "CLARITY", "RHYTHM", "SYSTEM", "DELIGHT"],
  avatarPath: "/images/avatar.jpg",
}

/* 「来路」区块 —— 不是一次转身，而是十年汇聚：四段经历收敛为今天的方向 */
export interface PathConfig {
  eyebrow: string
  title: string
  intro: string
  stages: { discipline: string; org: string; gained: string }[]
  nowLabel: string
  statements: string[]
}

export const pathConfig: PathConfig = {
  eyebrow: "来路 · THE PATH",
  title: "怎么走到这儿的",
  intro:
    "我没有哪天突然转行做 AI。工业设计教会我一件事：先做个原型，放到真实场景里试。后来做服务设计、做产品经理、到 BCG 做企业项目，手上的东西一直在换，这个习惯没变。",
  stages: [
    { discipline: "工业设计", org: "CCA · 加州艺术学院", gained: "动手做原型，拿到真实场景里试" },
    { discipline: "用户体验与服务设计", org: "CBi ChinaBridge", gained: "从一个产品，看到整段服务和背后的人" },
    { discipline: "数字产品设计与管理", org: "Capgemini 凯捷咨询", gained: "在业务、技术和组织之间来回协调" },
    { discipline: "企业 AI 体验与工作流设计", org: "BCG 波士顿咨询", gained: "想清楚哪些事交给 AI，哪些留给人" },
  ],
  nowLabel: "现在",
  statements: [
    "到了 BCG，我才真正碰到企业里最难的部分：一线的人愿不愿意用，老板信不信它能带来价值，IT 和数据撑不撑得住，还有哪些事可以交给 AI、哪些必须留给人。",
    "我做的是把 AI 和人的分工想清楚：用户怎么看懂模型给的东西，什么时候必须有人拍板，出了错怎么收回来。模型能力天天在变，所以我习惯先做个原型，看人和模型实际怎么配合，再慢慢调整边界。",
  ],
}

export const galleryConfig: GalleryConfig = {
  sectionLabel: "其他作品 · WORK",
  title: "在 BCG 和之前做的",
  lede: "第一个是智造 Copilot，BCG 的客户项目，可以直接看它跑：往下滚，演示跟着走。客户的名字我都隐去了。",
  exhibitIds: ["briefing-agent", "recruiting-platform", "ai-short-drama"],
  exhibitDemoLabel: "上手试玩",
  exhibitReadLabel: "阅读案例",
  exhibitRoleLabel: "角色",
  archiveLabel: "更多项目 · MORE PROJECTS",
  archiveTitle: "更多项目",
  projects: [
    {
      id: "sympo",
      title: "Sympo",
      location: "上海",
      year: "2026",
      image: "images/cases/sympo-board.jpg",
      subtitle: "一块让 AI 帮你把事情想清楚的板子。拍板的只能是你。",
      meta: [
        { label: "角色", value: "独立主导：调研、设计、产品、前端" },
        { label: "客户", value: "自己的产品" },
        { label: "领域", value: "AI 思考工具 · 多 agent 协作" },
        { label: "周期", value: "2026，内测前" },
        { label: "成果", value: "能在浏览器里试玩的 demo，49 个组件的设计系统" },
      ],
      link: { label: "试玩 demo", href: "https://sympo-demo.pages.dev/" },
      sections: [
        {
          label: "为什么做",
          statement: "我用 AI 想事情，聊着聊着就乱了。",
          paragraphs: [
            "聊天框只会往下滚。三天前定下的事、否掉的方案、当时的理由，全埋在几百条消息里。换个窗口重新问，它又从头给我推荐一遍。",
            "我想要的是一张桌子：证据摊开，几个方向并排放着，哪个被否了、为什么被否，一眼看得到。Sympo 就是这张桌子，给一个人用，没有同事，AI 当团队。",
          ],
        },
        {
          label: "四个 AI 角色",
          statement: "它们可以反对我，但拍板只能是我。",
          paragraphs: [
            "Scout 核查证据，Strategist 拆出几个方向，Wright 做原型验证，Critic 对照来源挑刺。每个角色只干自己那份活，说话时都会先拿到一段简报：现在在哪个阶段、什么已经定了、什么还没定、证据分别有多硬。",
            "阶段是从板子上算出来的，不是我手动切的：还没有我认可的判断，就是收集；有判断没选方向，就是探索；选了方向就进原型；原型冻结了，就是快照。不同阶段谁带头、谁不该插手，我写成了一份合同，任何一个 AI 功能违反了它，就算 bug，再聪明也不行。",
          ],
        },
        {
          label: "我给 AI 定的规矩",
          statement: "AI 做出来的东西，默认都是草稿。",
          paragraphs: [
            "它生成的卡片我点了保留才算数。我已经保留的东西，它只能提修改建议，不能直接改，更不能删。",
            "失败的方向不删。测试没通过，就在卡片底下写上结果和原因，压在板子上，以后还能回去。这个结果也会进它的记忆，下次它就不会再把同样的方案推给我。",
            "它的看法只能标成「提议」，不能标成「观察到的」。真实世界的证据得我去拿：它可以帮我准备访谈问题、落地页、怎么测，但测试由我来跑。",
          ],
        },
        {
          label: "本地和云端",
          statement: "轻活留在本地，重活交给云端，每天有预算。",
          paragraphs: [
            "我的 Mac mini 上跑着 Qwen3.5 9B。聊天、追问、打标签这种轻活它够用，但拆方向、做综合、核查来源这种重活，小模型差得远。",
            "所以 Auto 模式下，重活先走云端 API，轻活留在本地。云端每天有调用额度，最后四分之一留给重活，或者用来重做本地没通过检查的草稿。云端坏了（没额度、key 被拒）就明说，不拿内置规则冒充模型的回答。",
          ],
        },
        {
          label: "Critic 怎么挑刺",
          statement: "我不想要一个什么都说「有道理」的 Critic。",
          paragraphs: [
            "新证据进来、决定可能要重看的时候，Critic 先自己读一遍板子，写下它的结论，然后才看 Strategist 的判断。两边一致，它就不说话；只有意见不同，才提反对。反对必须指到具体的卡片，还得给一个我能做的检查，不然就不显示。",
            "Critic 有单独的评测：一组板子，一半是故意读错的（比如把一条论坛帖子当成推翻决定的证据），一半是读对的，看它能不能抓出错的、放过对的。其中两块板子是中文。",
          ],
        },
        {
          label: "没做的事",
          statement: "11 月 18 日，我决定先不做 24 小时在线的 agent。",
          paragraphs: [
            "我读到一份讲 always-on agent 的指南：事件收件箱、定时器、长期记忆、需要批准才继续的权限。很完整。但 Sympo 是本地优先、人在场的工具，阶段规则本身就是不让 AI 抢在人前面动手。后台自己跑，费钱，有隐私问题，还容易吓人一跳。",
            "我拿走的是它的分工思路，大部分在 Sympo 里已经有对应的东西：草稿就是「停下来等批准」，回来时的简报就是「发件箱」。唯一值得做的定时器，是测试上的一个「几号回来看结果」。哪天真有任务必须在 app 关着的时候跑，再说。",
          ],
        },
        {
          label: "设计系统",
          statement: "49 个组件，一份 tokens.json。",
          paragraphs: [
            "颜色、字号、间距都从一份 tokens.json 来，正文颜色全部过 WCAG AA。几个脚本会检查 app 和设计系统有没有对不上，两个语义色是不是挨得太近。",
            "官网也是用 app 自己的卡片、连线和颜色搭的，不用截图：A 到 D 只给方向用，绿和红只表示支持和反对，被放弃的想法压在一层半透明的 vellum 下面，还能看见，理由写在上面。",
          ],
        },
        {
          label: "现在到哪了",
          tone: "reflection",
          paragraphs: [
            "还没正式发布，macOS 和 Windows 版在做。浏览器里的 demo 能玩：板子上是一个 AI 剪辑 agent 已经做好的决定，你把一条新的内测数据放进去，看四个角色怎么重新检查这个决定，最后由你决定保留还是重开。demo 回放的是一次真实录下来的运行（本地 Qwen3.5 9B，2026 年 11 月 29 日），不是手写的假数据。",
          ],
        },
      ],
      decisions: [
        { title: "AI 交上来的，默认是草稿", rationale: "它生成的卡片我点了保留才算数；我保留的东西，它只能提建议，不能直接改。" },
        { title: "失败的方向留在板子上", rationale: "测试没过就写上结果和原因，以后还能回去；这个结果进记忆，它不会再推同样的方案。" },
        { title: "Critic 先自己下结论", rationale: "先读板子、写结论，再看 Strategist；一致就不说话，反对必须指到卡片、给出能做的检查。" },
        { title: "先不做 24 小时在线的 agent", rationale: "本地优先、人在场。后台自己跑费钱、有隐私问题，还容易吓人。等真有必要再说。" },
        { title: "重活上云，轻活留本地", rationale: "9B 本地模型够聊天和打标签，拆方向和做综合交给云端；每天有预算，留四分之一给重活。" },
      ],
    },
    {
      id: "manufacturing-copilot",
      title: "智造 Copilot",
      location: "上海",
      year: "2024",
      image: "images/cases/factory-ai-copilot.jpg",
      subtitle: "排产和调参，工厂里最靠老师傅经验的两件活。",
      meta: [
        { label: "角色", value: "UX Lead" },
        { label: "客户", value: "BCG 客户项目 · 某头部 EMS 制造商" },
        { label: "领域", value: "企业 AI · 智能制造" },
        { label: "周期", value: "3 个月" },
        { label: "成果", value: "PoC 通过客户验证并被正式立项" },
      ],
      sections: [
        {
          label: "项目背景",
          statement: "客户一开始只问了一句：GenAI 能改善哪些生产场景？这句话没法直接拿来设计。",
          paragraphs: [
            "客户是一家全球头部 EMS 制造商。2024 年初，产品类型、生产设备与制造流程日益复杂，长期依赖资深人员经验的生产管理方式开始吃紧——客户希望探索生成式 AI 的切入点，但带来的命题非常宽泛：没有指明服务哪类角色、解决哪个任务、需要什么数据、AI 承担什么责任。",
            "作为 UX Lead，我参与做的第一件事，是把「以技术为中心」的提问转化为「以任务为中心」的提问：哪个角色在完成哪个任务时，因为什么信息或判断缺口而低效，AI 是否是合适的解法？",
          ],
        },
        {
          label: "研究发现",
          statement: "现场研究做了几周。卡住大家的，是做判断的人手里拿不到完整的信息。",
          paragraphs: [
            "数周的现场研究覆盖了一线操作员、工程师、生产管理与设备维修人员。发现收敛为四条，彼此独立、合起来覆盖了生产判断的全部环节：其一，数据与知识分散——生产数据、设备信息、流程文档与历史经验散落在多个来源，缺少统一的任务上下文；其二，经验高度依赖个人——关键判断掌握在少数资深员工手中，难以系统化复用；其三，问题处理链路复杂——现场异常需要操作员、工程师、维修人员与管理者接力，信息在传递中层层损耗；其四，学习成本约束——一线无法承担复杂软件的学习曲线，新工具必须嵌入现有工作任务，而不是增加一套额外流程。",
          ],
        },
        {
          label: "场景筛选",
          statement: "试点按四个维度打分来挑，最后留下排产和调参。",
          paragraphs: [
            "评估框架只回答两组问题。值不值得做：用户任务价值——是否高频、是否明显低效、是否依赖经验；业务价值——能否减少停机与返工、能否跨产线复用。能不能做：数据成熟度——数据是否可及、可用、可关联到具体生产上下文；技术与风险可行性——错误后果是否可控、输出能否人工复核。场景优先级由业务、技术与项目团队共同确认。",
            "结论是一个互补的双试点：生产排产验证「方案推荐型 Copilot」——多约束协调任务，AI 汇总上下文、识别冲突、生成候选方案并解释取舍；工艺调参验证「专业知识辅助型 Copilot」——经验密集型知识任务，AI 检索相似案例、给出参数区间与依据。一个回答宏观资源协调，一个回答微观工艺优化，共同验证生产 Copilot 能否向更多任务扩展。",
            "同样重要的是不做什么：自动停线与直接控制设备不在第一阶段。PoC 要验证的不是最高自动化，而是 AI 能否提供可信、可复核、能嵌入现有工作流的建议。",
          ],
        },
        {
          label: "工作流设计",
          statement: "AI 负责把信息找齐，人负责拍板。",
          paragraphs: [
            "以设备故障诊断为例。传统流程里，一次异常要经过描述问题、联系工程师、查设备资料、找历史案例、检查状态、提出候选原因、决定维修动作的长链条；重新设计的 Copilot 工作流把这条链分成两半——AI 聚合设备与任务上下文、检索文档与历史案例、生成候选原因与排查顺序、展示依据与来源；人核实现场情况、判断建议是否适用、批准维修或调参动作，并对最终生产决策负责。",
            "对话只是入口，不是产品的全部。界面上还必须有任务上下文、来源引用、风险提示、影响范围、人工确认节点与结果留痕——每一次采纳与否决连同理由回填知识库，沉淀为组织可复用的经验。否则用户得到的只是一个看起来聪明、却无法承担生产任务的通用问答工具。",
          ],
        },
        {
          label: "项目成果",
          statement: "PoC 只回答一件事：车间认不认这种分工，能不能落地。业务数字不在这次的范围里。",
          paragraphs: [
            "验证收敛为三点：一线用户理解并认可「AI 建议、人来决策」的协作方式；核心工作流在接近真实的任务中可行；规模化的前置条件——数据质量、上下文完整性、系统集成、权限治理与持续评测——被逐一明确。",
            "产出是一张五类优先场景的产品蓝图——智能新模调参、智能量产调参、智能生产调度、设备故障诊断与生产智能应用中心——以及一份基于业务访谈与场景假设的潜在价值估算。这份估算用于比较机会优先级：它是预估，而非上线后的实际绩效。",
            "最终的回答来自客户：PoC 通过验证，项目被正式立项，进入 MVP 阶段。三个月的试点没有给出一个聊天工具，而是确立了一种可以被规模化的人机协作方式。",
          ],
        },
        {
          label: "项目复盘",
          tone: "reflection",
          paragraphs: [
            "这个项目让我形成一个判断：企业 AI 最难的不是生成一个看似合理的答案，而是回答四个问题——AI 是否获得了完成任务所需的上下文；用户能否理解并验证 AI 的依据；哪些决策必须继续由人负责；系统如何把每次使用沉淀为组织可复用的知识。",
          ],
        },
      ],
      decisions: [
        { title: "对话与现场同屏", rationale: "左侧工作台、右侧 Agent 的双栏结构里，对话每深入一步，机台数据、图表与任务状态同步更新。建议必须有现场为证，而不是聊天记录里的孤文。" },
        { title: "预警先给结论，再给依据", rationale: "每张预警卡片结论先行，KPI 与趋势图紧随其后，卡片的高度与信息层级经过严格对齐——一线扫一眼，就知道该先处理哪一张。" },
        { title: "操作长在语境里", rationale: "每一步建议的操作按钮直接嵌在对话流中，而不是收进菜单。车间现场没有「再找一找」的耐心，下一步动作必须触手可及。" },
        { title: "进度是可预期的承诺", rationale: "任务状态与进度指示始终在场，让人知道 AI 进行到哪一步、还剩几步。失控感，是车间抵触 AI 的第一来源。" },
        { title: "能否决，才敢采纳", rationale: "所有建议默认待人工确认，推翻成本为零。可解释、可追溯、可推翻——这是 AI 的建议被一线接受的前提。" },
      ],
    },
    {
      id: "briefing-agent",
      title: "DeckBuddy",
      location: "上海",
      year: "2026",
      image: "images/project-4.jpg",
      subtitle: "先把需求问清楚，再出演示稿。",
      meta: [
        { label: "角色", value: "Product Lead" },
        { label: "客户", value: "头部咨询公司 · 内部产品" },
        { label: "领域", value: "AI 工作流 · 演示生产" },
        { label: "成果", value: "设计产能与一致性提升" },
      ],
      sections: [
        {
          label: "项目背景",
          statement: "返工多，大多是因为一开始需求就没说清楚。",
          paragraphs: [
            "项目源于内部制作团队的真实痛点：咨询团队提需求时常常说不清楚——是改格式、做美化，还是整页重做，设计师只能靠猜，于是反复返工，甚至收到投诉。",
          ],
        },
        {
          label: "核心痛点",
          statement: "看时间都花在哪：大头是重复的制作，构思反倒占得少。",
          paragraphs: [
            "我由此展开内部访谈，进一步发现：演示文稿生产中最耗时的并非内容构思，而是需求简报、版式调整、截图重建与质量检查等重复性工作。",
          ],
        },
        {
          label: "主要用户",
          statement: "Associate、Consultant 和 PL 都要用它，可三个人想让 AI 干的事完全不一样。",
          paragraphs: [
            "调研中我还发现，这个工具难在要同时服务三类诉求完全不同的人。初级的 Associate 只想把 PL 定好方向的片子，快速打磨到能上台的程度——他们的日常就是写片子、做美化这些基础活；稍有阅历的 Consultant 想把自己的洞察快速变成一页结构清楚的片子——单页用什么模板、数据怎么可视化、多页之间逻辑怎么咬合——好让 PL 满意；而更高阶的 PL（项目负责人）和 Principal，背着业绩指标、握着资源分配权，他们在意的是叙事和切入点够不够有说服力，能不能让客户买单、回单，回应合伙人的要求。三类人站在不同的维度上思考，对同一个 AI 的期待天然不同——设计必须把三种需求分别照顾好，而不是给一个谁都不太满意的平均答案。",
          ],
        },
        {
          label: "设计理念",
          statement: "沟通和制作让 AI 多干点，判断和拍板留给人。",
          paragraphs: [
            "AI 的第一层介入在 briefing 本身：咨询团队只需倒入已有的想法与素材，AI 会主动澄清缺失信息——这页给谁看、要支撑什么论点、数据在哪里——把模糊需求整理成一份双方确认的结构化简报。返工的根源是沟通不清，那就让「说清楚」发生在动手之前。",
            "简报确认后进入生成层：AI 以核心论点先行组织叙事，把咨询团队的既有洞察展开为结构清晰、逻辑缜密、内容饱满的一页初稿，版式自动对齐企业模板库，且全程可继续编辑——不是替人写完，而是让人从一个 80 分的起点开始改。三类人的需求在这里分别得到照顾：对 Associate，AI 接管版式与语言的基础打磨；对 Consultant，AI 推荐合适的单页模板与数据可视化形式，并梳理多页之间的逻辑关系；对 PL 与 Principal，AI 呈现清晰的叙事骨架，供其打磨切入点与信服力。",
            "人的位置被显式标注：核心论点由顾问拍板，高价值页面标出「需人工确认」，版式方案由人选而非 AI 选，终稿由设计师质检把关。",
          ],
        },
        {
          label: "项目成果",
          statement: "最后交付的是概念方案和 PoC 路线图，别的团队也能照着用。",
          paragraphs: [
            "从产品概念、服务模型到概念验证（PoC）路线图，均由我主导。它的价值在于可复制——设计产能与交付一致性，不再依赖某个人的状态。",
          ],
        },
        {
          label: "项目复盘",
          tone: "reflection",
          paragraphs: [
            "这个项目让我对「AI 会不会取代设计师」有了更具体的回答：AI 可以接管重复的执行，但需求有没有说清楚、叙事有没有说服力、终稿过不过关，这些判断必须留在人手里。难的不是让 AI 做得更多，而是把人和 AI 的分工画清楚——而且画在界面上，而不是写在文档里。那张「哪些决定只能由人来做」的清单，成了我后来做每个 AI 产品的起点。",
          ],
        },
      ],
      decisions: [
        { title: "入口先问「你是谁」", rationale: "Associate、Consultant、PL / Principal 三类角色对应三条诉求线。入口的角色选择不是调研，而是直接改变 AI 的介入深度：基础打磨、结构化表达、叙事骨架。" },
        { title: "返工的根源是沟通不清", rationale: "AI 的第一层介入在 briefing 本身：主动澄清「这页给谁看、支撑什么论点、数据在哪里」，把「说清楚」发生在动手之前，而不是交稿之后。" },
        { title: "从 80 分的起点开始改", rationale: "AI 生成的是可继续编辑的初稿，而非终稿：版式自动对齐企业模板，内容全程可改。这个工具的度量不是替代率，而是起点的质量。" },
        { title: "版式由人选，不由 AI 选", rationale: "以「推荐路径与代价」页为例，A / B 版式方案由 AI 给出选项与理由，但拍板的永远是人——判断留给专业，这是专业尊严的边界。" },
        { title: "人的位置显式标注", rationale: "核心论点由顾问拍板，高价值页面标出「需人工确认」，终稿由设计师质检。Human in the loop 不是口号，是界面上的具体标注。" },
      ],
    },
    {
      id: "recruiting-platform",
      title: "跨境招聘平台",
      location: "上海",
      year: "2024",
      image: "images/cases/recruiting-platform.jpg",
      subtitle: "雇主想知道为什么推荐这个人，求职者想知道自己的简历到哪了。",
      meta: [
        { label: "角色", value: "产品体验设计" },
        { label: "客户", value: "BCG 客户项目，一家头部机构投资的初创公司（名称已脱敏）" },
        { label: "领域", value: "双边平台 · AI 匹配" },
        { label: "成果", value: "双边核心体验从 0 到 1 落地" },
      ],
      sections: [
        {
          label: "项目背景",
          statement: "两边都卡：雇主找不到人，求职者投了没回音。",
          paragraphs: [
            "这个平台想解决的是海外技术岗招聘里的匹配效率：海外雇主很难触达合适的中国技术人才，而求职者的简历往往石沉大海。",
          ],
        },
        {
          label: "核心痛点",
          statement: "双边平台，哪一边体验差，另一边的人很快也会走。",
          paragraphs: [
            "所谓双边平台，就是一边连着雇主、一边连着求职者。它最难的地方在于：两端的体验必须同时成立，任何一端失衡，另一端的供给就会枯竭。",
          ],
        },
        {
          label: "主要用户",
          statement: "雇主不缺简历，求职者不缺投递渠道，两边缺的东西不一样。",
          paragraphs: [
            "两端的人，焦虑完全不同。雇主侧是海外招聘团队：筛人成本高，面对来自中国的候选人天然隔着一层信任——他们需要的不是更多简历，而是看得懂判断依据的推荐；求职者侧是中国技术人才：简历投出后杳无音讯、不知道差距在哪、也不知道该往哪努力——他们需要的不是又一个投递渠道，而是透明与方向感。设计必须让两端同时被说服。",
          ],
        },
        {
          label: "设计理念",
          statement: "给雇主讲清楚为什么推荐，给求职者看清楚进度。",
          paragraphs: [
            "雇主端，我围绕「可解释的匹配」设计：每位候选人都附带匹配分与依据，雇主可以查看档案，也可以一键否决——每一次否决都在回流训练推荐模型；招聘漏斗（已邀请 / 待回复 / 不合适）第一次变得实时可见。求职者端，核心是让等待变得透明：Skill Map 竞争力雷达让人看清自己的位置，AI 助手自动代投并追踪每份申请的状态，职业 Agent 则把「海投」变成一场有方向的对话。",
            "人的判断始终是系统的中心：匹配分是 AI 的把握，而不是 AI 的决定——雇主的每一次采纳与否决，都在定义模型的下一轮推荐。",
          ],
        },
        {
          label: "项目成果",
          statement: "从 0 到 1，把两端的核心体验做上线了。",
          paragraphs: [
            "双边核心体验由此从 0 到 1 落地：雇主端看得懂每个推荐的理由，求职者端看得见每份申请的状态。",
          ],
        },
        {
          label: "项目复盘",
          tone: "reflection",
          paragraphs: [
            "做双边产品教会我的第一件事，是公平不等于平均：雇主要的和求职者要的完全不同，设计不是两边各给一半，而是让每一端都觉得这个平台站在自己这边。第二件事是，反馈必须让人看见——雇主只有看到自己的否决真的改变了推荐，才会继续信任系统。信任不是说出来的，是被一次次验证出来的。",
          ],
        },
      ],
      decisions: [
        { title: "匹配分是把握，不是决定", rationale: "总分不是黑盒输出，而是由硬技能、软技能、经验、时区重叠、英语与薪酬匹配六个维度加权实时推导——档案里的每条维度棒，就是总分的构成依据。分数旁永远跟着「Confidence, not a decision」的提示，人的判断始终是系统的中心。" },
        { title: "否决即训练", rationale: "「Not a Fit」必须给出理由，每个理由都映射到一个维度的权重提升——Rate too high 抬升薪酬匹配、Not senior enough 抬升经验、Timezone mismatch 抬升时区重叠，相似档案在该维度同步被修剪。全池总分实时重算，档案里的维度棒也跟着变，并以「Agent learned」显式告知模型学到了什么。" },
        { title: "关键事实前置", rationale: "时区重叠、签证状态、到岗时间在卡片与档案的第一层就给出，免签证标绿。跨境招聘的否决往往发生在这些事实上，晚展示一秒都是双方的时间浪费。" },
        { title: "不中断的筛选心流", rationale: "档案抽屉内 ← / → 直接翻下一位、Esc 关闭，顺序严格跟随当前榜单。筛选是高频连续动作，任何一次返回列表的跳转，都是心流的断裂。" },
        { title: "决策是相对的", rationale: "对比模式把两位候选人并排：tornado 对比条让各维度高下立判，领先者显式标注。招聘决策很少是绝对判断，更多是两个人之间的取舍。" },
        { title: "密度由人选择", rationale: "List / Grid 双视图：扫读时给高密度行式布局，细品时给完整卡片。工具应该适应人的工作节奏，而不是反过来。" },
      ],
    },
    {
      id: "ux-metrics",
      title: "体验指标体系",
      location: "上海",
      year: "2023",
      image: "images/cases/ux-metrics.jpg",
      subtitle: "帮客户把「体验好不好」变成能比较的东西。",
      meta: [
        { label: "角色", value: "高级体验策略顾问" },
        { label: "客户", value: "某全球数字科技企业 · 研究院" },
        { label: "领域", value: "体验策略 · 度量体系" },
        { label: "成果", value: "战略提案 · 未落地" },
      ],
      sections: [
        {
          label: "项目背景",
          statement: "每个团队对「体验好」的说法都不一样，管理层没法横着比。",
          paragraphs: [
            "2023 年，一家全球数字科技企业旗下的研究院，希望为一款处于战略转型期的核心产品，建立一套兼顾业务目标与用户体验的衡量体系。当时不同业务团队对「好的用户体验」缺乏统一定义——指标、数据来源与评价方法各自为政，管理层无法横向判断体验表现，产品团队也没有统一的证据来识别问题、验证改版。",
          ],
        },
        {
          label: "项目性质",
          statement: "先说清楚：这个项目停在提案，没有上线。",
          paragraphs: [
            "这是一段为期约 4 周的阶段性战略交付：我作为高级体验策略顾问，负责利益相关者访谈、研究洞察归纳、体验指标框架设计与试点方案设计。项目最终因客户预算调整止步于提案阶段，未进入实施与追踪——因此本案例呈现的是一套完整的策略思考，而非上线成果。",
          ],
        },
        {
          label: "核心挑战",
          statement: "难在四件事要同时满足：能横比，能长期跟，口径统一，又照顾到各业务的差别。",
          paragraphs: [
            "要建立这样一套体系，需要同时克服四个难点。可比性：体验的收益与成本必须换算成统一的单位，权衡才谈得上合理；长期性：A/B 测试与用户调研只能看到短期行为变化，而体验恶化导致的流失，是长达数月的潜移默化；统一性：一套体系要覆盖所有业务与人群，又不能因指标过多而无法落地、监测与整改；差异性：流失一个高价值用户与流失一个低活跃用户，代价完全不同。",
          ],
        },
        {
          label: "设计理念",
          statement: "两层指标，再加一条线，把体验连到商业结果上。",
          paragraphs: [
            "方案是一套双层 UX 衡量框架：通用指标保证跨业务可比，场景化指标保留各业务的特殊性。两层之间由一条传导链组织——产品维度指标作为自变量，影响短期体验满意度，预测长期体验满意度，最终折算为商业价值；用经典的广义线性模型建立可解释的量化关系，而不是一个黑盒分数。",
            "为了让框架站在扎实的起点上，我们先做了一轮密集的桌面研究与专家访谈：拆解国内外对标产品的核心场景、关联指标与埋点方式，梳理其商业模式与内部决策流程，建起覆盖业务指标、体验满意度指标与产品指标的指标池，再按「结果指标」与「重要抓手指标」分级。红线先于优化：无论商业目标如何，总有一些不会被动摇的体验底线，被明确写进体系。",
          ],
        },
        {
          label: "项目成果",
          statement: "4 周交了框架和看板示例。后来客户预算调整没往下做，也没用真实数据验证过。",
          paragraphs: [
            "4 周内交付了完整的双层指标框架、对标产品指标池分析、关键洞察归纳，以及商业价值与产品维度的数据看板示例（示意界面，数据已脱敏）。项目止步于提案阶段，指标体系未经真实数据验证。",
          ],
        },
        {
          label: "项目复盘",
          tone: "reflection",
          paragraphs: [
            "这个项目让我把体验设计向上看了一层：问题从「怎么设计好体验」，变成了「怎么证明体验值得投入」。指标体系的本质不是度量，而是翻译——把体验翻译成商业世界听得懂、愿意为之投入的语言。方案没有落地，但这套思考方式留了下来：从此每个设计决策，我都会先问一句，它的代价与收益，能不能被摆到同一张桌上比较。",
          ],
        },
      ],
      decisions: [
        { title: "用统一单位，才能统一权衡", rationale: "体验与商业的底层指标可能很多，但模型的最终输出必须收敛到一个单位——比如货币价值。没有同一杆秤，「体验换收入」的权衡永远停留在口号。" },
        { title: "短期指标，预测长期流失", rationale: "体验恶化带来的流失是 3–6 个月的缓慢过程，等长期指标变化时已经太晚。模型用短期指标的变化预测长期流失风险，把警报提前到还来得及干预的时刻。" },
        { title: "一套体系，覆盖所有业务", rationale: "每个团队自建一套口径，结果就是无法横向比较、无法向管理层汇报。统一框架覆盖全部业务与人群，指标池分「结果指标」与「抓手指标」两层，把复杂度控制在可落地的范围。" },
        { title: "同一指标，不同权重", rationale: "流失一个年轻高价值用户与流失一个低活跃用户，代价相差悬殊。价值模型对不同人群采用不同的价值因子与权重——平均主义在这里不是公平，是失真。" },
        { title: "红线先于优化", rationale: "指标体系不只回答「怎么更好」，也回答「什么绝不能做」：首页无弹窗、统一的浏览界面、克制的营销推送。体验底线被写进体系，而不是依赖每个版本的自觉。" },
      ],
    },
    {
      id: "dg-portal",
      title: "数据治理门户",
      location: "上海",
      year: "2022",
      image: "images/cases/dg-portal.jpg",
      subtitle: "56 个数据源、好几套口径，先让员工别再把时间花在核对上。",
      meta: [
        { label: "角色", value: "产品与体验设计" },
        { label: "客户", value: "L'ORÉAL 欧莱雅" },
        { label: "领域", value: "数据平台 · 知识赋能" },
        { label: "成果", value: "数据处理时间最高 -50%" },
      ],
      sections: [
        {
          label: "背景与挑战",
          statement: "数据散在 56 个来源，员工的时间都花在找数据、对数据上。",
          paragraphs: [
            "欧莱雅的企业数据分散在 56 个来源、20 余套口径不一的数据集里，员工每月要花费大量时间收集、清洗与核对。项目目标很明确：以共享域数据集（SDDS）为底座，让全公司的员工真正把数据用起来。",
          ],
        },
        {
          label: "设计与用户",
          statement: "培训直接做进了门户，就是里面的学习中心。",
          paragraphs: [
            "我把用户分为三类——普通业务用户、进阶用户与数据专家——并为每类人设计了个性化的学习路径，将培训体系直接植入平台的学习中心（Learning Center）。数据素养不再是平台之外的事。",
          ],
        },
        {
          label: "项目成果",
          statement: "门户上线后，每人每月花在处理数据上的时间从 8 小时降到 4 小时。",
          paragraphs: [
            "最终交付是一个承载 18 个数据域的统一门户，Learning Center、Data Catalog 与 Data Quality 三大核心功能各司其职。上线后，每人每月的数据处理时间从 8 小时降至 4 小时，最高节省 50%。",
          ],
        },
        {
          label: "项目复盘",
          tone: "reflection",
          paragraphs: [
            "这个项目让我明白，数据平台最大的障碍不在技术，而在人：工具上线只是开始，员工愿不愿意用、会不会用，才决定项目成败。所以后来做企业产品，我把「让人学会」看得和「把功能做对」一样重。",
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
      subtitle: "医药代表整天在外面跑，CRM 得能在手机上用。",
      meta: [
        { label: "角色", value: "UX/UI 设计师" },
        { label: "客户", value: "AstraZeneca 阿斯利康" },
        { label: "领域", value: "移动 CRM · 医药数字化" },
        { label: "成果", value: "统一 14 类用户的移动业务平台" },
      ],
      sections: [
        {
          label: "背景与挑战",
          statement: "代表大部分时间在外面拜访，系统却只能在电脑上用。",
          paragraphs: [
            "2021 年，阿斯利康上海找到我们，希望为医药代表打造一款移动 CRM。当时的系统建在 PC 端 Salesforce 架构上：外出拜访时查不了客户、日程不明、审批进度不透明——代表的核心工作场景，恰恰都不在办公桌前。",
          ],
        },
        {
          label: "设计与用户",
          statement: "设计从代表的一天出发，按他们什么时候需要什么来排，功能清单往后放。",
          paragraphs: [
            "我们对旧系统做了完整的设计走查，提炼出四大痛点，随后为 5 个核心业务部、14 类用户设计了完整的用户旅程与功能流程，并与利益相关者反复验证、迭代。最终方案围绕代表的一天展开：个人主页聚合 KPI 与常用功能，客户管理支持置顶与潜力分级，待办审批双向透明；再加上面向高流动团队的帮助中心。",
          ],
        },
        {
          label: "项目成果",
          statement: "上线后，代表的核心工作在手机上就能做完。",
          paragraphs: [
            "阿斯利康由此第一次拥有了统一的移动业务平台。",
          ],
        },
        {
          label: "项目复盘",
          tone: "reflection",
          paragraphs: [
            "走查旧系统让我学到一件事：它的问题不是功能不够，而是代表最需要它的时刻——外出拜访的路上——恰恰都用不上。从那以后，我做产品都先看用户真实的一天怎么过，再谈功能清单。",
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
      subtitle: "SAP 是为管控建的，销售每天都在跟它较劲。",
      meta: [
        { label: "角色", value: "产品与体验设计" },
        { label: "客户", value: "HIKVISION 海康威视" },
        { label: "领域", value: "企业系统重设计 · 零售数字化" },
        { label: "成果", value: "端到端销售流程重构" },
      ],
      sections: [
        {
          label: "背景与挑战",
          statement: "系统按管控的逻辑建，销售只能迁就它，每天都有断点和返工。",
          paragraphs: [
            "这套门店系统服务于波罗的海三国的本地团队，却沿用了以运营管控为主的 SAP 使用方式。系统的重心在运营审核、流程管控和后台数据维护，页面与节点也按内部职能来组织；销售到门店前、与客户沟通时和成交后，面对的却是一条连续的业务链。报价、下单、支付和发货彼此相连，但必要的信息和动作分散在不同环节，销售必须在系统规则、客户问题和现场节奏之间来回切换。",
            "一线员工觉得这套系统难用，并非只因操作步骤多。任何信息不完整、状态不同步或审批滞后，都会卡住后续动作，销售需要重复核对、补填和追问，客户又看不到下一步会发生什么。为了完成一笔订单，销售不得不先理解后台式的界面和流程语言，系统没有帮助他们推进交易，反而增加了每天的沟通与返工成本。",
          ],
        },
        {
          label: "设计与用户",
          statement: "SAP 和 WMS 留在后台，前台按销售手上的活来排：报价、下单、付款、发货。",
          paragraphs: [
            "设计的切入点，是将 SAP 与 WMS 的复杂规则和数据能力留在后台，转化为波罗的海三国销售人员看得懂、用得顺的销售前端。我们从差距分析入手，重新梳理前台销售场景、中台数据能力与后端系统的分工，再沿着报价、下单、支付与发货三条主线，绘制以销售工作节奏为中心的端到端旅程与信息架构。每个页面只保留当前任务需要的信息，让关键内容一屏读完。",
          ],
        },
        {
          label: "项目成果",
          statement: "重新梳理后的流程，出发点是帮销售把单子做成。",
          paragraphs: [
            "断点与返工，不再每天发生。",
          ],
        },
        {
          label: "项目复盘",
          tone: "reflection",
          paragraphs: [
            "重做一套老系统，最难的不是画新界面，而是改变大家看待系统的方式：它到底是替公司管人，还是帮一线成事？「先问系统为谁服务」，成了我后来做企业产品的第一个问题。",
          ],
        },
      ],
    },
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
        { label: "领域", value: "AI 内容生产 · 创意工作流" },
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
  ],
}

export const mediumsConfig: MediumsConfig = {
  sectionLabel: "领域 · PRACTICE",
  items: [
    {
      cn: "体验策略",
      en: "STRATEGY",
      description:
        "用户与市场研究、旅程地图、服务蓝图、价值主张设计。把模糊的机会，变成团队能理解、能决策的方案。",
    },
    {
      cn: "企业 AI",
      en: "ENTERPRISE AI",
      description:
        "场景筛选、人机协作流程、从 PoC 到 MVP 的路线图。让 AI 进入组织的日常工作，而不是停在演示里。",
    },
    {
      cn: "叙事沟通",
      en: "STORYTELLING",
      description:
        "高管叙事、工作坊引导、复杂系统的可视化表达。把复杂议题讲清楚，让团队能一起讨论、一起决策。",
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
  sectionLabel: "履历 · RÉSUMÉ",
  title: "履历",
  jobs: [
    {
      period: "2022 — 至今",
      company: "BCG 波士顿咨询",
      role: "Senior Experience Designer",
      location: "上海",
      summary:
        "给大企业做 AI 和数字化项目，客户大多是世界 500 强，行业有制造、金融和保险。最近两年主要做两件事：企业 AI 工作流的体验设计，和 AI 创意工作流的搭建。从找机会到做出能验证的 PoC，体验策略和产品设计归我。",
      logoPath: "images/logos/bcg.svg",
    },
    {
      period: "2020 — 2022",
      company: "Capgemini 凯捷咨询",
      role: "高级数字产品经理 II",
      location: "上海",
      summary:
        "带了四个企业数字产品，从需求发现一直做到交付，行业有地产、汽车、零售和医药，每个都跨好几个市场。进去 18 个月升了一级，还主持过一次公司年会。",
      logoPath: "images/logos/capgemini.svg",
    },
    {
      period: "2019 — 2020",
      company: "CBi ChinaBridge",
      role: "UX 与服务设计策略师",
      location: "上海",
      summary:
        "做用户研究、旅程地图和服务蓝图，帮客户做 B2B 的新业务。主持跨部门的共创工作坊，从概念做到原型验证。",
      logoPath: "images/logos/cbi.png",
    },
    {
      period: "2016 夏",
      company: "frog Design",
      role: "设计实习生",
      location: "美国",
      summary:
        "大三暑假在 frog 实习，参与产品和体验设计项目。第一次看到职业设计师是怎么干活的。",
      logoPath: "images/logos/frog.svg",
    },
  ],
  clientsLabel: "SELECTED CLIENTS",
  clientsTitle: "部分合作客户",
  clients: [
    { name: "蚂蚁集团", industry: "金融科技" },
    { name: "阿斯利康", industry: "医药健康" },
    { name: "宜家家居", industry: "消费零售" },
    { name: "欧莱雅", industry: "美妆个护" },
    { name: "宝马", industry: "汽车出行" },
    { name: "海康威视", industry: "智能物联" },
    { name: "华为", industry: "通信科技" },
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
  eyebrow: "经历 · EXPERIENCE",
  heroTitle: "南京，罗利，旧金山，上海",
  scrollHint: "往下滚",
  cities: [
    {
      id: "nanjing",
      name: "南京",
      latin: "NANJING",
      year: 1994,
      caption: "在这儿出生，长到 17 岁。",
      coords: "32.06°N 118.80°E",
    },
    {
      id: "raleigh",
      name: "罗利",
      latin: "RALEIGH",
      year: 2011,
      caption: "17 岁来这儿读高中。",
      coords: "35.78°N 78.64°W",
    },
    {
      id: "sanfrancisco",
      name: "旧金山",
      latin: "SAN FRANCISCO",
      year: 2013,
      caption: "在 CCA 读工业设计，辅修交互。",
      coords: "37.77°N 122.42°W",
    },
    {
      id: "shanghai",
      name: "上海",
      latin: "SHANGHAI",
      year: 2018,
      caption: "2018 年回国，在上海工作到现在。",
      coords: "31.23°N 121.47°E",
    },
  ],
  presentLabel: "至今",
  clusterLabel: "起点与终点 · 相距约 300 公里",
  bioLabel: "关于 · ABOUT",
  bioTitle: "华临风",
  bioParagraphs: [
    "我 1994 年生在南京，17 岁去美国读高中，后来在旧金山的 CCA 读工业设计，辅修交互。大三暑假在 frog 实习，第一次见识到职业设计师是怎么干活的。",
    "2018 年回到上海，先做服务设计，再做数字产品经理，2022 年进了 BCG。设计的对象从实体产品、App，慢慢变成一个组织里的人怎么和 AI 一起干活。",
    "工作之外，我在自己的 Mac mini 上跑本地模型、搭 ComfyUI 工作流，也在做 Sympo。我还是喜欢把东西做出来，摆在桌上看。",
  ],
  eduLabel: "教育 · EDUCATION",
  eduItems: [
    {
      period: "2013 — 2018",
      school: "CCA 加州艺术学院",
      detail: "工业设计学士 · 辅修交互设计",
    },
  ],
  contactCtaLabel: "与我联系",
  contactCtaHref: "mailto:hualinfeng2020@gmail.com",
  teaserLabel: "经历 · EXPERIENCE",
  teaserTitle: "经历",
  teaserLine: "我在南京长大，17 岁去美国，读完书 2018 年回到上海。",
  teaserCta: "看这条路线",
}

export const footerConfig: FooterConfig = {
  visionText:
    "如果你在做 agent 产品，缺一个能把事情想清楚、也愿意自己动手的设计负责人，可以聊聊。",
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
        { text: "NVIDIA GenAI LLMs", href: "" },
        { text: "Azure AI Fundamentals", href: "" },
        { text: "BCG · GenAI Fluency", href: "" },
      ],
    },
    {
      heading: "驻地",
      entries: [{ text: "中国 · 上海\n高中与本科均在美国就读\nCCA 工业设计学士 · 辅修交互设计" }],
    },
  ],
  copyright: "© 2026 HUA LINFENG · 华临风",
  videoPath: "",
}

export const projectDetailConfig: ProjectDetailConfig = {
  backLabel: "← 返回",
  demoLabel: "交互式 Demo · 点击预警卡片或输入问题试试",
  recruitingDemoLabel: "交互式 Demo · 打开候选人档案，或和 AI 招聘助手聊聊",
  briefingDemoLabel: "交互式 Demo · 选一个角色，把需求说清楚，再让 AI 动笔",
  dramaDemoLabel: "交互式 Demo · 从一句话到一支短剧，五道门由你放行",
  icustomerDemoLabel: "交互式 H5 · 搜索客户、查看档案并新建一次拜访",
  playLabel: "上手玩玩",
  collapseLabel: "结束",
  decisionsLabel: "设计决策 · 每个细节都有理由",
  nextLabel: "下一项目",
}

export const worksIndexConfig: WorksIndexConfig = {
  indexLabel: "作品索引",
  indexAriaLabel: "作品索引 — 选择任意案例，直接打开",
  closeLabel: "关闭",
  currentLabel: "正在阅读",
  browseGalleryLabel: "回到画廊，按叙事顺序浏览",
  featuredLabel: "精选 · AI 产品",
  moreLabel: "更多 · 企业系统与平台",
  personalLabel: "个人项目 · 独立开发",
  chaptersLabel: "章节",
  overviewLabel: "概览",
  demoEntryLabel: "现场 Demo",
  decisionsEntryLabel: "设计决策",
  nextEntryLabel: "下一项目",
}

export const copilotShowcaseConfig: CopilotShowcaseConfig = {
  sectionLabel: "BCG 客户项目 · 智能制造 / 某头部 EMS 制造商",
  title: "智造 Copilot 演示",
  caption: "往下滚，演示会一步步走：从一个很宽的问题，到车间里一条能被确认、也能被否掉的建议。",
  scenes: [
    "客户最开始问得很宽：GenAI 能改善哪些生产场景？",
    "按四个维度筛试点，选中调参，它最靠老师傅的经验。",
    "调出工艺曲线，翻历史案例，对一下工艺窗口。",
    "每条建议都带依据：命中率、影响范围、风险提示。",
    "一线可以追问，AI 得给出能核对的回答。",
    "采纳还是否掉都记下来，下次用得上。拍板的是人。",
  ],
  ctaLabel: "查看完整案例",
  skipLabel: "跳过演示",
}

export const agentMethodConfig: AgentMethodConfig = {
  eyebrow: "工作方式 · HOW I WORK",
  title: "我做 AI 产品的几条土规矩",
  intro: "我不训练模型。我花时间最多的，是想清楚哪些事交给 AI、哪些必须留给人，再把这条线做进界面里。下面几条都是在真实项目里撞出来的。",
  loopLabel: "AI 提议，人决定，结果再回到下一轮",
  loop: [
    { key: "上下文", detail: "先让它知道现在到哪一步、什么已经定了" },
    { key: "提议", detail: "它给选项，附上依据" },
    { key: "决定", detail: "人来拍板，可以否掉" },
    { key: "回流", detail: "采纳和否决都记下来，下一轮用得上" },
  ],
  sourceLabel: "出自",
  principles: [
    {
      title: "AI 交上来的，默认是草稿",
      body: "剧创 AI 里的分镜、Sympo 里的卡片，AI 做出来的东西都先进草稿区，我点了保留才算数。已经保留的东西，它只能提修改建议。",
      projectId: "sympo",
    },
    {
      title: "得让人能说不",
      body: "智造 Copilot 的每一条建议都要等人确认，否掉不花任何成本，还能看到它为什么这么建议。车间的人知道自己能否决，才敢真的用。",
      projectId: "manufacturing-copilot",
    },
    {
      title: "失败了就说失败",
      body: "剧创 AI 调不到外部模型，就明着报错，不拿本地规则装成 AI 的输出。口型同步失败就保留原视频，写清楚为什么降级。假的成功比失败更伤人。",
      projectId: "ai-short-drama",
    },
    {
      title: "进度别骗人",
      body: "生成一段视频可能要十分钟。剧创 AI 把「已经用了多久」和「大概还要多久」分开显示：一个是真实计时，一个明确标成估计。",
      projectId: "ai-short-drama",
    },
  ],
  toolkitLabel: "手边的工具 · TOOLKIT",
  toolkitTitle: "每天在用的",
  toolkitIntro: "不同的活给不同的模型。",
  toolkit: [
    { name: "Claude", detail: "每天都在用，前端基本交给它。做设计时我会加载 Impeccable 和 frontend-design 两个 skill。不给约束的话，AI 很容易重复造轮子，字号大大小小，颜色也不统一，两个页面做出来长得不一样；有了这套规矩，它出的东西才前后一致。" },
    { name: "Codex", detail: "主要拿来审后端代码。" },
    { name: "Gemini", detail: "文案主要交给它。" },
    { name: "DeepSeek harness", detail: "经常在上面写插件。模型决定能力上限，harness 里给了它什么工具、什么权限，决定它实际能干多少活。" },
    { name: "本地模型", detail: "自己部署。选型喜欢混合专家（MoE）：每个 token 只激活少数专家，推理快；再做量化，把一部分专家放到内存里，中端显卡也跑得动。Sympo 本地跑的是 Mac mini 上的 Qwen3.5 9B。" },
    { name: "ComfyUI", detail: "用节点搭生图、生视频的工作流。" },
  ],
}

export const sympoConfig: SympoConfig = {
  projectId: "sympo",
  eyebrow: "No. 01 · 自己的产品 · 2026",
  title: "Sympo",
  tagline: "一块让 AI 帮你把事情想清楚的板子。拍板的只能是你。",
  lede: [
    "起因很简单：我用 AI 想事情，聊着聊着就乱了。聊天框只会往下滚，前几天刚否掉的方案，它今天又推荐一遍。",
    "所以我做了一块板子。证据、判断、方向都摊在上面。四个 AI 角色分别帮我找资料、拆方向、做原型、挑刺，但拍板只能是我。否掉的方向不删，理由留着；后来有新证据进来，它会提醒我要不要回头再看。",
  ],
  facts: [
    { label: "我的角色", value: "从想法到 demo，自己推：调研、交互、视觉、前端" },
    { label: "代码", value: "我带着 AI 写：前端主要用 Claude，后端让 Codex 做 review" },
    { label: "模型", value: "本地 Qwen3.5 9B + 云端 API，按活分配" },
    { label: "状态", value: "内测前，浏览器里可以试玩" },
  ],
  demoHref: "https://sympo-demo.pages.dev/",
  demoLabel: "试玩 demo",
  demoNote: "demo 回放的是一次真实录下来的运行：本地 Qwen3.5 9B，2026 年 11 月 29 日。",
  sourceHref: "https://github.com/hlf2010-art/Vellum",
  sourceLabel: "GitHub",
  caseLabel: "读完整案例",
  boardImage: "images/cases/sympo-board.jpg",
  boardAlt: "Sympo 的板子：证据、判断和几个方向按阶段排开",
  boardCaption: "Sympo 的板子。按阶段分成收集、探索、原型、快照四个区。",
  crewLabel: "四个 AI 角色",
  crewTitle: "它们可以反对我，但拍板只能是我。",
  crew: [
    { name: "Scout", job: "核查证据", line: "“这两条差评，其实是同一个人发的。”" },
    { name: "Strategist", job: "拆出几个方向", line: "“如果 B 成立，10 个粗剪能留下 9 个。”" },
    { name: "Wright", job: "做原型验证", line: "“B 方案的原型好了，要保留吗？”" },
    { name: "Critic", job: "对照来源挑刺", line: "“没有任何证据说明，剪辑师想要一键成片。”" },
  ],
  crewFoot: "引号里是官网上的示例台词，场景是一个 AI 剪辑 agent 的决定。",
  rulesLabel: "我给 AI 定的规矩",
  rulesTitle: "写成了一份合同。违反它的功能，再聪明也算 bug。",
  rules: [
    "AI 做出来的东西，默认都是草稿，我点了保留才算数。",
    "我保留的东西，它只能提修改建议，不能直接改，更不能删。",
    "失败的方向不删。结果和原因写在卡片上，以后还能回去。",
    "它的看法只能标成「提议」。真实世界的证据得我自己去拿。",
    "每个问题都留一行给我自己写，选项只是建议。",
  ],
  logLabel: "决策记录",
  logTitle: "几个我想得最久的决定",
  log: [
    {
      date: "2026.11.18",
      title: "先不做 24 小时在线的 agent",
      body: "我读到一份讲 always-on agent 的指南，很完整。但 Sympo 是本地优先、人在场的工具，后台自己跑费钱、有隐私问题，还容易吓人一跳。只拿走它的分工思路，真有任务必须在 app 关着时跑，再说。",
    },
    {
      date: "路由",
      title: "轻活留本地，重活上云",
      body: "9B 的本地模型聊天、打标签够用，拆方向、做综合差得远。Auto 模式下重活先走云端，云端每天有额度，最后四分之一留给重活。云端挂了就明说，不拿规则冒充模型。",
    },
    {
      date: "Critic",
      title: "先自己下结论，再看别人的",
      body: "我不想要一个什么都说「有道理」的 Critic。它先读板子、写下自己的结论，再看 Strategist 的判断；一致就不说话，反对必须指到具体卡片、给出我能做的检查。它有单独的评测，一半板子是故意读错的。",
    },
  ],
  systemLabel: "设计系统",
  systemTitle: "49 个组件，一份 tokens.json",
  systemBody: "颜色、字号、间距都从一份 tokens.json 来，正文颜色全部过 WCAG AA。脚本会检查 app 和设计系统有没有对不上。官网也是用 app 自己的卡片和连线搭的，不用截图。",
  systemStats: [
    { value: "49", label: "个组件" },
    { value: "4", label: "个 AI 角色" },
    { value: "AA", label: "正文对比度" },
    { value: "2", label: "种语言（中英）" },
  ],
}

export const interludeConfig: InterludeConfig = {
  kicker: "三个产品，一条线索",
  lineA: "AI 起草，",
  lineB: "人定稿。",
}

export const chatConfig: ChatConfig = {
  entryLabel: "与 AI 临风对话",
  panelTitle: "Ask Linfeng",
  panelSubtitle: "AI 分身 · 基于真实资料回答",
  greeting:
    "嗨，我是临风的 AI 分身。他的项目、经历、设计理念，随便问。现有资料没有写到的，我会明确说不知道，不替他补全。",
  placeholder: "问问他的经历、项目或理念…",
  suggestions: [
    { label: "他最擅长什么样的项目？", prompt: "他最擅长什么样的项目？" },
    { label: "「智造 Copilot」是怎么落地的？", prompt: "详细讲讲「智造 Copilot」这个项目是怎么落地的？" },
    { label: "Sympo 是怎么做出来的？", prompt: "讲讲 Sympo：他为什么做、怎么设计 AI 角色的分工？" },
  ],
  leadTitle: "想直接联系他本人？",
  leadBody: "招聘、合作或聊聊设计，可以直接使用以下公开联系方式。",
  errorText: "网络有些不稳定，请再试一次。",
  retryLabel: "重试",
  thinkingText: "正在思考…",
  disclaimer: "有据可答，无据拒答 · 请勿输入敏感信息",
  privacyTitle: "消息与隐私",
  privacyTriggerLabel: "隐私协议",
  privacySummary: "页面内临时记忆 · 发送至 DeepSeek",
  privacyDetails: [
    "本站代码不把聊天写入数据库、Cookie 或浏览器存储；记录只存在于当前页面内存，刷新或关闭页面后从界面消失。",
    "每次提问会把最近 12 条对话发送至 DeepSeek API，用于生成本轮回复。",
    "本站不使用消息训练模型。DeepSeek 的公开政策允许其为改进服务或训练技术处理输入，但没有为本网站的 API 请求承诺固定保留期限；因此本站不能承诺上游会在具体多少天后删除。",
  ],
  privacyPolicyLabel: "查看 DeepSeek 隐私政策",
  privacyPolicyUrl: "https://cdn.deepseek.com/policies/zh-CN/deepseek-privacy-policy.html",
  caseCtaLabel: "查看完整案例",
  resumeTitle: "华临风 · 完整简历",
  resumeSubtitle: "PDF · 英文版",
  resumeCtaLabel: "下载",
  actionFallbackText: "相关入口已放在下方。",
}

export function getProjectById(id: string): ProjectData | undefined {
  return galleryConfig.projects.find((p) => p.id === id)
}

export const paletteConfig: PaletteConfig = {
  placeholder: "找作品、跳到某一段，或者直接联系我…",
  ariaLabel: "命令面板",
  empty: "没找到。换个词试试，或者直接问我的 AI 分身。",
  groups: { work: "作品", go: "跳到", contact: "联系", settings: "设置" },
  sections: [
    { id: "sympo", label: "Sympo", hint: "自己的产品" },
    { id: "gallery", label: "其他作品", hint: "BCG 和之前" },
    { id: "method", label: "工作方式", hint: "土规矩和工具" },
    { id: "experience", label: "履历", hint: "2016 至今" },
    { id: "about", label: "关于我", hint: "从南京到上海" },
    { id: "footer", label: "联系方式", hint: "邮件、微信、电话" },
  ],
  copyEmail: "复制邮箱",
  copied: "已复制",
  resume: "下载简历（PDF）",
  chat: "问我的 AI 分身",
  switchLang: "Switch to English",
  footHint: "↑↓ 选择 · ↵ 打开 · esc 关闭",
}
