import type {
  SiteConfig,
  NavigationConfig,
  HeroConfig,
  AgentMethodConfig,
  PhilosophyConfig,
  PathConfig,
  GalleryConfig,
  MediumsConfig,
  ExperienceConfig,
  AboutConfig,
  FooterConfig,
  ProjectDetailConfig,
  WorksIndexConfig,
  CopilotShowcaseConfig,
  InterludeConfig,
  SympoConfig,
  ChatConfig,
  ProjectData,
} from './config'

export const siteConfig: SiteConfig = {
  language: "en",
  siteTitle: "Linfeng Hua｜Senior Digital Expert, Designing and Shipping AI Agents",
  siteDescription:
    "Portfolio of Linfeng Hua: Senior Digital Expert at BCG, former Product Manager at Capgemini, with 8 years across product and design. Designs AI agents that hold up in real, complex business, and independently takes products from definition to launch. Flagship project: Sympo, a spatial multi-agent canvas. Based in Shanghai.",
}

export const navigationConfig: NavigationConfig = {
  brandMark: "Linfeng Hua",
  quickNavLabel: "Projects",
  quickNavWord: "Work",
  links: [
    { label: "Work", targetId: "gallery" },
    { label: "Design philosophy", targetId: "method" },
    { label: "About", targetId: "about" },
    { label: "Contact", targetId: "footer" },
  ],
}

export const heroConfig: HeroConfig = {
  wordmarkText: "LINFENG HUA",
  eyebrow: "",
  titleLine1: "Designing AI agents that hold up",
  titleLine2: "in real, complex business.",
  titleMark: "hold up",
  paragraphs: [
    "Senior Digital Expert at BCG and former Product Manager at Capgemini, with 8 years across product and design, from interaction architecture to production frontend.",
  ],
  resumeLabel: "Download résumé",
  ctaText: "View work",
  ctaTargetId: "gallery",
  chatLinkLabel: "Ask my AI twin",
  exhibit: {
    no: "No. 01",
    title: "Sympo",
    kind: "Independent product",
    year: "2026",
    caption: "The Sympo board, zoned into Gather, Explore, Prototype and Snapshot. The AI specialists' drafts and the person's decisions both stay on it.",
    logo: "images/logos/sympo-mark.svg",
    image: "images/cases/sympo-board-en.jpg",
    imageAlt: "The Sympo board: gathered evidence on the left, the directions the AI forked on the right",
    board: {
      pano: "images/cases/board/sympo-pano-en.webp",
      chrome: "images/cases/board/sympo-chrome-en.webp",
      maps: ["images/cases/board/sympo-map-en-0.webp", "images/cases/board/sympo-map-en-1.webp", "images/cases/board/sympo-map-en-2.webp", "images/cases/board/sympo-map-en-3.webp", "images/cases/board/sympo-map-en-4.webp"],
    },
  },
}

export const philosophyConfig: PhilosophyConfig = {
  eyebrow: "PHILOSOPHY",
  title: "Less is more.",
  body: "My design training began in industrial design at CCA; today I am a Senior Digital Expert at BCG. For eight years my focus has stayed on one question: what experience do users need? In the age of AI the answer has not changed, but the boundary between people and AI must be drawn more clearly: AI proposes, people decide. Good human–AI collaboration lets users concentrate on their own goals rather than spend effort managing the system.",
  rollingWords: ["EMPATHY", "CLARITY", "RHYTHM", "SYSTEM", "DELIGHT"],
  avatarPath: "/images/avatar.jpg",
}

export const pathConfig: PathConfig = {
  eyebrow: "THE PATH",
  title: "Career path",
  intro:
    "My move into AI products came about gradually, over several years. Industrial design gave me a lasting working habit: build a prototype early and test it in the setting where it will be used. I went on to service design, digital product management and enterprise work at BCG. The subject matter changed over the years, and I kept the habit.",
  stages: [
    { discipline: "Industrial Design", org: "CCA", period: "2013 — 2018", gained: "Advancing design through prototypes tested in real settings" },
    { discipline: "UX & Service Design", org: "CBi ChinaBridge", period: "2019 — 2020", gained: "Extending the view from a single product to the full service and its stakeholders" },
    { discipline: "Digital Product Design & Management", org: "Capgemini", period: "2020 — 2022", gained: "Coordinating across business, technology and the organization" },
    { discipline: "Enterprise AI Experience & Workflow Design", org: "BCG", period: "2022 — present", gained: "Defining which work goes to AI and which remains with people" },
  ],
  nowLabel: "NOW",
  statements: [
    "At BCG I encountered the most difficult part of enterprise AI adoption: whether front-line staff will use it, whether leadership sees its value, whether IT and data can support it, and which work can be given to AI and which must remain with people.",
    "My focus is defining the division of work between AI and people: how users interpret model output, which steps require human confirmation, and how errors are corrected. Because model capability changes quickly, I prototype first, observe how people and the model actually work together, and adjust the boundary from there.",
  ],
}

export const galleryConfig: GalleryConfig = {
  sectionLabel: "",
  title: "Selected work",
  lede: "",
  exhibitIds: ["manufacturing-copilot", "briefing-agent", "recruiting-platform"],
  exhibitDemoLabel: "Open the demo",
  exhibitReadLabel: "Read the case",
  exhibitRoleLabel: "Role",
  exhibitKindLabel: "Type",
  archiveLabel: "MORE PROJECTS",
  archiveTitle: "Enterprise systems and digital products",
  projects: [
    {
      id: "sympo",
      title: "Sympo",
      location: "Shanghai",
      year: "2026",
      image: "images/cases/sympo-board-en.jpg",
      subtitle: "A spatial multi-agent canvas for early product decisions. Visual version trails and granular rollback solve overwritten AI edits and buried chat context.",
      meta: [
        { label: "Role", value: "Research, interaction, visual design and front end, all done independently" },
        { label: "Client", value: "Independent product" },
        { label: "Field", value: "Spatial multi-agent canvas" },
        { label: "Timeline", value: "2026 to present" },
        { label: "Outcome", value: "A website, a macOS desktop app, a browser demo and a 49-component design system" },
      ],
      link: { label: "Try the demo", href: "https://sympo-demo.pages.dev/" },
      sections: [
        {
          label: "Origin",
          statement: "The longer I thought through a problem with AI, the more the thread came apart.",
          paragraphs: [
            "A chat only scrolls in one direction. Settled conclusions, rejected options and the reasons behind them sink beneath hundreds of messages, and in a new window the same suggestions come back.",
            "What I needed was a worktable: evidence laid out, a few directions side by side, and a clear record of which ones were rejected and why. Sympo is that worktable, built for a person working alone, with AI taking the roles of team members.",
          ],
        },
        {
          label: "Four AI roles",
          statement: "Each role has one job, and reads a brief on the current stage before it speaks.",
          paragraphs: [
            "Scout verifies evidence, Strategist forks directions, Wright builds prototypes, and Critic reviews against the sources. Each role keeps to its own job, and before speaking each receives a brief: the current stage, what is settled, what is open, and how strong each piece of evidence is.",
            "The four roles are orchestrated by Copilot. It decides which roles a request needs, assigns at most two, and writes each a task; every subagent receives only the context its role requires. In planning mode, or when I ask for a review, a subagent's draft is handed to Critic to check against the sources on the board. Copilot then combines the reports into a single answer.",
            "The stage is derived from the board rather than switched by hand: with no claim yet endorsed by the person, it is Gather; with claims but no chosen direction, Explore; once a direction is chosen, Prototype; once the prototype is frozen, Snapshot. Who leads at each stage, and who must stay out, is written as a contract. Any AI feature that breaks it is treated as a defect.",
          ],
        },
        {
          label: "Rules for the AI",
          statement: "Whatever the AI generates is a draft by default.",
          paragraphs: [
            "Cards the AI generates take effect only once I keep them. On kept content, the AI may suggest edits but may not change or delete it.",
            "Failed directions are not deleted. When a test fails, the result and the reason are recorded on the card and stay on the board for later reference; the result also enters memory, so the AI does not propose the same option again.",
            "The AI's opinions can only be labelled as proposals, never as observations. Real-world evidence is gathered by a person: the AI can help prepare interview questions, landing pages and test plans, but the person runs the test.",
            "Every question leaves a line for the person's own answer; the AI's options are suggestions only.",
          ],
        },
        {
          label: "Local and cloud",
          statement: "Light tasks run locally, heavy tasks go to the cloud, under a daily budget.",
          paragraphs: [
            "The local model is Qwen3.5 9B on a Mac mini. It handles conversation, follow-up questions and tagging well; forking directions, synthesis and source checks are beyond a model that size.",
            "In Auto mode, heavy tasks go to a cloud API first and light tasks stay local. The cloud has a daily call budget, with the last quarter reserved for heavy work or for redoing local drafts that failed a check. When the cloud is unavailable (budget spent or key rejected), the app says so plainly instead of passing off built-in rules as a model's answer.",
          ],
        },
        {
          label: "How Critic reviews",
          statement: "Critic reaches its own verdict first, and objects only when it disagrees with Strategist.",
          paragraphs: [
            "When new evidence arrives and a decision may need revisiting, Critic reads the board and writes its own verdict before seeing Strategist's. When they agree it stays silent; it objects only when they differ. An objection must point to specific cards and offer a check the person can carry out, or it is not shown.",
            "Critic has its own evaluation set: half the boards are deliberately misread (for example, treating a single forum post as evidence that overturns a decision) and half are read correctly, to test whether it catches the wrong readings and lets the right ones pass. Two of the boards are in Chinese.",
          ],
        },
        {
          label: "Trade-offs",
          statement: "On 18 November 2026 I decided not to build an always-on agent for now.",
          paragraphs: [
            "I studied a thorough guide to always-on agents, covering event inboxes, timers, long-term memory and permissions that pause for approval. Sympo, however, is local-first and assumes a person is present; its stage rules exist precisely to stop the AI acting ahead of the person. Running in the background adds cost and privacy concerns and can leave people feeling out of control.",
            "I kept the guide's approach to dividing work, and most of it already had a counterpart in Sympo: a draft is a pause for approval, and the brief on returning to the app is the outbox. The one timer worth adding is a reminder to check a test's results on a given date. If a task ever has to run while the app is closed, it will be assessed then.",
          ],
        },
        {
          label: "Design system",
          statement: "49 components, one tokens.json.",
          paragraphs: [
            "Colour, type and spacing all come from a single tokens.json, and every body-text colour meets WCAG AA contrast. Several scripts check that the app and the design system stay in sync, and that no two semantic colours sit too close together.",
            "The product site is built from the app's own cards, connectors and colours, with no screenshots: A to D mark directions only, green and red mean only support and objection, and abandoned ideas sit under a translucent layer of vellum, still visible, with the reason written on top.",
          ],
        },
        {
          label: "Current status",
          tone: "reflection",
          paragraphs: [
            "Sympo's website went live on 27 November 2026, the first macOS version was released on 28 November, and the Windows version has since been adapted. Ten one-person companies (OPCs) are using it as seed users. The browser demo is available now: the board holds a decision an AI video-editing agent has already made. Add a new piece of beta data and watch the four roles re-examine that decision, then choose whether to keep it or reopen it. The demo replays a real recorded run (local Qwen3.5 9B, 29 November 2026), not hand-written mock data.",
          ],
        },
      ],
      decisions: [
        { title: "Drafts by default", rationale: "AI-generated cards take effect only once a person keeps them; on kept content the AI may suggest edits but not change it." },
        { title: "Failed directions stay on the board", rationale: "A failed test records its result and reason for later reference, and enters memory so the AI does not repeat the proposal." },
        { title: "Critic judges independently first", rationale: "It reads the board and writes its verdict before seeing Strategist's; it stays silent when they agree, and any objection must cite cards and offer a check." },
        { title: "No always-on agent for now", rationale: "Local-first, with a person present. Background operation adds cost and privacy concerns and can feel out of control; to be reassessed if a real need appears." },
        { title: "Heavy tasks in the cloud, light tasks local", rationale: "The local 9B model handles conversation and tagging; forking and synthesis go to the cloud under a daily budget with a quarter reserved for heavy work." },
      ],
    },
    {
      id: "manufacturing-copilot",
      domain: "Industrial AI",
      title: "Manufacturing Copilot",
      location: "Shanghai",
      year: "2024",
      image: "images/cases/copilot-ui.jpg",
      subtitle: "Designing AI assistance for production scheduling and process tuning, two tasks that depend heavily on senior expertise.",
      meta: [
        { label: "Role", value: "UX Lead" },
        { label: "Client", value: "Leading EMS manufacturer" },
        { label: "Domain", value: "Enterprise AI, Smart Manufacturing" },
        { label: "Duration", value: "3 months" },
        { label: "Outcome", value: "PoC validated by the client and formally greenlit" },
      ],
      sections: [
        {
          label: "Background",
          statement: "The client's initial question was where generative AI could improve production. It was too broad to design from directly.",
          paragraphs: [
            "The client was a leading global EMS manufacturer. In early 2024, as product types, equipment, and processes grew ever more complex, a production system long carried by senior staff's experience began to strain. The client wanted to explore where generative AI could help, but the brief was wide open: it named no role to serve, no task to solve, no data required, and no responsibility for the AI.",
            "As UX Lead, I worked with the team first to turn a technology-centered question into a task-centered one: which role, doing which task, is slowed by which gap in information or judgment, and is AI the right answer to that gap?",
          ],
        },
        {
          label: "Research Findings",
          statement: "Several weeks of field research showed that the main bottleneck was incomplete information for the people making decisions.",
          paragraphs: [
            "Field research ran for several weeks, with front-line operators, engineers, production managers and maintenance staff. We drew four findings from it.",
            "Fragmented data and knowledge: production data, equipment information, process documents and past experience sit in many sources, with no context organised around the task.",
            "Experience held by individuals: critical judgment rests with a few senior staff and is hard to reuse systematically.",
            "A long incident chain: an anomaly is relayed across operators, engineers, maintenance staff and managers, and information is lost at each handoff.",
            "Limited capacity to learn new tools: front-line staff cannot take on a complex tool, so anything new has to fit inside existing tasks without adding a separate process.",
          ],
        },
        {
          label: "Scenario Selection",
          statement: "We assessed candidate scenarios on four dimensions and selected production scheduling and process tuning as pilots.",
          paragraphs: [
            "The framework asks two groups of questions. The first is whether it is worth doing. User task value: is the task frequent, clearly inefficient, dependent on experience? Business value: can it cut downtime and rework, and can it be reused across lines? The second is whether it can be done. Data maturity: is the data accessible, usable, and linkable to real production context? Technical and risk feasibility: is the cost of an error containable, and can a person review the output? Priorities were confirmed jointly by business, technology, and project teams.",
            "The result was two complementary pilots. Production scheduling tests a plan-recommendation Copilot on a multi-constraint coordination task: the AI gathers context, flags conflicts, generates candidate plans and explains the trade-offs. Process tuning tests a knowledge-assistance Copilot on an experience-heavy task: the AI retrieves similar cases and proposes parameter ranges with their evidence. The first covers resource coordination across the plant, the second process optimization at the machine, and together they test whether a production Copilot can extend to more tasks.",
            "The first phase deliberately excluded automatic line-stops and direct equipment control. The PoC focused on whether AI could offer advice that is credible, reviewable, and embedded in the existing workflow.",
          ],
        },
        {
          label: "Workflow Design",
          statement: "The AI gathers information and proposes options; a person makes the final decision.",
          paragraphs: [
            "Take equipment fault diagnosis. Traditionally, one anomaly passes through a long sequence: describe the problem, reach an engineer, pull equipment documentation, look for past cases, check machine state, propose candidate causes, and decide the repair. The redesigned Copilot workflow splits that sequence into two parts. The AI aggregates machine and task context, retrieves documents and past cases, generates candidate causes with a troubleshooting order, and shows its evidence and sources. The person verifies conditions on the floor, judges whether the advice applies, approves any repair or parameter change, and owns the final production decision.",
            "Conversation is only the entry point. The interface also needs task context, source citations, risk warnings, scope of impact, human confirmation steps and decision records; every acceptance or rejection, with its reason, goes back into the knowledge base as experience the organization can reuse. Without these elements, the product would be a general chat tool unable to support production work.",
          ],
        },
        {
          label: "Outcomes",
          statement: "The PoC tested whether the front line would accept this division of work and whether it could be implemented. Business metrics were outside its scope.",
          paragraphs: [
            "The validation produced three conclusions: front-line users understood and accepted the \"AI advises, humans decide\" model; the core workflow held up in near-real tasks; and the prerequisites for scaling were identified one by one, including data quality, context completeness, system integration, permission governance and continuous evaluation.",
            "The deliverables were a product blueprint covering five priority scenarios (new-model tuning, mass-production tuning, production scheduling, equipment fault diagnosis and a production app hub) and a potential-value estimate built from business interviews and scenario assumptions. The estimate is for comparing opportunities; it is a projection, not post-launch performance.",
            "The PoC passed client validation, and the project was formally approved to move into MVP.",
          ],
        },
        {
          label: "Reflections",
          tone: "reflection",
          paragraphs: [
            "The project left me with a view that the difficulty in enterprise AI comes down to four questions. Does the AI have the context the task requires? Can the user understand and verify its evidence? Which decisions must stay with people? And how does the system turn every use into reusable organizational knowledge?",
          ],
        },
      ],
      decisions: [
        { title: "Conversation beside the floor", rationale: "The two-pane structure keeps the workbench and the agent side by side: as the dialogue deepens, machine data, charts, and task state update in step. Every recommendation is supported by live data from the floor." },
        { title: "Verdict first, evidence second", rationale: "Every alert card leads with the conclusion, followed by the KPI and the trend line. Card heights and information hierarchy are aligned so the front line knows which card to act on at a glance." },
        { title: "Action buttons sit in the conversation", rationale: "Each suggested action sits directly inside the conversation flow instead of a menu. On the floor, staff have no time to search through menus, so the next action must be immediately available." },
        { title: "Progress is always visible", rationale: "Task state and progress indication stay visible at all times, so people know which step the AI is on and how many remain. Our research found that a loss of control was the main reason the front line resisted AI." },
        { title: "Every recommendation can be rejected", rationale: "Every recommendation defaults to human confirmation, and rejecting it takes no extra effort. Advice that is explainable, traceable and overridable is a precondition for acceptance on the floor." },
      ],
    },
    {
      id: "briefing-agent",
      domain: "Generative workflow",
      title: "DeckBuddy",
      location: "Shanghai",
      year: "2026",
      image: "images/cases/deckbuddy.jpg",
      subtitle: "A deck-generation tool for consulting teams. Up-front request clarification and role-based levels of AI support solve unclear briefs and repeated rework.",
      meta: [
        { label: "Role", value: "Initiator, Product Lead" },
        { label: "Client", value: "Leading consultancy, internal product" },
        { label: "Domain", value: "AI workflow, presentation production" },
        { label: "Outcome", value: "Secured internal investment" },
      ],
      sections: [
        {
          label: "Origin",
          statement: "Decks were reworked again and again, usually because the request was never clear to begin with.",
          paragraphs: [
            "That finding came from interviews I ran with the internal production team. Consulting teams often briefed them vaguely: reformat, polish, or rebuild the page? Designers had to guess, which led to repeated rework and sometimes complaints.",
            "The interviews also showed that the most time-consuming part of deck production was repetitive work: briefs, layout adjustments, rebuilding screenshots and quality checks.",
          ],
        },
        {
          label: "Initiation and funding",
          statement: "I initiated the project and secured internal investment for it.",
          paragraphs: [
            "Based on the interviews, I proposed the product concept: before anyone starts producing, the AI helps get the request clear, then generates an editable first draft. I led the product concept, the service model and the proof-of-concept roadmap, and on that basis secured internal investment.",
          ],
        },
        {
          label: "AI depth by role",
          statement: "One tool, three kinds of user, and a different depth of AI involvement for each.",
          paragraphs: [
            "The three groups want different things. Associates need to bring a deck whose direction is already set up to a deliverable standard quickly. Consultants need to turn their insights into well-structured pages: choosing templates, visualising data and making the pages connect logically. PLs and Principals care whether the narrative and angle are persuasive enough for the client.",
            "The AI's first job is the brief. Users bring their existing ideas and material, and the AI asks for what is missing: who the page is for, what argument it supports, where the data lives. The result is a structured brief both sides confirm. Only then does the AI organise the narrative around the core argument and generate an editable first draft aligned to the firm's templates. From there, for Associates it handles basic layout and language polish; for Consultants it recommends page templates and visualisations and maps the logic between pages; for PLs and Principals it provides a clear narrative skeleton to refine.",
          ],
        },
        {
          label: "Human confirmation points",
          statement: "Four human confirmation points appear in the interface.",
          paragraphs: [
            "The core argument is confirmed by the consultant; high-value pages are flagged for human confirmation; layouts are chosen by a person from the AI's options; the final deck is quality-checked by a designer. These checkpoints are built into the interface rather than written in a process document.",
          ],
        },
        {
          label: "Why it stopped",
          tone: "reflection",
          paragraphs: [
            "DeckBuddy was later stopped. General-purpose LLMs caught up quickly: clarifying requests, structuring a narrative and drafting pages were things a general model could now do, and a dedicated vertical agent no longer justified itself.",
            "The experience left me with a working principle: a vertical agent's value depends on the capability gap between it and general-purpose models. Once that gap narrows, the vertical product no longer has a reason to exist on its own. The list of what stays with people and what goes to the AI still applies, and it is where I start when designing AI products now.",
          ],
        },
      ],
      decisions: [
        { title: "Ask who you are first", rationale: "Associates, Consultants, and PLs and Principals have three different needs. The role chosen at the start sets the AI's depth of involvement: basic polish, structured expression or narrative skeleton." },
        { title: "Clarify before generating", rationale: "Rework comes from unclear communication, so the AI's first step is to ask about the request rather than produce a draft." },
        { title: "People choose the layout", rationale: "The AI offers A and B layouts with its reasoning, and a person chooses which to use." },
      ],
    },
    {
      id: "recruiting-platform",
      domain: "Hiring AI",
      title: "Cross-border developer hiring platform",
      location: "Shanghai",
      year: "2024",
      image: "images/cases/recruiting-platform.jpg",
      subtitle: "A two-sided matching experience for overseas employers and Chinese tech talent: employers see the reasoning behind each recommendation, candidates see the status of each application.",
      meta: [
        { label: "Role", value: "Product Experience Design" },
        { label: "Client", value: "A startup backed by a top-tier investor" },
        { label: "Domain", value: "Two-sided Platform, AI Matching" },
        { label: "Outcome", value: "Core two-sided experience designed from 0 to 1 and launched" },
      ],
      sections: [
        {
          label: "Background",
          statement: "Overseas employers struggled to find suitable candidates, and candidates' applications often went unanswered.",
          paragraphs: [
            "The platform set out to fix matching efficiency in overseas tech hiring: employers abroad struggled to reach the right Chinese tech talent, and candidates' résumés often went unanswered.",
          ],
        },
        {
          label: "The Challenge",
          statement: "The two sides of the platform depend on each other: a poor experience on either side drives users away on the other.",
          paragraphs: [
            "The employer and candidate experiences have to work at the same time; if one side falls out of balance, supply on the other side shrinks.",
          ],
        },
        {
          label: "The Users",
          statement: "Employers and candidates have very different needs, and each side required its own design.",
          paragraphs: [
            "The two sides have different concerns. Employers are overseas hiring teams: screening is expensive and they have little basis for trusting candidates from China, so they need recommendations with reasoning they can understand. Candidates are Chinese tech professionals: applications go unanswered and they do not know where they fall short or how to improve, so they need visible progress and a clear direction. The design had to earn the trust of both sides.",
          ],
        },
        {
          label: "Design Approach",
          statement: "Explain each recommendation to employers, and show candidates the progress of their applications.",
          paragraphs: [
            "On the employer side, I designed around explainable matching: every candidate arrives with a match score and its reasoning. Employers can open a profile or reject with one tap, and the reason for a rejection adjusts the dimension weights for later recommendations. The hiring funnel (invited / pending / not a fit) is visible in real time. On the seeker side, the goal was to make waiting transparent: a Skill Map radar shows candidates where they stand, the AI agent auto-applies and tracks every application's state, and the career agent helps candidates clarify where to apply through conversation.",
            "The match score expresses the AI's confidence and is not a final decision; each acceptance and rejection from employers affects the next round of recommendations.",
          ],
        },
        {
          label: "Outcomes",
          statement: "The core experience for both sides was designed from 0 to 1 and launched.",
          paragraphs: [
            "The platform has launched. Employers can review the reasoning behind every recommendation, and candidates can see the status of every application.",
          ],
        },
        {
          label: "Reflections",
          tone: "reflection",
          paragraphs: [
            "This project taught me two things. First, fairness on a two-sided product does not mean equal treatment: employers and candidates want different things, and each side needs to feel the platform is solving its problem. Second, feedback must be visible: employers continue to trust the system only when they see that their rejections actually change later recommendations.",
          ],
        },
      ],
      decisions: [
        { title: "The score shows confidence only", rationale: "The score is derived in real time from six weighted dimensions (hard skills, soft skills, experience, timezone overlap, English and compensation fit), and each dimension bar in the profile shows part of the reasoning behind it. A 'Confidence, not a decision' note always accompanies the score." },
        { title: "Rejection reasons adjust the weights", rationale: "'Not a Fit' requires a reason, and each reason raises the weight of one dimension: 'Rate too high' raises compensation fit, 'Not senior enough' raises experience, 'Timezone mismatch' raises timezone overlap, and similar profiles are trimmed on that dimension. Scores re-rank across the pool in real time, the bars shift, and an 'Agent learned' note states what was adjusted." },
        { title: "Deal-breakers, front-loaded", rationale: "Timezone overlap, visa status, and availability surface on the first layer of cards and profiles, with visa-free marked green. In cross-border hiring, rejections often turn on these facts, so showing them early saves both sides time." },
        { title: "Screen without returning to the list", rationale: "Inside the profile drawer, ← / → flips to the next candidate and Esc closes, with the order strictly following the live ranking. Screening is frequent and continuous, so returning to the list should be avoided wherever possible." },
        { title: "Compare two candidates", rationale: "Compare mode puts two candidates side by side: tornado bars show the gap on each dimension, and the overall leader is marked. Hiring decisions are usually a comparison between candidates." },
        { title: "The user picks the density", rationale: "List and grid views: dense rows for scanning, full cards for reading closely. The user chooses the density that suits the task at hand." },
      ],
    },
    {
      id: "ux-metrics",
      title: "UX Metrics System",
      location: "Shanghai",
      year: "2023",
      image: "images/cases/ux-metrics.jpg",
      subtitle: "A framework for measuring experience that is comparable across businesses and linked to commercial value.",
      meta: [
        { label: "Role", value: "Senior UX Strategy Consultant" },
        { label: "Client", value: "A global digital tech company" },
        { label: "Domain", value: "Experience Strategy, Measurement" },
        { label: "Outcome", value: "Strategy proposal, unshipped" },
      ],
      sections: [
        {
          label: "Background",
          statement: "Business teams lacked a shared definition of good experience, so leadership could not compare them.",
          paragraphs: [
            "In 2023, the research arm of a global digital technology company set out to build a measurement system for a core product in strategic transition, covering both business goals and user experience. Teams lacked a shared definition of good experience: metrics, data sources, and evaluation methods were all local. Leadership could not compare experience performance across teams, and product teams had no common evidence for spotting problems or validating redesigns.",
          ],
        },
        {
          label: "Scope & Status",
          statement: "This project ended at the proposal stage and was not implemented.",
          paragraphs: [
            "This was a four-week strategic engagement: as senior UX strategy consultant, I led stakeholder interviews, research synthesis, the experience-metrics framework, and the pilot plan. The engagement ended at the proposal stage when the client's budget priorities shifted, so this case presents a strategic proposal and its reasoning, not a shipped system.",
          ],
        },
        {
          label: "The Challenge",
          statement: "The framework had to meet four requirements at once: comparability, long-term tracking, consistency and room for differences between businesses.",
          paragraphs: [
            "Four difficulties had to be solved at once. Comparability: experience gains and costs must be converted into a single unit before any trade-off is legitimate. Long horizons: A/B tests and surveys only capture short-term behavior, while experience-driven churn unfolds quietly over months. Unity: one system must cover every business and cohort without collapsing under its own metric count. And difference: losing a high-value user and losing a dormant one cost very different things.",
          ],
        },
        {
          label: "Design Approach",
          statement: "The proposal used two layers of metrics and a causal chain linking experience to business results.",
          paragraphs: [
            "The proposal was a two-layer UX measurement framework: universal metrics keep businesses comparable, contextual metrics preserve each business's specifics. The layers connect through a causal chain: product-level metrics act as independent variables that drive short-term experience satisfaction, which is used to predict long-term satisfaction and is finally converted into business value. Generalized linear models keep the relationships explainable.",
            "Before building the framework, we ran desk research and expert interviews: we broke down benchmark products' core scenarios, metrics and tracking design, business models and internal decision flows, then built a metric pool across business, satisfaction and product dimensions, then grading each entry as an outcome metric or a key lever. The system also sets out a few experience floors that do not change with commercial goals.",
          ],
        },
        {
          label: "Outcomes",
          statement: "The framework and sample dashboards were delivered in four weeks. After a budget change on the client side, the work did not continue, and the framework was never tested on live data.",
          paragraphs: [
            "In four weeks we delivered the complete two-layer framework, the benchmark metric-pool analysis, key insights, and sample dashboards for both business-value and product dimensions (illustrative interfaces with anonymized data). The system was never validated against live data.",
          ],
        },
        {
          label: "Reflections",
          tone: "reflection",
          paragraphs: [
            "This project broadened how I approach experience design, from how to design a good experience to how to show that experience is worth investing in. A metrics system expresses experience in terms that leadership can assess and compare. Although the proposal was not implemented, I have since considered, for each design decision, whether its cost and return can be compared on the same basis.",
          ],
        },
      ],
      decisions: [
        { title: "Convert to a common unit", rationale: "Experience and business metrics may be many, but the model's final output must converge on a single unit, such as monetary value. Only with a common unit can trade-offs between experience and revenue be justified." },
        { title: "Short-term signals predict long-term churn", rationale: "Experience-driven churn is a slow drift over three to six months; by the time long-term metrics move, it is too late. The model reads short-term signals to predict long-term churn, moving the alarm to a moment when intervention still helps." },
        { title: "One system for every business", rationale: "Every team with its own definitions means no cross-team comparison and no story for leadership. A single framework covers all businesses and cohorts, with the metric pool graded into outcome metrics and levers to keep complexity shippable." },
        { title: "Different weights for different cohorts", rationale: "Losing a young high-value user and losing a dormant user cost very different amounts. The value model applies different value factors per cohort, because applying one weight to every cohort would distort the result." },
        { title: "Experience floors are written in", rationale: "The system also sets experience floors that may not be crossed: no homepage pop-ups, one consistent browsing surface, restrained marketing pushes. These floors are written into the system rather than left to each release team." },
      ],
    },
    {
      id: "dg-portal",
      title: "DG Portal",
      location: "Shanghai",
      year: "2022",
      image: "images/cases/dg-portal.jpg",
      subtitle: "Consolidating 56 data sources and several conflicting definitions to reduce the time staff spend collecting and reconciling data.",
      meta: [
        { label: "Role", value: "Product & Experience Design" },
        { label: "Client", value: "L'ORÉAL" },
        { label: "Domain", value: "Data Platform, Enablement" },
        { label: "Outcome", value: "Up to -50% data-handling time" },
      ],
      sections: [
        {
          label: "Background & Challenge",
          statement: "Company data was spread across 56 sources, and staff spent much of their time locating and verifying it.",
          paragraphs: [
            "L'ORÉAL's enterprise data lived across 56 sources and 20+ datasets with inconsistent business logic, and employees spent hours every month collecting, cleaning, and reconciling. The mandate was clear: build on a Shared Domain Data Set (SDDS) and get employees across the company to use data in their daily work.",
          ],
        },
        {
          label: "Design & Users",
          statement: "Training was built directly into the portal's Learning Center.",
          paragraphs: [
            "I segmented users into three groups (business users, power users and data specialists) and designed personalized learning paths embedded directly into the platform's Learning Center.",
          ],
        },
        {
          label: "Outcomes",
          statement: "After launch, monthly data-handling time per person fell from 8 hours to 4.",
          paragraphs: [
            "The result was one portal across 18 data domains, built on three core functions: Learning Center, Data Catalog, and Data Quality. Monthly data-handling time dropped from 8 to 4 hours per person, a saving of up to 50%.",
          ],
        },
        {
          label: "Reflections",
          tone: "reflection",
          paragraphs: [
            "This project showed me that the main barrier for a data platform often lies with its users: launch is only the beginning, and whether staff are willing and able to use the tool determines the outcome. In enterprise products since, I have treated user enablement as seriously as feature design.",
          ],
        },
      ],
    },
    {
      id: "icustomer",
      title: "iCustomer CRM",
      location: "Shanghai",
      year: "2021",
      image: "images/cases/icustomer.jpg",
      subtitle: "A mobile CRM for medical representatives who spend most of their time in the field.",
      meta: [
        { label: "Role", value: "UX/UI Designer" },
        { label: "Client", value: "AstraZeneca" },
        { label: "Domain", value: "Mobile CRM, Pharma Digital" },
        { label: "Outcome", value: "One mobile platform for 14 user types" },
      ],
      sections: [
        {
          label: "Background & Challenge",
          statement: "Representatives spent most of their time visiting clients, but the existing system worked only on desktop.",
          paragraphs: [
            "In 2021, AstraZeneca Shanghai engaged our team to build a mobile CRM for medical sales reps. The existing system ran on a PC-based Salesforce architecture: reps could not check client information on the road, schedules were unclear, and approval status was not visible. Yet most of a rep's work happens away from a desk.",
          ],
        },
        {
          label: "Design & Users",
          statement: "The design followed a representative's working day and organized features by when they are needed.",
          paragraphs: [
            "We ran a full design audit of the legacy system, identified four main pain points, then designed complete journeys and flows for 14 user types across 5 business units, validating and iterating with stakeholders over several rounds. The final design is organised around a rep's day: a home page aggregating KPIs and frequent actions, client management with pinning and potential grading, and approvals whose status is visible to both sides, plus a help center for a high-turnover team.",
          ],
        },
        {
          label: "Outcomes",
          statement: "After launch, representatives could complete their core work on a phone.",
          paragraphs: [
            "AstraZeneca gained its first unified mobile business platform.",
          ],
        },
        {
          label: "Reflections",
          tone: "reflection",
          paragraphs: [
            "Auditing the old system, I found that its main problem was that it could not be used when representatives needed it most, between client visits. Since then, I have studied how users actually spend their day before defining the feature scope.",
          ],
        },
      ],
    },
    {
      id: "bk-ostore",
      title: "Ostore Retail System",
      location: "Shanghai",
      year: "2022",
      image: "images/cases/bk-ostore.jpg",
      subtitle: "Rebuilding a control-oriented SAP process into a front end designed for sales staff.",
      meta: [
        { label: "Role", value: "Product & Experience Design" },
        { label: "Client", value: "HIKVISION" },
        { label: "Domain", value: "Enterprise System Redesign, Retail Digital" },
        { label: "Outcome", value: "End-to-end sales flow rebuild" },
      ],
      sections: [
        {
          label: "Background & Challenge",
          statement: "The system was built around operational control, and sales staff faced frequent breaks in the flow and repeated work.",
          paragraphs: [
            "The store system served local teams in the three Baltic states but kept an SAP setup built mainly for operational control. Its focus was operational review, process control and back-office data maintenance, and its pages and steps were organised by internal function. Salespeople, by contrast, worked along one continuous chain: before a store visit, while talking with customers, and after closing a sale. Quotes, orders, payment and shipping were connected, yet the information and actions they needed were spread across separate steps, so salespeople kept switching between system rules, customer questions and the pace of the shop floor.",
            "Front-line staff found the system hard to use for more than the number of steps. Any missing information, unsynchronised status or delayed approval held up the next action: salespeople had to re-check, fill in and chase details, while customers could not see what would happen next. To complete one order, salespeople first had to understand back-office screens and process language. The system added daily communication and rework instead of helping them move deals forward.",
          ],
        },
        {
          label: "Design & Users",
          statement: "SAP and WMS remain in the back end; the front end follows the sales workflow of quotation, ordering, payment and shipping.",
          paragraphs: [
            "Starting from a gap analysis, we re-layered the architecture into front-end sales scenarios, a central data platform and the SAP/WMS back end, then mapped end-to-end journeys and information architecture along the three main flows: quotation, ordering, and fulfillment. Four principles governed the design: minimalism, efficiency, readability and modularity. Each screen keeps only what the current task needs.",
          ],
        },
        {
          label: "Outcomes",
          statement: "The rebuilt flow is designed to help sales staff complete transactions.",
          paragraphs: [
            "The end-to-end sales flow was rebuilt, reducing the breaks and rework that had been part of daily work.",
          ],
        },
        {
          label: "Reflections",
          tone: "reflection",
          paragraphs: [
            "In redesigning a legacy system, the difficulty lies in changing how stakeholders view it: whether it serves control first or serves front-line work. On enterprise projects since, I have begun by establishing whom the system primarily serves.",
          ],
        },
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
        "User and market research, journey maps, service blueprints, value proposition design. I turn ambiguous opportunities into proposals a team can understand and decide on.",
    },
    {
      cn: "Enterprise AI",
      en: "AI",
      description:
        "Use-case selection, human–AI workflows, PoC-to-MVP roadmaps, so that AI becomes part of an organization's daily work.",
    },
    {
      cn: "Narrative & Storytelling",
      en: "NARRATIVE",
      description:
        "Executive narratives, workshop facilitation, and the visualization of complex systems, so that teams can discuss complex issues and decide together.",
    },
    {
      cn: "Service Design",
      en: "SERVICE",
      description:
        "End-to-end service concepts and cross-team coordination, from opportunity discovery to PoC validation and into real business operations.",
    },
  ],
}

export const experienceConfig: ExperienceConfig = {
  sectionLabel: "Career",
  title: "Career",
  jobs: [
    {
      period: "2022 — Present",
      company: "BCG, Boston Consulting Group",
      role: "Senior Digital Expert",
      location: "Shanghai",
      summary:
        "Delivers AI and digital transformation work for large enterprises, mostly Fortune 500 companies in manufacturing, finance and insurance. Over the past two years, responsible for experience design of enterprise AI workflows and for building AI creative workflows, owning experience strategy and product design from opportunity identification to a testable PoC.",
      logoPath: "images/logos/bcg.svg",
    },
    {
      period: "2020 — 2022",
      company: "Capgemini",
      role: "Senior Digital Product Manager II",
      location: "Shanghai",
      summary:
        "Led four enterprise digital products from discovery through delivery in real estate, automotive, retail and pharmaceuticals, each spanning several markets. Promoted after 18 months; hosted the company annual conference.",
      logoPath: "images/logos/capgemini.svg",
    },
    {
      period: "2019 — 2020",
      company: "CBi ChinaBridge",
      role: "UX & Service Design Strategist",
      location: "Shanghai",
      summary:
        "Used user research, journey maps and service blueprints to help clients develop new B2B businesses. Facilitated cross-functional co-creation workshops, taking concepts through to prototype validation.",
      logoPath: "images/logos/cbi.png",
    },
    {
      period: "Summer 2016",
      company: "frog Design",
      role: "Design Intern",
      location: "United States",
      summary:
        "Summer internship after the third year of undergraduate study, working on product and experience design projects.",
      logoPath: "images/logos/frog.svg",
    },
  ],
  clientsLabel: "CLIENTS",
  clientsTitle: "Clients served",
  clients: [
    { name: "Ant Group", industry: "Fintech" },
    { name: "AstraZeneca", industry: "Pharma & Healthcare" },
    { name: "IKEA", industry: "Retail" },
    { name: "L'Oréal", industry: "Beauty & Personal Care" },
    { name: "BMW", industry: "Automotive" },
    { name: "Hikvision", industry: "AIoT" },
    { name: "Huawei", industry: "Telecom & Tech" },
    { name: "Foxconn (Hon Hai)", industry: "Electronics Manufacturing" },
  ],
  resumeLabel: "Download Full Résumé",
  resumePath: "resume-linfeng-hua.pdf",
}

export const aboutConfig: AboutConfig = {
  backLabel: "Back",
  eyebrow: "Experience",
  heroTitle: "Nanjing, Raleigh, San Francisco, Shanghai",
  scrollHint: "Scroll down",
  cities: [
    {
      id: "nanjing",
      name: "Nanjing",
      latin: "南京",
      year: 1994,
      caption: "Born in Nanjing and lived there until 17.",
      coords: "32.06°N 118.80°E",
    },
    {
      id: "raleigh",
      name: "Raleigh",
      latin: "罗利",
      year: 2011,
      caption: "Moved to the US at 17 for high school.",
      coords: "35.78°N 78.64°W",
    },
    {
      id: "sanfrancisco",
      name: "San Francisco",
      latin: "旧金山",
      year: 2013,
      caption: "Industrial design at CCA, with a minor in human-computer interaction.",
      coords: "37.77°N 122.42°W",
    },
    {
      id: "shanghai",
      name: "Shanghai",
      latin: "上海",
      year: 2018,
      caption: "Returned in 2018 and has worked in Shanghai since.",
      coords: "31.23°N 121.47°E",
    },
  ],
  presentLabel: "Present",
  clusterLabel: "Origin and destination, about 300 km apart",
  bioLabel: "About",
  bioTitle: "Linfeng Hua",
  bioParagraphs: [
    "Linfeng moved to the U.S. at 17 and studied at California College of the Arts (CCA), majoring in Industrial Design with a minor in Human-Computer Interaction.",
    "Returning to Shanghai in 2018, he worked in service design and digital product management before joining BCG in 2022. His focus has expanded from individual products and services to human-AI collaboration strategy within organizations.",
    "Outside of work, he is an AI tinkerer and independent builder. Back in 2024, he was already deploying local models with Ollama and building custom creative workflows in ComfyUI. Since then, he has designed and built multiple products from scratch—spanning browser extensions, desktop and cross-platform apps, a personal AI agent, and AI harness plugins—with three currently live and publicly available.",
  ],
  eduLabel: "Education",
  eduItems: [
    {
      period: "2013 — 2018",
      school: "California College of the Arts",
      detail: "BFA Industrial Design, Minor in Human-Computer Interaction",
    },
  ],
  contactCtaLabel: "Get in touch",
  contactCtaHref: "mailto:hualinfeng2020@gmail.com",
  teaserLabel: "Experience",
  teaserTitle: "Experience",
  teaserLine: "Linfeng grew up in Nanjing, studied in the US from the age of 17, and returned to work in Shanghai in 2018.",
  teaserCta: "View full background",
}

export const footerConfig: FooterConfig = {
  visionText:
    "If your team is building AI\u00A0agent products and looking for a design lead with both product judgment and hands-on build skills, I would welcome a conversation.",
  brandName: "HUA LINFENG",
  columns: [
    {
      heading: "Contact",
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
      heading: "Certifications",
      entries: [
        { text: "NVIDIA GenAI LLMs", href: "", icon: "badge" },
        { text: "Azure AI Fundamentals", href: "", icon: "badge" },
        { text: "BCG GenAI Fluency", href: "", icon: "badge" },
      ],
    },
    {
      heading: "Based in",
      entries: [
        { text: "Shanghai, China", icon: "pin" },
        { text: "High school and college in the US", icon: "globe" },
        { text: "BFA Industrial Design, CCA, Minor in Human-Computer Interaction", icon: "school" },
      ],
    },
  ],
  copyright: "© 2026 华临风 HUA LINFENG",
  videoPath: "",
}

export const projectDetailConfig: ProjectDetailConfig = {
  backLabel: "← Back",
  demoLabel: "Select an alert card or enter a question",
  recruitingDemoLabel: "Open a candidate profile or talk to the AI hiring assistant",
  briefingDemoLabel: "Choose a role and clarify the brief, then the AI drafts",
  dramaDemoLabel: "One sentence to a finished short drama, five gates approved by you",
  icustomerDemoLabel: "Search for a client, view the profile and create a visit",
  playLabel: "Open the demo",
  collapseLabel: "Back to poster",
  decisionsLabel: "Design decisions",
  nextLabel: "Next project",
}

export const worksIndexConfig: WorksIndexConfig = {
  indexLabel: "Works index",
  indexAriaLabel: "Works index: open any case directly",
  closeLabel: "Close",
  currentLabel: "Reading now",
  browseGalleryLabel: "Back to the gallery, in narrative order",
  featuredLabel: "Company work: AI products",
  moreLabel: "Company work: enterprise systems and platforms",
  personalLabel: "Independent",
  chaptersLabel: "Chapters",
  overviewLabel: "Overview",
  demoEntryLabel: "Live demo",
  decisionsEntryLabel: "Decisions",
  nextEntryLabel: "Next project",
}

export const copilotShowcaseConfig: CopilotShowcaseConfig = {
  sectionLabel: "BCG, for a leading EMS manufacturer",
  title: "Manufacturing Copilot demo",
  caption: "From a broad initial question to a recommendation on the floor that can be accepted or rejected.",
  scenes: [
    "The client's initial question was broad: where can generative AI improve production?",
    "Pilots were assessed on four dimensions; process tuning, the task most dependent on senior expertise, was selected.",
    "Retrieve process curves, search past cases and check the process window.",
    "Every recommendation comes with evidence: hit rate, scope, risks.",
    "Operators can ask follow-up questions, and the AI responds with answers they can verify.",
    "A person accepts or rejects; each decision and its reason goes back into the knowledge base.",
  ],
  ctaLabel: "View Full Case Study",
  skipLabel: "Skip demo",
}

export const agentMethodConfig: AgentMethodConfig = {
  eyebrow: "Design philosophy",
  title: "Attention Orchestration",
  teaser: [
    "An AI agent speaks and acts on its own.",
    "Designing one means deciding when it steps in, when it goes into detail, and when it stays silent."
  ],
  teaserCta: "Try it in a Sympo scenario",
  intro: "Traditional software responds to what people do. An AI agent thinks, speaks and acts on its own, so designing one also means deciding when the AI steps in, when it goes into detail, when it stays brief, and when it says nothing.",
  attention: {
    "evidenceLabel": "New evidence",
    "evidence": [
      {
        "id": "forum",
        "label": "Forum post",
        "title": "Forum post: a video editor has shipped auto rough cut",
        "source": "Single source, unverified"
      },
      {
        "id": "interview",
        "label": "User interviews",
        "title": "Interviews: 4 of 5 creators still rewatch every segment after a rough cut",
        "source": "5 interview notes"
      }
    ],
    "modeLabel": "AI behaviour",
    "modes": [
      {
        "id": "raw",
        "label": "Unorchestrated"
      },
      {
        "id": "orch",
        "label": "Orchestrated"
      }
    ],
    "project": "AI editing agent",
    "stage": "Prototype",
    "directionTag": "Chosen",
    "direction": "Direction B: rough cut + key moments marked",
    "aiEdited": "Edited by AI",
    "toast": "Direction B updated by AI",
    "draftTag": "Proposed",
    "factTag": "Observed",
    "keep": "Keep",
    "reject": "Reject",
    "kept": "Kept",
    "rejected": "Rejected, reason kept on the board",
    "addTest": "Add test",
    "ignore": "Ignore",
    "testAdded": "Added to the test list",
    "ignored": "Ignored, similar objections muted",
    "detailsLabel": "Show reasoning",
    "unread": "{n} more new messages",
    "notesLabels": [
      "Timing",
      "Density",
      "Depth"
    ],
    "states": {
      "forum-raw": {
        "rewritten": "Direction B: rough cut + key moments + multi-platform export",
        "messages": [
          {
            "role": "scout",
            "text": "New evidence: a forum user says a video editor has shipped auto rough cut, with screenshots. A similar product is already on the market, competition is rising, and our differentiation needs a fresh look."
          },
          {
            "role": "strategist",
            "text": "On this evidence, Direction B's core value may be weakened. I suggest three changes: sharpen key-moment detection, add multi-platform export, and consider integrating with existing editors."
          },
          {
            "role": "critic",
            "text": "I agree with Strategist. One addition: a competitor launch means user expectations have shifted, so we should act soon."
          },
          {
            "role": "wright",
            "text": "Prototype updated to the adjusted direction, with a new multi-platform export entry."
          },
          {
            "role": "copilot",
            "text": "In summary, the team agrees Direction B needs to change. The direction card and prototype are updated. Please take a look."
          }
        ],
        "notes": [
          "Evidence lands and four roles speak at once.",
          "Five messages bury the one call that needs a person.",
          "An unverified post is treated as fact and the chosen direction is rewritten by the AI."
        ]
      },
      "forum-orch": {
        "messages": [
          {
            "role": "copilot",
            "text": "1 new piece of evidence, from a single unverified forum post. No conflict with the chosen direction.",
            "details": [
              {
                "role": "scout",
                "text": "Low credibility: one post, cannot be verified."
              },
              {
                "role": "strategist",
                "text": "Direction B holds: the feature covers rough cut only, not key moments."
              },
              {
                "role": "critic",
                "text": "Reached the same conclusion independently, so stayed silent."
              }
            ]
          }
        ],
        "notes": [
          "Critic judges independently, agrees with Strategist, and stays silent.",
          "One line of conclusion; the reasoning waits behind Show reasoning.",
          "The evidence enters as a draft marked Proposed; the chosen direction is untouched."
        ]
      },
      "interview-raw": {
        "rewritten": "Direction B: rough cut + confidence hints + side-by-side review",
        "messages": [
          {
            "role": "scout",
            "text": "New interview notes: 4 of 5 creators say they still rewatch every segment after a rough cut to make sure nothing is missing. This is a very important insight worth deeper analysis."
          },
          {
            "role": "strategist",
            "text": "This shows users don't trust the AI rough cut. I suggest adding confidence hints, a side-by-side review view and one-tap replay to Direction B."
          },
          {
            "role": "critic",
            "text": "The problem may run deeper: if users always rewatch, marking key moments may not save time. That said, Strategist's plan makes sense too, so we could go ahead with it first."
          },
          {
            "role": "wright",
            "text": "Confidence hints and side-by-side review added to the prototype."
          },
          {
            "role": "copilot",
            "text": "In summary, Direction B and the prototype are updated based on the interviews. Let me know if anything looks off."
          }
        ],
        "notes": [
          "Evidence lands and four roles speak at once.",
          "The real objection sits in message 3, and is then withdrawn.",
          "Interview findings go straight into the direction and prototype without a person's sign-off."
        ]
      },
      "interview-orch": {
        "messages": [
          {
            "role": "copilot",
            "text": "1 new piece of interview evidence, added to the board as a draft."
          },
          {
            "role": "critic",
            "text": "Objection: 4 creators still rewatch every segment after a rough cut, so marking key moments may not save time.",
            "check": "Check: test with 3 real clips and compare rewatch time with and without markers."
          }
        ],
        "notes": [
          "Critic objects only when its conclusion differs from Strategist's.",
          "A single objection, pointing at one specific card.",
          "It comes with an executable check, and ignoring it takes no extra step."
        ]
      }
    }
  },
  dimsLabel: "Five dimensions",
  dims: [
    {
      "name": "Restraint",
      "body": "Every element has to earn its place; what doesn't serve the current goal is removed, merged or demoted."
    },
    {
      "name": "Attention hierarchy",
      "body": "Each interaction state has one primary focus, and everything else serves it."
    },
    {
      "name": "Progressive disclosure",
      "body": "Information and features appear as the user's goal and progress call for them, never all at once."
    },
    {
      "name": "Attention transition",
      "body": "Moving to the next stage, composition, hierarchy, state change and motion guide where attention goes."
    },
    {
      "name": "Context continuity",
      "body": "Simplicity never hides key context or adds steps that aren't needed."
    }
  ],
  sympoLine: "In Sympo, these calls are written into a stage contract: AI output is a draft until a person keeps it; Critic speaks only when it disagrees with Strategist, and must point at a specific card; the stage is inferred from the board, with rules for who leads each stage and who stays out. Any AI feature that breaks the contract is treated as a bug.",
  sympoCta: "Read the Sympo case",
  toolkitLabel: "AI workflow",
  toolkitTitle: "How I build products with AI",
  toolkitIntro: "Each stage goes to the model best suited to it; important judgments are cross-checked across models.",
  toolkit: [
    {
      title: "Define",
      line: "Goals and constraints are defined in natural language, and design rules are packaged as skills so every model works to one standard.",
      tools: [
        { name: "Impeccable", role: "Visual rules", detail: "Without constraints, models reinvent the wheel: type sizes, colours and page styles drift apart. With these rules loaded, the output stays consistent." },
        { name: "frontend-design", role: "Front-end design rules", detail: "Loaded together with Impeccable; the two skills I use most in design work." },
      ],
    },
    {
      title: "Design & build",
      line: "Work is split by each model's strengths and driven entirely in natural language; I no longer write code by hand.",
      tools: [
        { name: "Claude", role: "Front end", detail: "My most-used tool; most front-end development runs through it." },
        { name: "Codex", role: "Back end", detail: "Codex writes the back-end code and is also responsible for reviewing it." },
        { name: "Gemini", role: "Copy" },
        { name: "DeepSeek harness", role: "Plugins", detail: "The model sets the ceiling; the tools and permissions the harness provides decide how much it can actually do." },
        { name: "ComfyUI", role: "Image and video", detail: "Node-based workflows for image and video generation." },
        { name: "Local models", role: "Local inference", detail: "Self-hosted, with a preference for mixture-of-experts (MoE) models: only a few experts activate per token, so inference is fast, and with quantization and some experts offloaded to system memory they run on mid-range GPUs. Sympo's local model is Qwen3.5 9B on a Mac mini." },
      ],
    },
    {
      title: "Review",
      line: "Codex reviews the back-end code and I review key points myself. Important judgments are assessed independently by several models and cross-checked; where they disagree, I decide.",
      tools: [
        { name: "Codex", role: "Code review" },
      ],
    },
  ],
  toolkitStory: {
    label: "Example task",
    task: "Add a review view to Sympo",
    brief: "Trace why each direction was kept or rejected over time, with evidence beside each decision. No new entry point.",
    seals: ["Impeccable", "frontend-design"],
    branches: [
      { model: "Claude", role: "Front end", line: "<ReviewTimeline board={id} />" },
      { model: "Codex", role: "Back end", line: "GET /boards/:id/review" },
      { model: "Gemini", role: "Copy", line: "Rejected directions keep their reasons." },
    ],
    reviewer: "Codex",
    reviewHead: "Back end written by Codex, reviewed by Codex",
    code: ["const items = await getReview(id)", "return items.map(toEntry)"],
    notes: ["No empty state", "No page limit"],
    checkHead: "Independent assessment by three models",
    verdicts: [
      { model: "Claude", verdict: "Pass" },
      { model: "Codex", verdict: "Pass" },
      { model: "Gemini", verdict: "Objection: overlaps Snapshots", dissent: true },
    ],
    decision: "Models disagree; I decide: merge into Snapshots",
    shipped: "Shipped",
    aria: "Example: one task card passes through Define, Design and build, and Review. The brief is defined against two design skills; Claude, Codex and Gemini take the front end, back end and copy; Codex reviews the back end, three models assess it independently, I decide where they disagree, and the task ships.",
  },
}

export const sympoConfig: SympoConfig = {
  projectId: "sympo",
  eyebrow: "No. 01",
  domain: "Multi-agent canvas",
  title: "Sympo",
  tagline: "A spatial multi-agent canvas for early product decisions. Visual version trails and granular rollback solve overwritten AI edits and buried chat context.",
  keyFacts: [
    { label: "Built solo", value: "1", unit: "person", text: "Research, interaction, visual design and front end" },
    { label: "Website live", value: "3", unit: "days", text: "After work began on 24 November" },
    { label: "macOS v1", value: "4", unit: "days", text: "From kickoff to first release" },
    { label: "Private beta", value: "10", unit: "companies", text: "One-person companies testing it" },
  ],
  milestonesLabel: "Progress",
  milestones: [
    { date: "2026.11.27", title: "Website live", notes: ["sympoai.com"], gap: "1 day" },
    { date: "2026.11.28", title: "MVP live", notes: ["First macOS release, four days after work began on November 24"] },
    { date: "2026.12", title: "Windows version adapted" },
    { date: "As of 2026.12", title: "In private beta", notes: ["10 one-person companies (OPCs) in the beta"], now: true },
  ],
  lede: [
    "The project began with a problem of my own. When I used AI to think through something complex, long conversations lost their thread. A chat only scrolls in one direction: settled conclusions and rejected options sink into the history, and in a new window the same suggestions come back.",
    "Sympo moves the thinking onto a board where evidence, claims and directions sit side by side. Four AI subagents, orchestrated by Copilot, verify evidence, fork directions, build prototypes and critique. Rejected directions are kept along with the reasons; when new evidence arrives, the system asks whether a decision should be revisited.",
  ],
  facts: [
    { label: "Role", value: "Research, interaction, visual design and front end, all done independently" },
    { label: "Architecture", value: "Superagent architecture: one orchestrator directing four specialist subagents" },
    { label: "Models", value: "Integrates both cloud and local models, assigned by task" },
    { label: "Platforms", value: "Built for macOS and Windows desktops, with interaction designed across devices" },
    { label: "Development", value: "Front end mainly with Claude; back end written and reviewed by Codex" },
  ],
  siteHref: "https://sympoai.com",
  siteLabel: "Website",
  demoHref: "https://sympo-demo.pages.dev/",
  demoLabel: "Try the demo",
  demoNote: "The demo replays one real recorded run: local Qwen3.5 9B, 29 November 2026.",
  sourceHref: "https://github.com/hlf2010-art/Vellum",
  sourceLabel: "GitHub",
  caseLabel: "Read the full case",
  ledeImage: "images/cases/sympo-decision-en.jpg",
  ledeAlt: "The Sympo decision panel: the chosen direction B with its reason and sources, directions A and C set aside with their reasons, and a piece of evidence that arrived after the decision",
  ledeCaption: "Sympo's decision panel, captured from the public demo",
  ledeNotes: [
    { top: 60, height: 16, label: "Directions set aside, each with its reason" },
    { top: 78, height: 16, label: "Evidence that arrived later, with the option to reopen" },
  ],
  boardImage: "images/cases/sympo-board-en.jpg",
  boardAlt: "The Sympo board: evidence, claims and directions laid out by stage",
  boardCaption: "The Sympo board is organised in four zones: Gather, Explore, Prototype and Snapshot.",
  walkEmbed: "embeds/sympo/board.en.html",
  walkAlt: "The real Sympo interface, playing a recorded run from the demo as you scroll: direction B has been chosen, a new beta-test finding counters it, Strategist and Critic re-check it against the sources, and the user opens the decision panel to reopen it or keep it.",
  crewLabel: "Four AI roles",
  crewTitle: "Each role has one job, and reads a brief on the current stage before it speaks.",
  crew: [
    { name: "Scout", job: "Verifies evidence", line: "“These two bad reviews came from the same person.”" },
    { name: "Strategist", job: "Forks directions", line: "“If B is right, editors keep 9 in 10 rough cuts.”" },
    { name: "Wright", job: "Builds prototypes", line: "“The moment-marker prototype for B is ready. Keep it?”" },
    { name: "Critic", job: "Reviews against sources", line: "“Nothing here says editors want one click.”" },
  ],
  crewFoot: "Quotes are sample lines from the Sympo site, set around a product decision for an AI video-editing agent.",
  orchLabel: "Orchestration",
  orchTitle: "Copilot orchestrates. Each subagent sees only the context its role needs.",
  orchHub: { label: "Orchestrator", name: "Copilot", body: "Decides which roles a request needs, assigns at most two, and writes each a task. When the person names a role, only that role works. Every subagent reads a brief on the current stage before it speaks." },
  orchRoles: [
    { name: "Scout", scope: "Evidence cards, relevant documents and connected sources" },
    { name: "Strategist", scope: "Claims, directions and what has been adopted" },
    { name: "Wright", scope: "The adopted direction and what is to be built" },
    { name: "Critic", scope: "The selected cards, their sources and observed evidence" },
  ],
  orchScopeLabel: "Context it sees",
  orchHandoffTag: "Reviews handed-off drafts",
  orchHandoff: "Handoff review: in planning mode, or when a review is requested, a subagent's draft goes to Critic to be checked against the sources on the board.",
  orchOut: { label: "Synthesis", name: "One answer", body: "Copilot combines the subagents' reports into a single answer." },
  orchFoot: "Drawn from the dispatch logic in Sympo's code. The interface for orchestration is still being built and will replace this diagram.",
  rulesLabel: "Rules for the AI",
  rulesTitle: "These rules are written down as a contract. Any AI feature that breaks it is treated as a defect.",
  rules: [
    "Whatever the AI generates is a draft until a person keeps it.",
    "On kept content, the AI may suggest edits but may not change or delete it.",
    "Failed directions are not deleted; the result and the reason stay on the card for later reference.",
    "The AI's opinions are labelled as proposals. Real-world evidence is gathered by a person.",
    "Every question leaves a line for the person's own answer; the AI's options are suggestions only.",
  ],
  logLabel: "Decision log",
  logTitle: "Key decisions",
  log: [
    {
      date: "2026.11.18",
      title: "No always-on agent for now",
      body: "I studied a thorough guide to always-on agents. Sympo, however, is local-first and assumes a person is present; running in the background adds cost and privacy concerns and can leave people feeling out of control. I kept only its approach to dividing roles. If a task ever has to run while the app is closed, it will be assessed separately.",
    },
    {
      date: "Routing",
      title: "Light tasks local, heavy tasks in the cloud",
      body: "A local 9B model handles conversation and tagging well, but falls short on forking directions and synthesis. In Auto mode, heavy tasks go to the cloud first, under a daily call budget whose last quarter is reserved for heavy work. When the cloud is unavailable the app says so, rather than passing off rules as model output.",
    },
    {
      date: "Critic",
      title: "Judge independently first",
      body: "Critic reads the board and writes its own verdict before seeing Strategist's. When they agree it stays silent; an objection must point to specific cards and give a check the person can carry out. Critic has its own evaluation set, half of whose boards are deliberately misread.",
    },
  ],
  systemLabel: "Design system",
  systemTitle: "49 components, one tokens.json",
  systemBody: "Colour, type and spacing all come from a single tokens.json, and every body-text colour meets WCAG AA contrast. A script checks that the app and the design system stay in sync. The product site is built from the app's own card and connector components, with no screenshots.",
  systemStats: [
    { value: "49", label: "components" },
    { value: "AA", label: "body-text contrast" },
  ],
}

export const interludeConfig: InterludeConfig = {
  kicker: "A shared principle across AI products",
  lineA: "AI drafts. ",
  lineB: "Humans finalize.",
}

export const chatConfig: ChatConfig = {
  entryLabel: "Ask AI Linfeng",
  entryLabelShort: "AI Linfeng",
  panelTitle: "Ask Linfeng",
  panelKicker: "AI twin",
  greeting:
    "Hello, I am Linfeng Hua's AI twin. I can answer questions about his experience, projects and design approach. Where his published materials do not cover something, I will say so rather than speculate.",
  placeholder: "Type your question",
  suggestions: [
    { label: "What projects is he best at?", prompt: "What kind of projects is Linfeng best at?" },
    { label: "How was Manufacturing Copilot delivered?", prompt: "Please describe in detail how the Manufacturing Copilot project was delivered." },
    { label: "How was Sympo made?", prompt: "Tell me about Sympo: why he built it, and how he split the work between the AI roles." },
  ],
  leadTitle: "Want to reach Linfeng directly?",
  leadBody: "For hiring or collaboration enquiries, please use one of his public contact channels below.",
  errorText: "The connection was interrupted. Please try again.",
  retryLabel: "Retry",
  thinkingText: "Checking the materials…",
  disclaimer: "Answers only with a source. Please share nothing sensitive",
  privacyTitle: "Messages & privacy",
  privacyTriggerLabel: "Privacy policy",
  privacySummary: "Remembered on this page only, sent to DeepSeek",
  privacyDetails: [
    "The site code does not write chats to a database, cookies, or browser storage. Messages exist in this page's memory and disappear from the interface after a reload or tab close.",
    "Each question sends the latest 12 conversation messages to the DeepSeek API to generate the next reply.",
    "This site does not use messages to train a model. DeepSeek's published policy permits processing inputs to improve services or train technology, but does not promise a fixed retention period for this site's API requests, so this site cannot promise deletion after a specific number of days.",
  ],
  privacyPolicyLabel: "Read DeepSeek's privacy policy",
  privacyPolicyUrl: "https://cdn.deepseek.com/policies/en-US/deepseek-privacy-policy.html",
  caseCtaLabel: "View full case",
  resumeTitle: "Linfeng Hua, Résumé",
  resumeSubtitle: "PDF, English",
  resumeCtaLabel: "Download",
  actionFallbackText: "The relevant link is below.",
  suggestionsLabel: "Start here",
  followupsLabel: "Ask next",
  sourceLabel: "Source",
  attachmentLabel: "Attachment",
  sendLabel: "Ask",
  copyLabel: "Copy",
}

export function getProjectById(id: string): ProjectData | undefined {
  return galleryConfig.projects.find((p) => p.id === id)
}


/* Taken off the site for now (2026-11-30). Kept here so the case can come
   back by moving it into galleryConfig.projects and restoring its route. */
export const archivedProjects = [
    {
      id: "ai-short-drama",
      title: "JuChuang AI",
      location: "Shanghai",
      year: "2026",
      image: "images/cases/ai-short-drama.jpg",
      subtitle: "One sentence in, a playable short drama out. The AI drafts every step, and nothing moves until I approve it.",
      meta: [
        { label: "Role", value: "Solo design & full-stack build" },
        { label: "Client", value: "Personal project" },
        { label: "Domain", value: "AI content production, Creative workflow" },
        { label: "Duration", value: "MVP loop complete, iterating" },
        { label: "Outcome", value: "One sentence to a playable short drama" },
      ],
      sections: [
        {
          label: "Background",
          statement: "On client projects I kept drawing the line between people and AI. This time I wanted to build something that runs, myself.",
          paragraphs: [
            "AI-generated short drama is a format I have followed closely: generative models make 'one person produces a series' conceivable for the first time, yet most tools stop at one-shot generation — prompt in, clip out, and then what? Real drama production is a continuous process: story, characters, storyboard, shots, timeline, export — every step builds on the last.",
            "Consulting deliverables usually stop at strategy and PoC; the boundaries live in documents and prototypes. This personal project is my own proof: can the 'AI drafts, humans finalize' method be carried end to end by one person — from a one-sentence story idea to a playable 60-second short drama?",
          ],
        },
        {
          label: "The real question",
          statement: "Getting AI to make footage is easy. The hard part is getting what it makes into a production line you can control.",
          paragraphs: [
            "AI generation is inherently uncertain: the same prompt yields a different result every time. Production demands certainty: immutable versions, comparable revisions, recoverable failures, auditable change. That is the contradiction — wire an uncertain model directly into a process that needs determinism, and you get chaos, not productivity.",
            "So the product's backbone is not the generative model but the production order built around it: brief, proposal, characters, storyboard, timeline, export — all immutable versioned entities; jobs are engineered to never double-run, never get lost, and always recover; every approval, rejection and rollback is recorded. Models can be swapped at any time; the order does not change.",
          ],
        },
        {
          label: "Workflow design",
          statement: "Five gates. At each one the AI drafts, and it only moves on once I approve.",
          paragraphs: [
            "The loop starts from one sentence: the story idea is written into an immutable brief version; AI generates a three-act, eight-shot director's proposal, and a human approves the assumptions (G1); AI generates character candidates, and a human locks the cast (G2); storyboard and animatic are confirmed shot by shot (G3); a multi-track timeline renders the preview, which passes full-film QC and approval (G4); only after rights confirmation and credit reservation can the final MP4 be exported (G5).",
            "One rule holds throughout: an unapproved candidate never enters the official timeline. Revision is equally controlled — impact analysis first, then a new immutable version; versions can be compared, approved, and rolled back. The speed of the line is set by people, not by how fast the model generates.",
          ],
        },
        {
          label: "Designing trust",
          statement: "Every AI suggestion is a draft by default.",
          paragraphs: [
            "The AI capabilities on the brief page — name optimization, story restructuring, constraint drafting, visual-style recommendations — all land in an undoable browser-side draft, and only an explicit human save writes a new version into the project's source of truth. AI never rewrites reality directly.",
            "Failure must be honest: when an external model is unavailable, the system fails explicitly instead of faking an AI result with local rules; when lip sync fails, the source video is kept and the degradation is recorded — never a pseudo-success. Narrative positioning is locked into the contract of every generation — the system forbids the model from auto-applying genre templates based on the protagonist's gender, and a violating job fails with a real diagnostic.",
          ],
        },
        {
          label: "Engineering is experience",
          statement: "Failures get reported, and a broken job can pick up where it stopped. That engineering is what decides whether you trust it.",
          paragraphs: [
            "A single video generation can take ten minutes. Whether users dare to hand that time to the system depends on whether its promises are kept: the task center separates 'elapsed time' from 'reference estimate' — one is a real clock ticking every second, the other a clearly labeled guess; progress streams over SSE with resumable reconnects; on cancel or failure, entity state and credit reservations recover safely.",
            "Jobs resume automatically after a process restart, and a deterministic mock provider — same input, same output — makes the whole loop testable. These engineering decisions, invisible to users, compound into trust they can see.",
          ],
        },
        {
          label: "Outcome",
          statement: "The MVP works, from one sentence to a playable short drama. It's local and single-user for now, and I'm still working on it.",
          paragraphs: [
            "The deliverable is a runnable local workbench: with no external keys, a deterministic mock walks the full loop and outputs a real, playable H.264/AAC MP4; add Volcano Engine Ark keys and it switches to Seedream imagery and Seedance video. Workflow v2 extends it with Story Bible, a multi-character visual bible, dynamic storyboards, a six-track timeline and a multi-platform delivery matrix; the interface offers standard, focus and cinema densities.",
            "Its boundaries are documented just as honestly: local single-user, audio providers still deterministic mocks, rights preflight for demonstration only — stating what was not built matters as much as stating what was.",
          ],
        },
        {
          label: "Reflections",
          tone: "reflection",
          paragraphs: [
            "This project is the complete proof of my methodology. On client work, I define the boundary between AI and people; here, I wrote every boundary into code myself. The biggest takeaway: 'AI drafts, humans finalize' is not a design slogan — it is an order that can be engineered: drafts separated from facts, approval gates, immutable versions, honest failures. Once a design judgment becomes a system constraint, it no longer depends on anyone's discipline.",
          ],
        },
      ],
      decisions: [
        { title: "Drafts are not facts", rationale: "AI suggestions live in an undoable draft layer; only a human save turns them into project truth. Naming, story restructuring, constraint drafting — all the same. AI never rewrites reality directly: the first principle of the whole line." },
        { title: "Approval gates, not auto-flow", rationale: "Five gates, G1–G5: proposal, cast, storyboard, picture lock, export. An unapproved candidate never enters the official timeline — the line moves at the speed of human judgment, not model generation." },
        { title: "Fail honestly", rationale: "When the model is unavailable, fail explicitly — never fake an AI result with local rules. When lip sync fails, keep the source video and record the degradation. A fake success erodes trust faster than any failure." },
        { title: "Templates are the model's shortcut and the product's trap", rationale: "Narrative positioning is locked into every generation as an independent contract; the model may not auto-apply genre templates by protagonist gender. Let that shortcut through, and the product's worldview defaults to the average of the training data." },
        { title: "Analyze impact before allowing change", rationale: "A revision runs impact analysis first, then produces a new immutable version — comparable, approvable, rollback-able. The urge to edit should never destroy approved work." },
        { title: "Elapsed time is not an estimate", rationale: "The task center shows 'elapsed time' (a real clock, ticking every second) separately from 'reference estimate' (a clearly labeled guess). Presenting a guess as a promise is the most subtle lie in progress design." },
      ],
    },
] satisfies GalleryConfig["projects"]
