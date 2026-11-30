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
  titleLine3: string
  descriptionLine1: string
  descriptionLine2: string
  /* quiet credential line under the description — substantiates the AI
     claim at the exact point the claim is made. Plain text, no pills. */
  credsLabel: string
  creds: string[]
  ctaText: string
  ctaTargetId: string
  /* proof ledger under the hero: recent AI products, each row reads its
     title / year / role straight from galleryConfig so nothing is duplicated */
  ledgerLabel: string
  ledgerProjectIds: string[]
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
  koraDemoLabel: string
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
  principles: { projectId: string; decision: string }[]
  toolkitLabel: string
  toolkitTitle: string
  toolkitIntro: string
  toolkit: { name: string; detail: string; projectId?: string }[]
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
  siteTitle: "华临风 HUA LINFENG — Senior Experience Designer @ BCG",
  siteDescription:
    "华临风，BCG 高级体验设计师的个人作品集。八年企业 AI 与商业转型体验设计，CCA 工业设计学士（辅修交互设计），现居上海。",
}

export const navigationConfig: NavigationConfig = {
  brandMark: "华",
  links: [
    { label: "作品", targetId: "gallery" },
    { label: "方法", targetId: "method" },
    { label: "履历", targetId: "experience" },
    { label: "关于", targetId: "about" },
    { label: "联系", targetId: "footer" },
  ],
}

export const heroConfig: HeroConfig = {
  wordmarkText: "LINFENG 华临风",
  eyebrow: "资深体验设计师 @ BCG · AI 产品设计",
  titleLine1: "AI 提供建议，",
  titleLine2: "人做决定。",
  titleLine3: "",
  descriptionLine1: "八年企业级体验设计。近年专注 Agent 产品：把宽泛的 GenAI 命题拆成具体任务与清楚的人机分工，再做成一线敢用的界面。",
  descriptionLine2: "",
  credsLabel: "技术认证",
  creds: ["NVIDIA GenAI LLMs", "Azure AI Fundamentals"],
  ctaText: "查看作品",
  ctaTargetId: "gallery",
  ledgerLabel: "近期 AI 产品 · 角色",
  ledgerProjectIds: ["manufacturing-copilot", "briefing-agent", "nora-hiring", "ai-short-drama"],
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
  title: "不是一次转身，而是十年汇聚",
  intro:
    "我不是在某一个节点转向 AI 设计。回头看，更像一条慢慢汇合的路：岗位一直在变，解决的问题始终没变，把复杂技术、业务目标和真实人的需要，变成能理解、能验证、能落地的产品体验。",
  stages: [
    { discipline: "工业设计", org: "CCA · 加州艺术学院", gained: "系统思考、快速原型、在真实场景里验证的习惯" },
    { discipline: "用户体验与服务设计", org: "CBi ChinaBridge", gained: "从单个产品，走向用户旅程与服务系统" },
    { discipline: "数字产品设计与管理", org: "Capgemini 凯捷咨询", gained: "协调业务、产品、技术与组织之间的关系" },
    { discipline: "企业 AI 体验与工作流设计", org: "BCG 波士顿咨询", gained: "定义模型如何进入真实业务：AI 负责什么，人负责什么" },
  ],
  nowLabel: "现在",
  statements: [
    "在 BCG，我开始真正面对企业数字化中最难的部分：一线愿不愿意用，管理层是否相信它能创造价值，IT 与数据团队能否支撑，以及哪些事该由 AI 辅助，哪些决定必须交还给人。",
    "我的工作不是训练模型，而是厘清 AI 和人的分工：用户怎样理解模型输出，何时需要人工判断，系统如何建立信任、收集反馈、持续改进。面对能力仍在变化的模型，我会先做原型，观察人和模型如何协作，再不断调整两者的边界。这套方法来自工业设计，至今仍然有效。",
  ],
}

export const galleryConfig: GalleryConfig = {
  sectionLabel: "精选作品 · SELECTED WORK",
  title: "四个 AI 产品，一条线索",
  lede: "AI 起草，人定稿。第一个可以直接看它运转：向下滚动，演示随之推进。",
  exhibitIds: ["briefing-agent", "nora-hiring", "ai-short-drama"],
  exhibitDemoLabel: "上手试玩",
  exhibitReadLabel: "阅读案例",
  exhibitRoleLabel: "角色",
  archiveLabel: "更多项目 · MORE PROJECTS",
  archiveTitle: "更多项目",
  projects: [
    {
      id: "manufacturing-copilot",
      title: "智造 Copilot",
      location: "上海",
      year: "2024",
      image: "images/cases/factory-ai-copilot.jpg",
      subtitle: "两个问题，验证一种人机分工。",
      meta: [
        { label: "角色", value: "UX Lead" },
        { label: "客户", value: "某头部 EMS 制造商" },
        { label: "领域", value: "企业 AI · 智能制造" },
        { label: "周期", value: "3 个月" },
        { label: "成果", value: "PoC 通过客户验证并被正式立项" },
      ],
      sections: [
        {
          label: "项目背景",
          statement: "「GenAI 可以改善哪些生产场景？」——这个命题缺少用户、任务与责任边界，无法直接进入设计。",
          paragraphs: [
            "客户是一家全球头部 EMS 制造商。2024 年初，产品类型、生产设备与制造流程日益复杂，长期依赖资深人员经验的生产管理方式开始吃紧——客户希望探索生成式 AI 的切入点，但带来的命题非常宽泛：没有指明服务哪类角色、解决哪个任务、需要什么数据、AI 承担什么责任。",
            "作为 UX Lead，我参与做的第一件事，是把「以技术为中心」的提问转化为「以任务为中心」的提问：哪个角色在完成哪个任务时，因为什么信息或判断缺口而低效，AI 是否是合适的解法？",
          ],
        },
        {
          label: "研究发现",
          statement: "真正的瓶颈不是缺少问答工具，而是判断者拿不到完整、可信的任务上下文。",
          paragraphs: [
            "数周的现场研究覆盖了一线操作员、工程师、生产管理与设备维修人员。发现收敛为四条，彼此独立、合起来覆盖了生产判断的全部环节：其一，数据与知识分散——生产数据、设备信息、流程文档与历史经验散落在多个来源，缺少统一的任务上下文；其二，经验高度依赖个人——关键判断掌握在少数资深员工手中，难以系统化复用；其三，问题处理链路复杂——现场异常需要操作员、工程师、维修人员与管理者接力，信息在传递中层层损耗；其四，学习成本约束——一线无法承担复杂软件的学习曲线，新工具必须嵌入现有工作任务，而不是增加一套额外流程。",
          ],
        },
        {
          label: "场景筛选",
          statement: "按四维框架而非技术亮点排序，排产与调参成为互补的双试点。",
          paragraphs: [
            "评估框架只回答两组问题。值不值得做：用户任务价值——是否高频、是否明显低效、是否依赖经验；业务价值——能否减少停机与返工、能否跨产线复用。能不能做：数据成熟度——数据是否可及、可用、可关联到具体生产上下文；技术与风险可行性——错误后果是否可控、输出能否人工复核。场景优先级由业务、技术与项目团队共同确认。",
            "结论是一个互补的双试点：生产排产验证「方案推荐型 Copilot」——多约束协调任务，AI 汇总上下文、识别冲突、生成候选方案并解释取舍；工艺调参验证「专业知识辅助型 Copilot」——经验密集型知识任务，AI 检索相似案例、给出参数区间与依据。一个回答宏观资源协调，一个回答微观工艺优化，共同验证生产 Copilot 能否向更多任务扩展。",
            "同样重要的是不做什么：自动停线与直接控制设备不在第一阶段。PoC 要验证的不是最高自动化，而是 AI 能否提供可信、可复核、能嵌入现有工作流的建议。",
          ],
        },
        {
          label: "工作流设计",
          statement: "工作流被切成清晰的两半：AI 对上下文负责，人对决定负责。",
          paragraphs: [
            "以设备故障诊断为例。传统流程里，一次异常要经过描述问题、联系工程师、查设备资料、找历史案例、检查状态、提出候选原因、决定维修动作的长链条；重新设计的 Copilot 工作流把这条链分成两半——AI 聚合设备与任务上下文、检索文档与历史案例、生成候选原因与排查顺序、展示依据与来源；人核实现场情况、判断建议是否适用、批准维修或调参动作，并对最终生产决策负责。",
            "对话只是入口，不是产品的全部。界面上还必须有任务上下文、来源引用、风险提示、影响范围、人工确认节点与结果留痕——每一次采纳与否决连同理由回填知识库，沉淀为组织可复用的经验。否则用户得到的只是一个看起来聪明、却无法承担生产任务的通用问答工具。",
          ],
        },
        {
          label: "项目成果",
          statement: "PoC 验证的是协作方式与实施可行性，而不是业务数字。",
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
      subtitle: "从一句说不清的需求，到一页经得起质询的演示稿。",
      meta: [
        { label: "角色", value: "Product Lead" },
        { label: "客户", value: "头部咨询公司 · 内部产品" },
        { label: "领域", value: "AI 工作流 · 演示生产" },
        { label: "成果", value: "设计产能与一致性提升" },
      ],
      sections: [
        {
          label: "项目背景",
          statement: "返工的根源不在执行，而在需求从未被说清楚。",
          paragraphs: [
            "项目源于内部制作团队的真实痛点：咨询团队提需求时常常说不清楚——是改格式、做美化，还是整页重做，设计师只能靠猜，于是反复返工，甚至收到投诉。",
          ],
        },
        {
          label: "核心痛点",
          statement: "时间的去向揭示了答案：最耗时的不是构思，而是重复执行。",
          paragraphs: [
            "我由此展开内部访谈，进一步发现：演示文稿生产中最耗时的并非内容构思，而是需求简报、版式调整、截图重建与质量检查等重复性工作。",
          ],
        },
        {
          label: "主要用户",
          statement: "一个工具要服务三类人，而他们对同一个 AI 的期待天然不同。",
          paragraphs: [
            "调研中我还发现，这个工具难在要同时服务三类诉求完全不同的人。初级的 Associate 只想把 PL 定好方向的片子，快速打磨到能上台的程度——他们的日常就是写片子、做美化这些基础活；稍有阅历的 Consultant 想把自己的洞察快速变成一页结构清楚的片子——单页用什么模板、数据怎么可视化、多页之间逻辑怎么咬合——好让 PL 满意；而更高阶的 PL（项目负责人）和 Principal，背着业绩指标、握着资源分配权，他们在意的是叙事和切入点够不够有说服力，能不能让客户买单、回单，回应合伙人的要求。三类人站在不同的维度上思考，对同一个 AI 的期待天然不同——设计必须把三种需求分别照顾好，而不是给一个谁都不太满意的平均答案。",
          ],
        },
        {
          label: "设计理念",
          statement: "AI 介入沟通与执行，人保留判断与拍板。",
          paragraphs: [
            "AI 的第一层介入在 briefing 本身：咨询团队只需倒入已有的想法与素材，AI 会主动澄清缺失信息——这页给谁看、要支撑什么论点、数据在哪里——把模糊需求整理成一份双方确认的结构化简报。返工的根源是沟通不清，那就让「说清楚」发生在动手之前。",
            "简报确认后进入生成层：AI 以核心论点先行组织叙事，把咨询团队的既有洞察展开为结构清晰、逻辑缜密、内容饱满的一页初稿，版式自动对齐企业模板库，且全程可继续编辑——不是替人写完，而是让人从一个 80 分的起点开始改。三类人的需求在这里分别得到照顾：对 Associate，AI 接管版式与语言的基础打磨；对 Consultant，AI 推荐合适的单页模板与数据可视化形式，并梳理多页之间的逻辑关系；对 PL 与 Principal，AI 呈现清晰的叙事骨架，供其打磨切入点与信服力。",
            "人的位置被显式标注：核心论点由顾问拍板，高价值页面标出「需人工确认」，版式方案由人选而非 AI 选，终稿由设计师质检把关。",
          ],
        },
        {
          label: "项目成果",
          statement: "交付的不是一个工具，而是一种可复制的生产能力。",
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
      id: "nora-hiring",
      title: "海纳 HireNow",
      location: "上海",
      year: "2024",
      image: "images/cases/nora-hiring.jpg",
      subtitle: "同一份简历，雇主与求职者看到不同的可能。",
      meta: [
        { label: "角色", value: "产品体验设计" },
        { label: "客户", value: "海纳 HireNow · 高瓴资本领投初创" },
        { label: "领域", value: "双边平台 · AI 匹配" },
        { label: "成果", value: "双边核心体验从 0 到 1 落地" },
      ],
      sections: [
        {
          label: "项目背景",
          statement: "匹配效率的缺失是双边的：雇主触达不到人，求职者等不到回音。",
          paragraphs: [
            "海纳 HireNow 想解决的是海外技术岗招聘里的匹配效率：海外雇主很难触达合适的中国技术人才，而求职者的简历往往石沉大海。",
          ],
        },
        {
          label: "核心痛点",
          statement: "双边平台的体验必须两端同时成立——一端失衡，另一端就会枯竭。",
          paragraphs: [
            "所谓双边平台，就是一边连着雇主、一边连着求职者。它最难的地方在于：两端的体验必须同时成立，任何一端失衡，另一端的供给就会枯竭。",
          ],
        },
        {
          label: "主要用户",
          statement: "两端的焦虑完全不同：雇主要的不是更多简历，求职者要的不是更多渠道。",
          paragraphs: [
            "两端的人，焦虑完全不同。雇主侧是海外招聘团队：筛人成本高，面对来自中国的候选人天然隔着一层信任——他们需要的不是更多简历，而是看得懂判断依据的推荐；求职者侧是中国技术人才：简历投出后杳无音讯、不知道差距在哪、也不知道该往哪努力——他们需要的不是又一个投递渠道，而是透明与方向感。设计必须让两端同时被说服。",
          ],
        },
        {
          label: "设计理念",
          statement: "可解释换雇主的信任，透明换求职者的耐心。",
          paragraphs: [
            "雇主端，我围绕「可解释的匹配」设计：每位候选人都附带匹配分与依据，雇主可以查看档案，也可以一键否决——每一次否决都在回流训练推荐模型；招聘漏斗（已邀请 / 待回复 / 不合适）第一次变得实时可见。求职者端，核心是让等待变得透明：Skill Map 竞争力雷达让人看清自己的位置，海纳自动代投并追踪每份申请的状态，职业 Agent 则把「海投」变成一场有方向的对话。",
            "人的判断始终是系统的中心：匹配分是 AI 的把握，而不是 AI 的决定——雇主的每一次采纳与否决，都在定义模型的下一轮推荐。",
          ],
        },
        {
          label: "项目成果",
          statement: "从 0 到 1 落地的双边体验：雇主敢信，求职者敢等。",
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
        { title: "否决即训练", rationale: "「Not a Fit」必须给出理由，每个理由都映射到一个维度的权重提升——Rate too high 抬升薪酬匹配、Not senior enough 抬升经验、Timezone mismatch 抬升时区重叠，相似档案在该维度同步被修剪。全池总分实时重算，档案里的维度棒也跟着变，并以「HireNow learned」显式告知模型学到了什么。" },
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
      subtitle: "让体验价值有据可量。",
      meta: [
        { label: "角色", value: "高级体验策略顾问" },
        { label: "客户", value: "某全球数字科技企业 · 研究院" },
        { label: "领域", value: "体验策略 · 度量体系" },
        { label: "成果", value: "战略提案 · 未落地" },
      ],
      sections: [
        {
          label: "项目背景",
          statement: "「好的体验」没有统一定义——管理层无法横向比较，团队没有共同证据。",
          paragraphs: [
            "2023 年，一家全球数字科技企业旗下的研究院，希望为一款处于战略转型期的核心产品，建立一套兼顾业务目标与用户体验的衡量体系。当时不同业务团队对「好的用户体验」缺乏统一定义——指标、数据来源与评价方法各自为政，管理层无法横向判断体验表现，产品团队也没有统一的证据来识别问题、验证改版。",
          ],
        },
        {
          label: "项目性质",
          statement: "本案例呈现的是一套完整的策略思考，而非上线成果——边界必须先说清楚。",
          paragraphs: [
            "这是一段为期约 4 周的阶段性战略交付：我作为高级体验策略顾问，负责利益相关者访谈、研究洞察归纳、体验指标框架设计与试点方案设计。项目最终因客户预算调整止步于提案阶段，未进入实施与追踪——因此本案例呈现的是一套完整的策略思考，而非上线成果。",
          ],
        },
        {
          label: "核心挑战",
          statement: "四个难点必须同时成立：可比、长期、统一、差异。",
          paragraphs: [
            "要建立这样一套体系，需要同时克服四个难点。可比性：体验的收益与成本必须换算成统一的单位，权衡才谈得上合理；长期性：A/B 测试与用户调研只能看到短期行为变化，而体验恶化导致的流失，是长达数月的潜移默化；统一性：一套体系要覆盖所有业务与人群，又不能因指标过多而无法落地、监测与整改；差异性：流失一个高价值用户与流失一个低活跃用户，代价完全不同。",
          ],
        },
        {
          label: "设计理念",
          statement: "双层框架加一条传导链，把体验翻译成商业价值。",
          paragraphs: [
            "方案是一套双层 UX 衡量框架：通用指标保证跨业务可比，场景化指标保留各业务的特殊性。两层之间由一条传导链组织——产品维度指标作为自变量，影响短期体验满意度，预测长期体验满意度，最终折算为商业价值；用经典的广义线性模型建立可解释的量化关系，而不是一个黑盒分数。",
            "为了让框架站在扎实的起点上，我们先做了一轮密集的桌面研究与专家访谈：拆解国内外对标产品的核心场景、关联指标与埋点方式，梳理其商业模式与内部决策流程，建起覆盖业务指标、体验满意度指标与产品指标的指标池，再按「结果指标」与「重要抓手指标」分级。红线先于优化：无论商业目标如何，总有一些不会被动摇的体验底线，被明确写进体系。",
          ],
        },
        {
          label: "项目成果",
          statement: "4 周交付完整框架与看板示例，但未经真实数据验证——这是本案例诚实的边界。",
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
      subtitle: "让可信的数据，真正进入每个人的工作。",
      meta: [
        { label: "角色", value: "产品与体验设计" },
        { label: "客户", value: "L'ORÉAL 欧莱雅" },
        { label: "领域", value: "数据平台 · 知识赋能" },
        { label: "成果", value: "数据处理时间最高 -50%" },
      ],
      sections: [
        {
          label: "背景与挑战",
          statement: "数据分散在 56 个来源，员工的时间花在收集与核对上，而不是用数据做决策。",
          paragraphs: [
            "欧莱雅的企业数据分散在 56 个来源、20 余套口径不一的数据集里，员工每月要花费大量时间收集、清洗与核对。项目目标很明确：以共享域数据集（SDDS）为底座，让全公司的员工真正把数据用起来。",
          ],
        },
        {
          label: "设计与用户",
          statement: "数据素养不是平台之外的事——培训体系被直接植入产品。",
          paragraphs: [
            "我把用户分为三类——普通业务用户、进阶用户与数据专家——并为每类人设计了个性化的学习路径，将培训体系直接植入平台的学习中心（Learning Center）。数据素养不再是平台之外的事。",
          ],
        },
        {
          label: "项目成果",
          statement: "统一门户上线后，每人每月的数据处理时间减半。",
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
      subtitle: "把 CRM 带到医药代表的现场。",
      meta: [
        { label: "角色", value: "UX/UI 设计师" },
        { label: "客户", value: "AstraZeneca 阿斯利康" },
        { label: "领域", value: "移动 CRM · 医药数字化" },
        { label: "成果", value: "统一 14 类用户的移动业务平台" },
      ],
      sections: [
        {
          label: "背景与挑战",
          statement: "代表的核心工作场景不在办公桌前，而系统恰恰只活在 PC 上。",
          paragraphs: [
            "2021 年，阿斯利康上海找到我们，希望为医药代表打造一款移动 CRM。当时的系统建在 PC 端 Salesforce 架构上：外出拜访时查不了客户、日程不明、审批进度不透明——代表的核心工作场景，恰恰都不在办公桌前。",
          ],
        },
        {
          label: "设计与用户",
          statement: "方案围绕代表真实的一天展开，而不是围绕系统的功能清单。",
          paragraphs: [
            "我们对旧系统做了完整的设计走查，提炼出四大痛点，随后为 5 个核心业务部、14 类用户设计了完整的用户旅程与功能流程，并与利益相关者反复验证、迭代。最终方案围绕代表的一天展开：个人主页聚合 KPI 与常用功能，客户管理支持置顶与潜力分级，待办审批双向透明；再加上面向高流动团队的帮助中心。",
          ],
        },
        {
          label: "项目成果",
          statement: "第一次，代表的核心工作在手机上就能完成。",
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
      subtitle: "让系统顺着销售的工作方式运转。",
      meta: [
        { label: "角色", value: "产品与体验设计" },
        { label: "客户", value: "HIKVISION 海康威视" },
        { label: "领域", value: "企业系统重设计 · 零售数字化" },
        { label: "成果", value: "端到端销售流程重构" },
      ],
      sections: [
        {
          label: "背景与挑战",
          statement: "系统为管控而建，销售被迫适应系统，断点与返工每天都在发生。",
          paragraphs: [
            "这套门店系统服务于波罗的海三国的本地团队，却沿用了以运营管控为主的 SAP 使用方式。系统的重心在运营审核、流程管控和后台数据维护，页面与节点也按内部职能来组织；销售到门店前、与客户沟通时和成交后，面对的却是一条连续的业务链。报价、下单、支付和发货彼此相连，但必要的信息和动作分散在不同环节，销售必须在系统规则、客户问题和现场节奏之间来回切换。",
            "一线员工觉得这套系统难用，并非只因操作步骤多。任何信息不完整、状态不同步或审批滞后，都会卡住后续动作，销售需要重复核对、补填和追问，客户又看不到下一步会发生什么。为了完成一笔订单，销售不得不先理解后台式的界面和流程语言，系统没有帮助他们推进交易，反而增加了每天的沟通与返工成本。",
          ],
        },
        {
          label: "设计与用户",
          statement: "把复杂的 SAP/WMS 留在后台，前端围绕销售任务来组织。",
          paragraphs: [
            "设计的切入点，是将 SAP 与 WMS 的复杂规则和数据能力留在后台，转化为波罗的海三国销售人员看得懂、用得顺的销售前端。我们从差距分析入手，重新梳理前台销售场景、中台数据能力与后端系统的分工，再沿着报价、下单、支付与发货三条主线，绘制以销售工作节奏为中心的端到端旅程与信息架构。每个页面只保留当前任务需要的信息，让关键内容一屏读完。",
          ],
        },
        {
          label: "项目成果",
          statement: "销售流程第一次围绕「帮销售成单」而非「替公司管人」运转。",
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
      subtitle: "把「AI 起草，人定稿」做成一条可运行的生产线。",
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
          statement: "在企业项目里，我画了八年人机分工的边界——这一次，我想亲手把它做成能跑的产品。",
          paragraphs: [
            "AI 短剧是我长期关注的内容形态：生成式模型让「一个人做一部剧」第一次变得可以想象，但市面上的工具大多停留在单次生成——输入提示词，得到一段视频，然后呢？真正的短剧生产是一个连续过程：故事、角色、分镜、镜头、时间线、导出，每一步都建立在上一步的结果之上。",
            "咨询项目的交付通常止步于方案与 PoC，边界画在文档和原型里。这个个人项目是我的自证：「AI 起草，人定稿」这套方法论，能不能由一个人端到端地做成真实产品——从一句话的故事想法，到一支可播放的 60 秒短剧。",
          ],
        },
        {
          label: "核心命题",
          statement: "真正的问题不是「AI 能不能生成画面」，而是「生成的内容如何进入一条可控的生产线」。",
          paragraphs: [
            "AI 生成天然不确定：同一个提示词，每次结果都不同。而生产要求确定：版本不可变、修改可比较、失败可恢复、每次变更可审计。矛盾就在这里——把不确定的模型，直接接进需要确定性的生产过程，得到的不是生产力，是混乱。",
            "所以产品的骨架不是生成模型，而是围绕模型建立的生产秩序：Brief、方案、角色、分镜、时间线、导出，全部是不可变的版本实体；任务机制保证不重复执行、不丢失、可恢复；每一次批准、否决与回滚都留痕。模型可以随时更换，秩序不变。",
          ],
        },
        {
          label: "工作流设计",
          statement: "整条流水线被切成五道人工批准门：AI 负责起草每一道工序，人决定是否放行。",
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
          statement: "在创意工具里，工程的正确性就是体验的可信度。",
          paragraphs: [
            "一次视频生成可能要十分钟。用户敢不敢把这段时间交给系统，取决于系统的每个承诺是否被兑现：任务中心把「已用时」与「参考预估」分开展示——一个是每秒更新的真实计时，一个是明确标注的猜想；进度通过 SSE 持续推送，断线可续传；取消与失败时，实体状态和积分预留安全恢复。",
            "进程重启后任务自动恢复，同一份输入产出同一份结果的确定性 Mock 让全链路可测试。这些用户看不见的工程决定，最终都变成用户看得见的信任。",
          ],
        },
        {
          label: "项目成果",
          statement: "一个人，一套方法论，一条跑通的生产线。",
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
        "面向财富 500 强客户开展企业 AI 与数字化转型项目，覆盖制造、金融和保险。近两年聚焦企业 AI 工作流体验设计，以及 AI 创意工作流的搭建与优化，从发现机会到验证 PoC，负责体验策略与产品设计。",
      logoPath: "images/logos/bcg.svg",
    },
    {
      period: "2020 — 2022",
      company: "Capgemini 凯捷咨询",
      role: "高级数字产品经理 II",
      location: "上海",
      summary:
        "主导四个多市场企业数字产品的发现与交付，横跨地产、汽车、零售与医药行业。入职 18 个月晋升，并主持公司年会。",
      logoPath: "images/logos/capgemini.svg",
    },
    {
      period: "2019 — 2020",
      company: "CBi ChinaBridge",
      role: "UX 与服务设计策略师",
      location: "上海",
      summary:
        "以用户研究、旅程地图与服务蓝图驱动 B2B 创新，主持跨职能共创工作坊，完成从概念到原型验证的闭环。",
      logoPath: "images/logos/cbi.png",
    },
    {
      period: "2016 夏",
      company: "frog Design",
      role: "设计实习生",
      location: "美国",
      summary:
        "大三暑假，在传奇设计工作室 frog 实习，参与产品与体验设计项目，第一次接受真正的职业化设计训练。",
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
    { name: "鸿海集团", industry: "智能制造" },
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
  heroTitle: "从秦淮河边，到黄浦江畔",
  scrollHint: "向下滚动，沿这条路走一遍",
  cities: [
    {
      id: "nanjing",
      name: "南京",
      latin: "NANJING",
      year: 1994,
      caption: "起点。故事开始的地方。",
      coords: "32.06°N 118.80°E",
    },
    {
      id: "raleigh",
      name: "罗利",
      latin: "RALEIGH",
      year: 2011,
      caption: "第一次远行，落在美国东岸。",
      coords: "35.78°N 78.64°W",
    },
    {
      id: "sanfrancisco",
      name: "旧金山",
      latin: "SAN FRANCISCO",
      year: 2013,
      caption: "CCA 的工业设计训练：系统思考，快速原型。",
      coords: "37.77°N 122.42°W",
    },
    {
      id: "shanghai",
      name: "上海",
      latin: "SHANGHAI",
      year: 2018,
      caption: "回来，把设计带进真实的商业世界。",
      coords: "31.23°N 121.47°E",
    },
  ],
  presentLabel: "至今",
  clusterLabel: "起点与终点 · 相距约 300 公里",
  bioLabel: "关于 · ABOUT",
  bioTitle: "华临风",
  bioParagraphs: [
    "旅美多年的设计师，现就职于 BCG。八年里，设计的对象从实体产品变成了组织与人机协作的方式，但尺度从未改变——始终以人为尺度，把复杂的系统变成人能够理解、信任、并真正愿意使用的体验。",
    "辗转于南京与美国东西两岸之间，我身上长出了两种看世界的方式：东方教我整体与分寸——体察关系、尊重留白；西方教我实证与坦率——追问逻辑、让每一个声音被听见。它们在我身上不是折中，而是互为校准。",
    "这种双重性也落进了我的设计观：既敬畏系统的复杂，也坚持人的具体。我相信好的体验像好的待客之道，周到而克制；技术越强大，越应该让人从容，而不是让人渺小。如今专注企业 AI 体验与工作流设计，正是这个信念最具体的实践——让 AI 与人各就其位。",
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
  teaserLine: "从南京到上海，途经罗利与旧金山。在职业履历之前，先有一段跨太平洋的旅程。",
  teaserCta: "走进我的旅程",
}

export const footerConfig: FooterConfig = {
  visionText:
    "做设计八年，我最在意的反馈从来不是「好看」，而是用户轻声说一句：「原来如此。」如果你也在做需要被真正使用的产品，期待和你聊聊。",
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
  koraDemoLabel: "交互式 Demo · 打开候选人档案，或和海纳聊聊",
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
  sectionLabel: "企业 AI · 智能制造 / 某头部 EMS 制造商",
  title: "智造 Copilot，正在运转",
  caption: "向下滚动，看一个宽泛的命题，如何落成一次可信的人机协作。",
  scenes: [
    "客户的命题很宽泛：GenAI 能改善哪些生产场景？",
    "四维框架筛出试点——调参，是经验最密集的一环。",
    "调取工艺曲线、检索历史案例、比对工艺窗口。",
    "建议附带依据——命中率、影响范围、风险提示。",
    "一线可以追问，AI 必须给出可验证的回答。",
    "采纳与否决都留痕回流——决定，永远在人手上。",
  ],
  ctaLabel: "查看完整案例",
  skipLabel: "跳过演示",
}

export const agentMethodConfig: AgentMethodConfig = {
  eyebrow: "方法 · HOW I DESIGN AGENTS",
  title: "我如何设计 Agent",
  intro: "我的工作不是训练模型，而是厘清 AI 和人的分工。下面六条原则，每一条都是真实项目里的一个设计决策。",
  loopLabel: "一次可信的人机协作",
  loop: [
    { key: "上下文", detail: "调取数据、文档与历史案例" },
    { key: "建议", detail: "附带依据、把握与风险" },
    { key: "判断", detail: "人来采纳、追问或否决" },
    { key: "回流", detail: "每次决定留痕，系统变准" },
  ],
  sourceLabel: "出自",
  principles: [
    { projectId: "manufacturing-copilot", decision: "能否决，才敢采纳" },
    { projectId: "nora-hiring", decision: "否决即训练" },
    { projectId: "ai-short-drama", decision: "草稿与事实分离" },
    { projectId: "briefing-agent", decision: "返工的根源是沟通不清" },
    { projectId: "manufacturing-copilot", decision: "进度是可预期的承诺" },
    { projectId: "ai-short-drama", decision: "失败要诚实" },
  ],
  toolkitLabel: "AI 工作台 · HANDS-ON",
  toolkitTitle: "亲手用过，才知道边界在哪里",
  toolkitIntro: "按任务给模型分工，而不是押注一个模型。",
  toolkit: [
    { name: "Codex", detail: "审阅后端代码。" },
    { name: "Claude", detail: "每天重度使用的主力工具，负责前端开发。设计时常加载 Impeccable 与 frontend-design 两个 skill，相当于给 agent 一套设计系统：不加约束，它会重复造轮子，字号、颜色一页一个样；有了规则，产出才前后一致，我只做取舍与定稿。" },
    { name: "Gemini", detail: "写文案。" },
    { name: "Harness · Skills", detail: "经常用 DeepSeek harness 编写插件。模型给出能力上限，harness 里的工具、skills 与权限，决定 agent 实际能做什么。" },
    { name: "本地模型", detail: "自己部署并运行开源模型。选型偏好混合专家（MoE）：每个 token 只激活少数专家，推理快；配合量化，把部分专家放到内存里，中端显卡也跑得动。" },
    { name: "ComfyUI", detail: "用节点工作流搭建生图与视频生成管线。" },
    { name: "剧创 AI", detail: "独立设计并全栈开发：从一句话到可播放短剧的完整闭环。", projectId: "ai-short-drama" },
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
    { label: "他的设计理念是什么？", prompt: "临风的设计理念是什么？它如何体现在项目里？" },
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
