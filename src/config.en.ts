import type {
  SiteConfig,
  NavigationConfig,
  HeroConfig,
  PhilosophyConfig,
  GalleryConfig,
  MediumsConfig,
  ExperienceConfig,
  FooterConfig,
  ProjectDetailConfig,
  ChatConfig,
  ProjectData,
} from './config'

export const siteConfig: SiteConfig = {
  language: "en",
  siteTitle: "Linfeng Hua — Senior Experience Designer @ BCG",
  siteDescription:
    "Portfolio of Linfeng Hua, Senior Experience Designer at BCG. Eight years designing enterprise AI and business transformation experiences. BFA Industrial Design, CCA. Based in Shanghai.",
}

export const navigationConfig: NavigationConfig = {
  brandMark: "华",
  links: [
    { label: "Philosophy", targetId: "philosophy" },
    { label: "Works", targetId: "gallery" },
    { label: "Practice", targetId: "mediums" },
    { label: "Experience", targetId: "experience" },
    { label: "Contact", targetId: "footer" },
  ],
}

export const heroConfig: HeroConfig = {
  wordmarkText: "LINFENG HUA",
  eyebrow: "Senior Experience Designer @ BCG",
  titleLine1: "Design,",
  titleLine2: "to be felt.",
  descriptionLine1: "Eight years designing enterprise experiences, focused on AI and business transformation.",
  descriptionLine2: "Making complex systems feel simple.",
  ctaText: "View Works",
  ctaTargetId: "gallery",
}

export const philosophyConfig: PhilosophyConfig = {
  eyebrow: "PHILOSOPHY",
  title: "Less is more.",
  body: "My training began in industrial design at CCA; today I practice experience strategy at BCG. Eight years on, the question remains the same: what do people truly need from an experience? A good interface is nearly invisible — unnoticed, because everything simply falls into place.",
  rollingWords: ["EMPATHY", "CLARITY", "RHYTHM", "SYSTEM", "DELIGHT"],
  avatarPath: "images/avatar.jpg",
}

export const galleryConfig: GalleryConfig = {
  sectionLabel: "FEATURED WORKS",
  title: "Works",
  projects: [
    {
      id: "manufacturing-copilot",
      title: "Manufacturing Copilot",
      location: "Shanghai",
      year: "2024",
      image: "images/project-1.jpg",
      subtitle: "AI recommendations that stand up to front-line scrutiny.",
      meta: [
        { label: "Role", value: "UX Lead" },
        { label: "Client", value: "Leading EMS manufacturer" },
        { label: "Domain", value: "Enterprise AI · Smart Manufacturing" },
        { label: "Outcome", value: "~30% shorter decision cycles" },
      ],
      paragraphs: [
        "The client was a leading global EMS manufacturer. I began with weeks on the factory floor and in back offices, mapping where AI could genuinely help — process tuning, production scheduling, equipment diagnostics, and knowledge reuse — then prioritized each scenario by user value, business impact, and data readiness.",
        "From there, I worked with production, IT, data, and engineering teams to chart the end-to-end human–machine decision flow. One principle held throughout: every AI recommendation must be explainable, traceable, and overridable. A factory has its own order — a recommendation the front line doesn't trust will never land, however accurate it may be.",
        "These capabilities were ultimately translated into interactive prototypes and a PoC narrative that executives could act on directly. The pilot was approved, and related decision cycles shortened by roughly 30%.",
      ],
    },
    {
      id: "briefing-agent",
      title: "Briefing Agent",
      location: "Shanghai",
      year: "2026",
      image: "images/project-4.jpg",
      subtitle: "From scattered inputs to coherent executive narratives.",
      meta: [
        { label: "Role", value: "Product Lead" },
        { label: "Client", value: "Leading consultancy · Internal product" },
        { label: "Domain", value: "AI Workflow · Presentation Production" },
        { label: "Outcome", value: "Higher throughput & consistency" },
      ],
      paragraphs: [
        "The project began with internal interviews across consulting and design teams. We found that the real time sink in presentation production was never ideation — it was the repetitive work of briefing, layout adjustment, screenshot reconstruction, and quality checks.",
        "I designed an AI workflow that turns fragmented inputs into a structured, fully editable first draft — while decisions on high-value pages always remain in human hands.",
        "I led the product concept, service model, and PoC roadmap end to end. Its value lies in repeatability: design throughput and delivery consistency no longer depend on any individual's form on the day.",
      ],
    },
    {
      id: "hiring-platform",
      title: "Cross-Border Hiring Cloud",
      location: "Shanghai",
      year: "2025",
      image: "images/project-3.jpg",
      subtitle: "Compliance and speed — no longer a trade-off.",
      meta: [
        { label: "Role", value: "UX Lead" },
        { label: "Client", value: "VC-backed AI startup" },
        { label: "Domain", value: "Cross-Border Hiring · Compliance Tech" },
        { label: "Outcome", value: "25% shorter hiring cycle (proj.)" },
      ],
      paragraphs: [
        "The core tension in cross-border hiring lies between rigorous compliance and recruiting speed. My approach was to design them as one problem: make compliance seamless, and efficiency follows.",
        "I designed every step of recommendation and risk review as an explainable flow — wherever the AI passes judgment, it must also show its reasoning. Founders, HR, and compliance teams quickly aligned around a single PoC scope.",
        "The proposal won PoC approval and helped the startup define its product positioning, with the end-to-end hiring cycle projected to shorten by 25%.",
      ],
    },
  ],
}

export const mediumsConfig: MediumsConfig = {
  sectionLabel: "PRACTICE",
  items: [
    {
      cn: "Experience Strategy",
      en: "STRATEGY",
      description:
        "User and market research, journey maps, service blueprints, value proposition design — translating ambiguous opportunities into decisions a team can act on.",
    },
    {
      cn: "Enterprise AI",
      en: "AI",
      description:
        "Use-case selection, human–AI workflows, PoC-to-MVP roadmaps — with one constant goal: AI that truly becomes part of how an organization works.",
    },
    {
      cn: "Narrative & Storytelling",
      en: "NARRATIVE",
      description:
        "Executive narratives, workshop facilitation, and the visualization of complex systems — turning complexity into a language everyone can decide in.",
    },
    {
      cn: "Service Design",
      en: "SERVICE",
      description:
        "End-to-end service concepts and cross-team orchestration — from opportunity discovery to PoC validation, pushing ideas all the way to landing.",
    },
  ],
}

export const experienceConfig: ExperienceConfig = {
  sectionLabel: "EXPERIENCE",
  title: "Experience",
  jobs: [
    {
      period: "2022 — Present",
      company: "BCG · Boston Consulting Group",
      role: "Senior Experience Designer",
      location: "Shanghai",
      summary:
        "Enterprise AI and digital transformation for Fortune 500 clients across manufacturing, finance, and insurance — owning experience strategy and product design from opportunity discovery to PoC validation.",
      logoPath: "images/logos/bcg.svg",
    },
    {
      period: "2020 — 2022",
      company: "Capgemini",
      role: "Senior Digital Product Manager II",
      location: "Shanghai",
      summary:
        "Led discovery and delivery of four multi-market enterprise digital products spanning real estate, automotive, retail, and pharma. Promoted within 18 months.",
      logoPath: "images/logos/capgemini.svg",
    },
    {
      period: "2019 — 2020",
      company: "CBi ChinaBridge",
      role: "UX & Service Design Strategist",
      location: "Shanghai",
      summary:
        "Drove B2B innovation through user research, journey mapping, and service blueprints; facilitated cross-functional co-creation workshops from concept to validated prototype.",
      logoPath: "images/logos/cbi.png",
    },
  ],
  resumeLabel: "Download Full Résumé",
  resumePath: "resume-linfeng-hua.pdf",
}

export const footerConfig: FooterConfig = {
  visionText:
    "Eight years in, the feedback I value most is never about being \u201Cbeautiful\u201D — it is the user's quiet \u201Coh, of course.\u201D If you are building products meant to be truly used, I would love to hear from you.",
  brandName: "HUA LINFENG",
  columns: [
    {
      heading: "Contact",
      entries: [
        {
          text: "hualinfeng2020@gmail.com",
          href: "mailto:hualinfeng2020@gmail.com",
        },
        { text: "WeChat: bananash1208", href: "" },
        { text: "+86 180 5196 0860", href: "tel:+8618051960860" },
      ],
    },
    {
      heading: "Certifications",
      entries: [
        { text: "NVIDIA · GenAI LLMs", href: "" },
        { text: "Azure AI Fundamentals", href: "" },
        { text: "BCG · GenAI Fluency", href: "" },
      ],
    },
    {
      heading: "Based in",
      entries: [{ text: "Shanghai, China\nBFA Industrial Design, CCA\nMinor in Interaction Design" }],
    },
  ],
  copyright: "© 2026 HUA LINFENG · 华临风",
  videoPath: "",
}

export const projectDetailConfig: ProjectDetailConfig = {
  backLabel: "← Back",
}

export const chatConfig: ChatConfig = {
  entryLabel: "Ask AI Linfeng",
  panelTitle: "Ask Linfeng",
  panelSubtitle: "AI twin · grounded in real materials",
  greeting:
    "Hi — I'm Linfeng's AI twin. Ask me anything about his experience, projects, or design philosophy.",
  placeholder: "Ask about his work, projects, philosophy…",
  suggestions: [
    { label: "What projects is he best at?", prompt: "What kind of projects is Linfeng best at?" },
    { label: "How did Manufacturing Copilot land?", prompt: "Tell me in detail how the Manufacturing Copilot project landed." },
    { label: "What's his design philosophy?", prompt: "What is Linfeng's design philosophy, and how does it show up in his work?" },
  ],
  leadTitle: "Want to reach Linfeng directly?",
  leadBody: "Hiring, collaboration, or just a conversation about design — he usually replies within a day or two.",
  errorText: "Connection hiccup — please try again.",
  disclaimer: "AI-generated from Linfeng's real materials, for reference only.",
}

export function getProjectById(id: string): ProjectData | undefined {
  return galleryConfig.projects.find((p) => p.id === id)
}
