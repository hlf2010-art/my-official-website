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
  descriptionLine1: string
  descriptionLine2: string
  ctaText: string
  ctaTargetId: string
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

export interface ProjectData {
  id: string
  title: string
  location: string
  year: string
  image: string
  subtitle: string
  meta: ProjectMeta[]
  paragraphs: string[]
}

export interface GalleryConfig {
  sectionLabel: string
  title: string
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

export interface ExperienceConfig {
  sectionLabel: string
  title: string
  jobs: JobItem[]
  resumeLabel: string
  resumePath: string
}

export interface FooterEntry {
  text: string
  href?: string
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
  disclaimer: string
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
    { label: "理念", targetId: "philosophy" },
    { label: "作品", targetId: "gallery" },
    { label: "领域", targetId: "mediums" },
    { label: "经历", targetId: "experience" },
    { label: "联系", targetId: "footer" },
  ],
}

export const heroConfig: HeroConfig = {
  wordmarkText: "LINFENG 华临风",
  eyebrow: "EXPERIENCE DESIGNER @ BCG",
  titleLine1: "设计，",
  titleLine2: "被感知。",
  descriptionLine1: "八年企业级体验设计，专注 AI 与商业转型。",
  descriptionLine2: "让复杂的系统，最终以简单示人。",
  ctaText: "进入作品",
  ctaTargetId: "gallery",
}

export const philosophyConfig: PhilosophyConfig = {
  eyebrow: "PHILOSOPHY",
  title: "少则得",
  body: "我的训练始于 CCA 的工业设计，如今在 BCG 从事体验策略。八年过去，关心的问题始终如一：人究竟需要什么样的体验。好的界面近乎隐形，使用者不会察觉它的存在，只觉得一切顺理成章。",
  rollingWords: ["EMPATHY", "CLARITY", "RHYTHM", "SYSTEM", "DELIGHT"],
  avatarPath: "images/avatar.jpg",
}

export const galleryConfig: GalleryConfig = {
  sectionLabel: "FEATURED WORKS / 精选作品",
  title: "作品",
  projects: [
    {
      id: "manufacturing-copilot",
      title: "智造副驾",
      location: "上海",
      year: "2024",
      image: "images/project-1.jpg",
      subtitle: "让 AI 的建议，经得起一线经验的审视。",
      meta: [
        { label: "角色", value: "UX Lead" },
        { label: "客户", value: "头部 EMS 制造商" },
        { label: "领域", value: "企业 AI · 智能制造" },
        { label: "成果", value: "决策周期缩短约 30%" },
      ],
      paragraphs: [
        "客户是一家全球领先的 EMS 制造商。项目之初，我用数周时间走访车间与办公室，梳理出值得引入 AI 的场景：工艺调优、生产排程、设备诊断与知识复用，再依据用户价值、业务影响与数据准备度排定优先级。",
        "随后，我与生产、IT、数据及工程团队共同绘制端到端的人机决策流程。原则只有一条：AI 的每项建议都必须可解释、可追溯，人随时可以推翻。车间自有其秩序，得不到一线信任的建议，再准确也无法落地。",
        "最终，这些能力被转译为高管可直接决策的交互原型与 PoC 叙事，试点顺利获批，相关决策周期缩短约 30%。",
      ],
    },
    {
      id: "briefing-agent",
      title: "简报智能体",
      location: "上海",
      year: "2026",
      image: "images/project-4.jpg",
      subtitle: "把碎片素材，变成有逻辑的高管叙事。",
      meta: [
        { label: "角色", value: "Product Lead" },
        { label: "客户", value: "头部咨询公司 · 内部产品" },
        { label: "领域", value: "AI 工作流 · 演示生产" },
        { label: "成果", value: "设计产能与一致性提升" },
      ],
      paragraphs: [
        "项目始于对咨询与设计团队的内部访谈。我们发现，演示文稿生产中最耗时的并非内容构思，而是需求简报、版式调整、截图重建与质量检查等重复性工作。",
        "我由此设计了一条 AI 工作流：将零散素材自动整理为结构清晰、可继续编辑的初稿；高价值页面的决策权，始终留在人手中。",
        "从产品概念、服务模型到 PoC 路线图，均由我主导制定。它的价值在于可复制：设计产能与交付一致性，不再依赖个体状态。",
      ],
    },
    {
      id: "hiring-platform",
      title: "跨境招聘云",
      location: "上海",
      year: "2025",
      image: "images/project-3.jpg",
      subtitle: "合规和效率，不用二选一。",
      meta: [
        { label: "角色", value: "UX Lead" },
        { label: "客户", value: "风投支持的 AI 初创" },
        { label: "领域", value: "跨境招聘 · 合规科技" },
        { label: "成果", value: "招聘周期预计缩短 25%" },
      ],
      paragraphs: [
        "跨境招聘的核心矛盾，在于合规的严谨与招聘的效率。我的做法是将二者作为同一件事来设计：合规流程足够顺畅，效率便随之而来。",
        "我将推荐与风险审查的每一步设计为可解释的流程：AI 给出判断，亦须给出依据。创始人、HR 与合规团队由此围绕同一份 PoC 范围，迅速达成共识。",
        "方案最终获得 PoC 批准，并帮助这家初创确立了产品定位。据测算，端到端招聘周期可缩短 25%。",
      ],
    },
  ],
}

export const mediumsConfig: MediumsConfig = {
  sectionLabel: "领域 PRACTICE",
  items: [
    {
      cn: "体验策略",
      en: "STRATEGY",
      description:
        "用户与市场研究、旅程地图、服务蓝图、价值主张设计。把模糊的机会，转译为团队可以决策的方案。",
    },
    {
      cn: "企业 AI",
      en: "ENTERPRISE AI",
      description:
        "场景筛选、人机协作流程、PoC 至 MVP 的路线图。目标始终如一：让 AI 真正融入组织的工作方式。",
    },
    {
      cn: "叙事沟通",
      en: "STORYTELLING",
      description:
        "高管叙事、工作坊引导、复杂系统的可视化表达。让复杂的议题，成为所有人可以共同决策的语言。",
    },
    {
      cn: "服务设计",
      en: "SERVICE DESIGN",
      description:
        "端到端的服务概念设计与跨团队协同。从机会发现到 PoC 验证，推动方案真正落地。",
    },
  ],
}

export const experienceConfig: ExperienceConfig = {
  sectionLabel: "经历 EXPERIENCE",
  title: "经历",
  jobs: [
    {
      period: "2022 — 至今",
      company: "BCG 波士顿咨询",
      role: "Senior Experience Designer",
      location: "上海",
      summary:
        "面向财富 500 强客户的企业 AI 与数字化转型项目，覆盖制造、金融与保险行业。从机会发现到 PoC 验证，负责体验策略与产品设计。",
      logoPath: "images/logos/bcg.svg",
    },
    {
      period: "2020 — 2022",
      company: "Capgemini 凯捷咨询",
      role: "高级数字产品经理 II",
      location: "上海",
      summary:
        "主导四个多市场企业数字产品的发现与交付，横跨地产、汽车、零售与医药行业。入职 18 个月晋升。",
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
  ],
  resumeLabel: "下载完整简历",
  resumePath: "resume-linfeng-hua.pdf",
}

export const footerConfig: FooterConfig = {
  visionText:
    "从业八年，我始终在意一种反馈：它无关「好看」，而是使用者近乎无声的「原来如此」。如果你也在做需要被真正使用的产品，期待与你交流。",
  brandName: "HUA LINFENG",
  columns: [
    {
      heading: "联系",
      entries: [
        {
          text: "hualinfeng2020@gmail.com",
          href: "mailto:hualinfeng2020@gmail.com",
        },
        { text: "微信：bananash1208", href: "" },
        { text: "+86 180 5196 0860", href: "tel:+8618051960860" },
      ],
    },
    {
      heading: "认证",
      entries: [
        { text: "NVIDIA · GenAI LLMs", href: "" },
        { text: "Azure AI Fundamentals", href: "" },
        { text: "BCG · GenAI Fluency", href: "" },
      ],
    },
    {
      heading: "驻地",
      entries: [{ text: "中国 · 上海\nCCA 工业设计学士\n辅修交互设计" }],
    },
  ],
  copyright: "© 2026 HUA LINFENG · 华临风",
  videoPath: "",
}

export const projectDetailConfig: ProjectDetailConfig = {
  backLabel: "← 返回",
}

export const chatConfig: ChatConfig = {
  entryLabel: "与 AI 临风对话",
  panelTitle: "Ask Linfeng",
  panelSubtitle: "AI 分身 · 基于真实资料回答",
  greeting:
    "你好，我是临风的 AI 分身。关于他的经历、项目与设计理念，都可以问我。",
  placeholder: "问问他的经历、项目或理念…",
  suggestions: [
    { label: "他最擅长什么样的项目？", prompt: "他最擅长什么样的项目？" },
    { label: "「智造副驾」是怎么落地的？", prompt: "详细讲讲智造副驾这个项目是怎么落地的？" },
    { label: "他的设计理念是什么？", prompt: "临风的设计理念是什么？它如何体现在作品里？" },
  ],
  leadTitle: "想直接联系他本人？",
  leadBody: "招聘、合作或只是聊聊设计——临风通常会在一两天内回复。",
  errorText: "网络有些不稳定，请再试一次。",
  disclaimer: "AI 基于临风的真实资料生成，仅供参考。",
}

export function getProjectById(id: string): ProjectData | undefined {
  return galleryConfig.projects.find((p) => p.id === id)
}
