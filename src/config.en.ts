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
    { label: "Works", targetId: "gallery" },
    { label: "Method", targetId: "method" },
    { label: "Experience", targetId: "experience" },
    { label: "About", targetId: "about" },
    { label: "Contact", targetId: "footer" },
  ],
}

export const heroConfig: HeroConfig = {
  wordmarkText: "LINFENG HUA",
  eyebrow: "Senior Experience Designer @ BCG · AI Product Design",
  titleLine1: "AI proposes,",
  titleLine2: "people decide.",
  titleLine3: "",
  descriptionLine1: "Eight years of enterprise experience design. Lately, agent products: turning broad GenAI briefs into concrete tasks and a clear division of labour between people and models, then into interfaces the front line actually trusts.",
  descriptionLine2: "",
  credsLabel: "AI CERTIFICATIONS",
  creds: ["NVIDIA GenAI LLMs", "Azure AI Fundamentals"],
  ctaText: "View Works",
  ctaTargetId: "gallery",
  ledgerLabel: "Recent AI products · Role",
  ledgerProjectIds: ["manufacturing-copilot", "briefing-agent", "nora-hiring", "ai-short-drama"],
}

export const philosophyConfig: PhilosophyConfig = {
  eyebrow: "PHILOSOPHY",
  title: "Less is more.",
  body: "My training began in industrial design at CCA; today I practice experience strategy at BCG. Eight years on, the question remains the same: what do people truly need from an experience? In the age of AI the answer holds — with one added boundary: AI proposes, people decide. Good collaboration is nearly invisible — no wrestling with the machine, everything simply falls into place.",
  rollingWords: ["EMPATHY", "CLARITY", "RHYTHM", "SYSTEM", "DELIGHT"],
  avatarPath: "/images/avatar.jpg",
}

export const pathConfig: PathConfig = {
  eyebrow: "THE PATH",
  title: "Not a pivot — a decade of convergence",
  intro:
    "I never switched into AI design at one dramatic moment. In hindsight it was a gradually converging path — the titles kept changing, but the problem stayed the same: turning complex technology, business goals, and real human needs into product experiences that can be understood, validated, and shipped.",
  stages: [
    { discipline: "Industrial Design", org: "California College of the Arts", gained: "Systems thinking, rapid prototyping, validating in real contexts" },
    { discipline: "UX & Service Design", org: "CBi ChinaBridge", gained: "From single products to user journeys and service systems" },
    { discipline: "Digital Product Design & Management", org: "Capgemini", gained: "Aligning business, product, technology, and organization" },
    { discipline: "Enterprise AI Experience & Workflow Design", org: "BCG", gained: "Defining how models enter real workflows — what AI owns, what people own" },
  ],
  nowLabel: "NOW",
  statements: [
    "The real turn happened at BCG. The hardest questions in enterprise transformation were never whether the technology worked — but whether frontline teams would use it, whether leadership believed it created value, whether IT and data could support it, and where AI should replace, assist, or hand decisions back to people.",
    "So my work isn't training models — it's defining the boundary between model and human: how people read model output, when human judgment steps in, and how the system earns trust, feedback, and continuous improvement. Facing uncertain model capability, the answer isn't designing a 'perfect AI' in one shot — it's prototyping fast, watching how people and models collaborate, and adjusting the boundary between them. Industrial design taught me that method, and it still works.",
  ],
}

export const galleryConfig: GalleryConfig = {
  sectionLabel: "SELECTED WORK",
  title: "Four AI products, one thread",
  lede: "AI drafts, people sign off. The first one runs live below: scroll, and the demo plays along.",
  exhibitIds: ["briefing-agent", "nora-hiring", "ai-short-drama"],
  exhibitDemoLabel: "Try the demo",
  exhibitReadLabel: "Read the case",
  exhibitRoleLabel: "Role",
  archiveLabel: "MORE PROJECTS",
  archiveTitle: "More projects",
  projects: [
    {
      id: "manufacturing-copilot",
      title: "Manufacturing Copilot",
      location: "Shanghai",
      year: "2024",
      image: "images/cases/factory-ai-copilot.jpg",
      subtitle: "Two problems, one human–machine contract.",
      meta: [
        { label: "Role", value: "UX Lead" },
        { label: "Client", value: "Leading EMS manufacturer" },
        { label: "Domain", value: "Enterprise AI · Smart Manufacturing" },
        { label: "Duration", value: "3 months" },
        { label: "Outcome", value: "PoC validated by the client and formally greenlit" },
      ],
      sections: [
        {
          label: "Background",
          statement: "\"Where can GenAI improve production?\" — the question named no user, no task, and no boundary of responsibility, so design could not begin from it directly.",
          paragraphs: [
            "The client was a leading global EMS manufacturer. In early 2024, as product types, equipment, and processes grew ever more complex, a production system long carried by senior staff's experience began to strain — the client wanted to explore where generative AI could help, but the brief they brought was wide open: it named no role to serve, no task to solve, no data required, and no responsibility for the AI.",
            "As UX Lead, the first move I helped make was turning a technology-centered question into a task-centered one: which role, completing which task, is slowed by which gap in information or judgment — and is AI the right answer to that gap?",
          ],
        },
        {
          label: "Research Findings",
          statement: "The real bottleneck was not the absence of a Q&A tool — it was that decision-makers could not assemble a complete, trustworthy task context.",
          paragraphs: [
            "Weeks of field research covered front-line operators, engineers, production managers, and maintenance crews. The findings converged on four points — mutually exclusive, jointly covering every link in why production judgment is hard: first, fragmented data and knowledge — production data, equipment information, process documents, and past experience scattered across sources, with no unified task context; second, experience locked in individuals — critical judgment held by a few senior staff, resisting systematic reuse; third, a long incident chain — anomalies relayed across operators, engineers, maintenance, and managers, with information degrading at every handoff; fourth, the learning-cost constraint — the front line cannot absorb a complex tool, so anything new must embed inside existing tasks rather than add a process on top.",
          ],
        },
        {
          label: "Scenario Selection",
          statement: "Ranked by a four-dimension framework rather than technical novelty, scheduling and process tuning emerged as two complementary pilots.",
          paragraphs: [
            "The framework asks only two groups of questions. Is it worth doing: user task value — is it frequent, clearly inefficient, experience-dependent; and business value — can it cut downtime and rework, can it scale across lines. Can it be done: data maturity — is the data accessible, usable, and linkable to real production context; and technical & risk feasibility — is the error cost containable, can a human review the output. Priorities were confirmed jointly by business, technology, and project teams.",
            "The conclusion was a complementary pair of pilots: production scheduling validates a plan-recommendation Copilot — a multi-constraint coordination task where the AI gathers context, flags conflicts, generates candidate plans, and explains the trade-offs; process tuning validates a knowledge-assistance Copilot — an experience-dense knowledge task where the AI retrieves similar cases and proposes parameter ranges with their evidence. One answers macro resource coordination, the other micro process optimization — together testing whether a production Copilot can extend to more tasks.",
            "What we chose not to do matters just as much: automatic line-stops and direct equipment control were out of the first phase. A PoC is not about maximum automation — it is about whether AI can offer advice that is credible, reviewable, and embedded in the existing workflow.",
          ],
        },
        {
          label: "Workflow Design",
          statement: "The workflow was split cleanly in two: the AI owns the context, the human owns the decision.",
          paragraphs: [
            "Take equipment fault diagnosis. Traditionally, one anomaly travels a long chain — describe the problem, reach an engineer, pull equipment documentation, hunt for historical cases, check machine state, propose candidate causes, decide the repair. The redesigned Copilot workflow cuts that chain in half: the AI aggregates machine and task context, retrieves documents and past cases, generates candidate causes with a troubleshooting order, and shows its evidence and sources; the human verifies conditions on the floor, judges whether the advice applies, approves any repair or parameter change, and owns the final production decision.",
            "Conversation is the entry point, not the product. The interface also carries task context, source citations, risk warnings, blast radius, human confirmation steps, and decision records — every acceptance and rejection, with its reason, flows back into the knowledge base as reusable organizational experience. Anything less would be a clever-looking chat window that cannot carry a production task.",
          ],
        },
        {
          label: "Outcomes",
          statement: "What the PoC validated was the collaboration model and implementation feasibility — not business numbers.",
          paragraphs: [
            "The validation converges on three points: front-line users understood and accepted the \"AI advises, humans decide\" collaboration model; the core workflow held up in near-real tasks; and the prerequisites for scaling — data quality, context completeness, system integration, permission governance, and continuous evaluation — were mapped one by one.",
            "The deliverable was a product blueprint of five priority scenarios — new-model tuning, mass-production tuning, production scheduling, equipment fault diagnosis, and a production app hub — together with a potential-value estimate built from business interviews and scenario assumptions. That estimate exists to compare opportunity priorities: it is a projection, not post-launch performance.",
            "The final answer came from the client: the PoC passed validation and the project was formally greenlit into MVP. What the three-month pilot established was not a chat tool, but a human–AI collaboration model that can be scaled.",
          ],
        },
        {
          label: "Reflections",
          tone: "reflection",
          paragraphs: [
            "The project left me with one conviction: the hardest part of enterprise AI is not generating a plausible answer — it is answering four questions. Does the AI have the context the task requires? Can the user understand and verify its evidence? Which decisions must stay with people? And how does the system turn every use into reusable organizational knowledge?",
          ],
        },
      ],
      decisions: [
        { title: "Conversation beside the floor", rationale: "The two-pane structure keeps the workbench and the agent side by side: as the dialogue deepens, machine data, charts, and task state update in step. A recommendation must stand on live evidence, not on a lone line in a chat log." },
        { title: "Verdict first, evidence second", rationale: "Every alert card leads with the conclusion, followed by the KPI and the trend line — with card heights and information hierarchy deliberately aligned, so the front line knows which card to act on at a glance." },
        { title: "Actions live in context", rationale: "Each suggested action sits directly inside the conversation flow instead of a menu. On a factory floor there is no patience for 'go find it' — the next move must be within reach." },
        { title: "Progress is a promise", rationale: "Task state and progress indication stay visible at all times, so people know which step the AI is on and how many remain. The feeling of losing control is the front line's first reason to resist AI." },
        { title: "Overridable, therefore adoptable", rationale: "Every recommendation defaults to human confirmation and costs nothing to overturn. Explainable, traceable, overridable — the preconditions for AI advice to be accepted on the floor." },
      ],
    },
    {
      id: "briefing-agent",
      title: "DeckBuddy",
      location: "Shanghai",
      year: "2026",
      image: "images/project-4.jpg",
      subtitle: "From a vague request to a slide that holds up under scrutiny.",
      meta: [
        { label: "Role", value: "Product Lead" },
        { label: "Client", value: "Leading consultancy · Internal product" },
        { label: "Domain", value: "AI Workflow · Presentation Production" },
        { label: "Outcome", value: "Higher throughput & consistency" },
      ],
      sections: [
        {
          label: "Background",
          statement: "Rework's root cause was not execution — it was that requirements were never made clear.",
          paragraphs: [
            "The project grew out of a real pain point inside the internal production team: consultants often couldn't say clearly whether they wanted reformatting, polishing, or a full rebuild — designers were left guessing, rework piled up, and complaints followed.",
          ],
        },
        {
          label: "The Challenge",
          statement: "Where the time went revealed the answer: the sink was never ideation, but repetitive execution.",
          paragraphs: [
            "I ran internal interviews and found the deeper pattern: the real time sink in presentation production was never ideation — it was the repetitive work of briefing, layout adjustment, screenshot reconstruction, and quality checks.",
          ],
        },
        {
          label: "The Users",
          statement: "One tool must serve three audiences whose expectations of the same AI diverge by nature.",
          paragraphs: [
            "The research also surfaced the tool's real difficulty: it must serve three audiences with fundamentally different needs. Junior Associates simply want to polish a slide — whose direction and rough framing the PL has already set — into presentable quality, since hands-on slide writing and beautification are their daily work. Seasoned Consultants care about turning their own insights into a structured page quickly — which template for the page, which data-visualization form, how pages connect logically — to earn the PL's approval. And senior PLs (project leaders) and Principals, carrying revenue targets and resource-allocation power, weigh whether the narrative and angle are persuasive enough to win the client's buy-in and repeat business, answering to the partners' expectations. The three groups think from different altitudes, so their expectations of the same AI diverge by nature — the design must address each group's needs on its own terms, not hand down an averaged answer that serves no one well.",
          ],
        },
        {
          label: "Design Approach",
          statement: "The AI takes on communication and execution; people keep judgment and the final call.",
          paragraphs: [
            "The first layer of AI intervention is the briefing itself: consultants simply pour in their existing thoughts and materials, and the AI proactively clarifies what is missing — who is this page for, what argument should it support, where is the data — turning a vague request into a structured brief both sides confirm. Unclear communication is the root of rework, so clarity happens before any work begins.",
            "Once the brief is confirmed, generation begins: the AI organizes the narrative argument-first, expanding the consultants' existing insights into a page that is clearly structured, logically rigorous, and content-rich — layout automatically aligned to the corporate template library, fully editable throughout. It doesn't finish the work for people; it lets them refine from an 80-point draft. Each group's needs are met here: for Associates, the AI takes over the foundational polish of layout and language; for Consultants, it recommends suitable single-page templates and data-visualization forms while untangling cross-page logic; for PLs and Principals, it lays out a clear narrative skeleton for them to sharpen the angle and persuasiveness.",
            "Human judgment is explicitly positioned: the core argument is decided by the consultant, high-value pages are flagged for human confirmation, layout options are chosen by people rather than the AI, and the final output is checked by a designer.",
          ],
        },
        {
          label: "Outcomes",
          statement: "What shipped was not a tool, but a repeatable production capability.",
          paragraphs: [
            "I led the product concept, service model, and proof-of-concept (PoC) roadmap end to end. Its value lies in repeatability — design throughput and delivery consistency no longer depend on any individual's form on the day.",
          ],
        },
        {
          label: "Reflections",
          tone: "reflection",
          paragraphs: [
            "This project gave me a concrete answer to 'will AI replace designers': AI can take over repetitive execution, but whether the brief is clear, whether the story persuades, and whether the final deck passes — those judgments must stay with people. The hard part is not getting AI to do more; it is drawing the division of labor between people and AI clearly — in the interface, not in a document. That list of 'decisions only humans can make' has become my starting point on every AI product since.",
          ],
        },
      ],
      decisions: [
        { title: "Ask who you are first", rationale: "Associate, Consultant, and PL / Principal are three distinct need lines. The role choice at entry is not a survey — it directly changes how deeply the AI intervenes: foundational polish, structured expression, or narrative skeleton." },
        { title: "Rework starts as unclear communication", rationale: "The AI's first intervention is the briefing itself: it proactively clarifies who the page is for, what argument it must support, and where the data lives — clarity happens before the work, not after the delivery." },
        { title: "Refine from an 80-point draft", rationale: "The AI produces an editable first draft, not a final deck: layout aligned to the corporate template, content editable throughout. The metric that matters is not replacement rate — it is the quality of the starting point." },
        { title: "Layouts are chosen by people", rationale: "On the 'recommendation & trade-offs' page, the AI offers layout options A and B with reasoning — but the call is always human. Judgment stays with the profession; that is the boundary of professional dignity." },
        { title: "Human positions, explicitly marked", rationale: "The core argument is the consultant's call, high-value pages are flagged for human confirmation, and final output passes a designer's check. Human in the loop is not a slogan — it is a set of explicit marks in the interface." },
      ],
    },
    {
      id: "nora-hiring",
      title: "HireNow",
      location: "Shanghai",
      year: "2024",
      image: "images/cases/nora-hiring.jpg",
      subtitle: "One résumé, two destinies.",
      meta: [
        { label: "Role", value: "Product Experience Design" },
        { label: "Client", value: "HireNow · Hillhouse-backed startup" },
        { label: "Domain", value: "Two-sided Platform · AI Matching" },
        { label: "Outcome", value: "Core two-sided experience, 0→1" },
      ],
      sections: [
        {
          label: "Background",
          statement: "The matching gap was two-sided: employers could not reach the talent, and seekers never heard back.",
          paragraphs: [
            "HireNow set out to fix matching efficiency in overseas tech hiring: employers abroad struggled to reach the right Chinese tech talent, and seekers' résumés vanished into silence.",
          ],
        },
        {
          label: "The Challenge",
          statement: "A two-sided experience must hold on both ends at once — imbalance on one side starves the other.",
          paragraphs: [
            "A two-sided platform connects employers on one side and job seekers on the other. The hard part is that both experiences must hold at once — imbalance on one side starves the other of supply.",
          ],
        },
        {
          label: "The Users",
          statement: "The two sides' anxieties are entirely different: employers don't need more résumés, and seekers don't need another channel.",
          paragraphs: [
            "The two sides carry entirely different anxieties. On the employer side are overseas hiring teams: screening is expensive, and candidates from China sit behind a natural layer of distance — they don't need more résumés, they need recommendations whose reasoning they can read. On the seeker side are Chinese tech professionals: applications vanish without a word, they don't know where they fall short or how to improve — they don't need another channel, they need transparency and a sense of direction. The design must convince both sides at once.",
          ],
        },
        {
          label: "Design Approach",
          statement: "Explainability buys the employer's trust; transparency buys the seeker's patience.",
          paragraphs: [
            "On the employer side, I designed around explainable matching: every candidate arrives with a match score and its reasoning. Employers can open a profile or reject with one tap — every rejection flows back to train the recommendation model. For the first time, the hiring funnel (invited / pending / not a fit) is visible in real time. On the seeker side, the goal was to make waiting transparent: a Skill Map radar shows people where they stand, HireNow auto-applies and tracks every application's state, and the career agent turns spray-and-pray into a directed conversation.",
            "Human judgment stays at the center of the system: the match score is the AI's confidence, not the AI's decision — every acceptance and rejection from employers defines the model's next round of recommendations.",
          ],
        },
        {
          label: "Outcomes",
          statement: "A two-sided experience built 0→1: employers dare to trust, seekers dare to wait.",
          paragraphs: [
            "The core two-sided experience went from 0 to 1 on that foundation: employers could read the reasoning behind every recommendation, seekers could see the status of every application.",
          ],
        },
        {
          label: "Reflections",
          tone: "reflection",
          paragraphs: [
            "Building a two-sided product taught me two things. First, fairness is not sameness: employers and seekers want entirely different things, and design is not splitting the difference — it is making each side feel the platform is on their side. Second, feedback must be visible: only when employers see their rejections actually change the recommendations will they keep trusting the system. Trust is never claimed — it is verified, one interaction at a time.",
          ],
        },
      ],
      decisions: [
        { title: "Confidence, not a decision", rationale: "The score is never a black box: it is derived in real time from six weighted dimensions — hard skills, soft skills, experience, timezone overlap, English, and compensation fit — and every dimension bar in the profile is the score's reasoning made visible. A 'Confidence, not a decision' cue keeps human judgment at the center of the system." },
        { title: "Rejection is training", rationale: "'Not a Fit' demands a reason, and each reason maps to a dimension's weight: 'Rate too high' raises compensation fit, 'Not senior enough' raises experience, 'Timezone mismatch' raises timezone overlap — while similar profiles are trimmed on that dimension. Scores re-rank across the pool in real time, the bars themselves shift, and a 'HireNow learned' note states exactly what the model took away." },
        { title: "Deal-breakers, front-loaded", rationale: "Timezone overlap, visa status, and availability surface on the first layer of cards and profiles, with visa-free marked green. Cross-border matches die on these facts — every second they show up late costs both sides time." },
        { title: "Never break the screening flow", rationale: "Inside the profile drawer, ← / → flips to the next candidate and Esc closes, with the order strictly following the live ranking. Screening is a high-frequency continuous act — every trip back to the list is a broken flow." },
        { title: "Decisions are relative", rationale: "Compare mode puts two candidates side by side: tornado bars make each dimension's winner obvious, and the overall leader is explicitly marked. Hiring decisions are rarely absolute — they are a trade-off between two people." },
        { title: "Density is a choice", rationale: "List and grid views: dense rows for scanning, full cards for reading closely. The tool should adapt to one's working rhythm, not the other way around." },
      ],
    },
    {
      id: "ux-metrics",
      title: "UX Metrics System",
      location: "Shanghai",
      year: "2023",
      image: "images/cases/ux-metrics.jpg",
      subtitle: "Making the value of experience measurable.",
      meta: [
        { label: "Role", value: "Senior UX Strategy Consultant" },
        { label: "Client", value: "A global digital tech company" },
        { label: "Domain", value: "Experience Strategy · Measurement" },
        { label: "Outcome", value: "Strategy proposal · unshipped" },
      ],
      sections: [
        {
          label: "Background",
          statement: "Without a shared definition of good experience, leadership could not compare and teams had no common evidence.",
          paragraphs: [
            "In 2023, the research arm of a global digital technology company set out to build a measurement system for a core product in strategic transition — one that could hold business goals and user experience in the same frame. Teams lacked a shared definition of good experience: metrics, data sources, and evaluation methods were all local. Leadership could not compare experience performance across teams, and product teams had no common evidence for spotting problems or validating redesigns.",
          ],
        },
        {
          label: "Scope & Status",
          statement: "This case presents a complete strategic proposal, not a shipped system — the boundary is stated first.",
          paragraphs: [
            "This was a four-week strategic engagement: as senior UX strategy consultant, I led stakeholder interviews, research synthesis, the experience-metrics framework, and the pilot plan. The engagement ended at the proposal stage when the client's budget priorities shifted — so this case presents a complete strategic proposal and its reasoning, not a shipped system.",
          ],
        },
        {
          label: "The Challenge",
          statement: "Four difficulties had to hold at once: comparability, long horizons, unity, and difference.",
          paragraphs: [
            "Four difficulties had to be solved at once. Comparability: experience gains and costs must be converted into a single unit before any trade-off is legitimate. Long horizons: A/B tests and surveys only capture short-term behavior, while experience-driven churn unfolds quietly over months. Unity: one system must cover every business and cohort without collapsing under its own metric count. And difference: losing a high-value user and losing a dormant one cost very different things.",
          ],
        },
        {
          label: "Design Approach",
          statement: "A two-layer framework and one causal chain translate experience into business value.",
          paragraphs: [
            "The proposal was a two-layer UX measurement framework: universal metrics keep businesses comparable, contextual metrics preserve each business's specifics. The layers connect through a causal chain — product-level metrics as independent variables, driving short-term experience satisfaction, predicting long-term satisfaction, and finally converting into business value — with classic generalized linear models providing explainable relationships rather than a black-box score.",
            "To ground the framework, we ran a sprint of desk research and expert interviews: decomposing benchmark products' core scenarios, metrics and tracking design, business models and internal decision flows — building a metric pool across business, satisfaction and product dimensions, then grading each entry as an outcome metric or a key lever. Red lines came before optimization: whatever the commercial goal, certain experience floors are non-negotiable and were written into the system.",
          ],
        },
        {
          label: "Outcomes",
          statement: "Four weeks delivered the full framework and sample dashboards — unvalidated against live data, and that is the honest boundary.",
          paragraphs: [
            "In four weeks we delivered the complete two-layer framework, the benchmark metric-pool analysis, key insights, and sample dashboards for both business-value and product dimensions (illustrative interfaces with anonymized data). The system was never validated against live data.",
          ],
        },
        {
          label: "Reflections",
          tone: "reflection",
          paragraphs: [
            "This project lifted my design question one level up: from 'how do we design good experience' to 'how do we prove experience is worth investing in.' A metrics system is not really about measurement — it is translation: rendering experience into a language the business can hear, and fund. The proposal never shipped, but the lens stayed with me: on every design decision since, I first ask whether its cost and its return can be laid on the same table.",
          ],
        },
      ],
      decisions: [
        { title: "One unit, or no trade-off", rationale: "Experience and business metrics may be many, but the model's final output must converge on a single unit — monetary value. Without a common scale, trading experience for revenue remains a slogan." },
        { title: "Short-term signals, long-term churn", rationale: "Experience-driven churn is a slow drift over three to six months; by the time long-term metrics move, it is too late. The model reads short-term signals to predict long-term churn, moving the alarm to a moment when intervention still helps." },
        { title: "One system, every business", rationale: "Every team with its own definitions means no cross-team comparison and no story for leadership. A single framework covers all businesses and cohorts, with the metric pool graded into outcome metrics and levers to keep complexity shippable." },
        { title: "Same metric, different weights", rationale: "Losing a young high-value user and losing a dormant user cost very different amounts. The value model applies different value factors per cohort — egalitarian averaging here is not fairness, it is distortion." },
        { title: "Red lines before optimization", rationale: "The system answers not only how to improve but what never to do: no homepage pop-ups, one consistent browsing surface, restrained marketing pushes. Experience floors are written into the system, not left to each release's conscience." },
      ],
    },
    {
      id: "dg-portal",
      title: "DG Portal",
      location: "Shanghai",
      year: "2022",
      image: "images/cases/dg-portal.jpg",
      subtitle: "Trusted, actionable data — for everyone.",
      meta: [
        { label: "Role", value: "Product & Experience Design" },
        { label: "Client", value: "L'ORÉAL" },
        { label: "Domain", value: "Data Platform · Enablement" },
        { label: "Outcome", value: "Up to -50% data-handling time" },
      ],
      sections: [
        {
          label: "Background & Challenge",
          statement: "Data lived across 56 sources — employees spent their time collecting and reconciling, not deciding.",
          paragraphs: [
            "L'ORÉAL's enterprise data lived across 56 sources and 20+ datasets with inconsistent business logic — employees spent hours every month collecting, cleaning, and reconciling. The mandate was clear: build on a Shared Domain Data Set (SDDS) and get employees across the company to actually use data in their daily work.",
          ],
        },
        {
          label: "Design & Users",
          statement: "Data literacy is not an afterthought — the training system was built into the product itself.",
          paragraphs: [
            "I segmented users into three groups — business users, power users, and data specialists — and designed personalized learning paths embedded directly into the platform's Learning Center. Data literacy became part of the product, not an afterthought.",
          ],
        },
        {
          label: "Outcomes",
          statement: "One portal later, monthly data-handling time per person was cut in half.",
          paragraphs: [
            "The result was one portal across 18 data domains, built on three core functions: Learning Center, Data Catalog, and Data Quality. Monthly data-handling time dropped from 8 to 4 hours per person — savings of up to 50%.",
          ],
        },
        {
          label: "Reflections",
          tone: "reflection",
          paragraphs: [
            "This project taught me that the biggest barrier for a data platform is not technology but people: launch is only the beginning — whether employees are willing and able to use the tool decides whether the project succeeds. Since then, 'helping people learn' has weighed as much as 'getting the features right' in my enterprise work.",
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
      subtitle: "A CRM that fits in a medical rep's pocket.",
      meta: [
        { label: "Role", value: "UX/UI Designer" },
        { label: "Client", value: "AstraZeneca" },
        { label: "Domain", value: "Mobile CRM · Pharma Digital" },
        { label: "Outcome", value: "One mobile platform for 14 user types" },
      ],
      sections: [
        {
          label: "Background & Challenge",
          statement: "The rep's core work happened away from the desk — exactly where the PC-only system could not follow.",
          paragraphs: [
            "In 2021, AstraZeneca Shanghai engaged our team to build a mobile CRM for medical sales reps. The existing system ran on a PC-based Salesforce architecture — reps couldn't check client information on the road, schedules were opaque, and approvals vanished into a black box. The rep's core work scenario was precisely nowhere near a desk.",
          ],
        },
        {
          label: "Design & Users",
          statement: "The design orbits a rep's real day, not the system's feature list.",
          paragraphs: [
            "We ran a full design audit of the legacy system, distilled four core pain points, then designed complete journeys and flows for 14 user types across 5 business units — validating and iterating with stakeholders through multiple rounds. The final design orbits a rep's day: a home page aggregating KPIs and frequent actions, client management with pinning and potential grading, and two-way transparent approvals — plus a help center built for a high-turnover team.",
          ],
        },
        {
          label: "Outcomes",
          statement: "For the first time, a rep's core work could be done from a phone.",
          paragraphs: [
            "AstraZeneca gained its first unified mobile business platform.",
          ],
        },
        {
          label: "Reflections",
          tone: "reflection",
          paragraphs: [
            "Auditing the old system taught me something: its problem was not missing features, but that the moments reps needed it most — out on the road, between visits — were exactly the moments it could not be used. Since then, I always look at how a user's real day unfolds before writing a feature list.",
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
      subtitle: "A system that adapts to salespeople — not the other way around.",
      meta: [
        { label: "Role", value: "Product & Experience Design" },
        { label: "Client", value: "HIKVISION" },
        { label: "Domain", value: "Enterprise System Redesign · Retail Digital" },
        { label: "Outcome", value: "End-to-end sales flow rebuild" },
      ],
      sections: [
        {
          label: "Background & Challenge",
          statement: "The system was built for control — salespeople were forced to adapt, and breakpoints were daily routine.",
          paragraphs: [
            "HIKVISION's store sales ran on an SAP system designed for operators and administrators — control-first, with salespeople forced to adapt. Breakpoints and rework were simply part of every day.",
          ],
        },
        {
          label: "Design & Users",
          statement: "A re-layered architecture, rebuilt around the three flows that matter: quotation, ordering, and fulfillment.",
          paragraphs: [
            "Starting from a gap analysis, we re-layered the architecture — front-end sales scenarios, a central data platform, and the SAP/WMS back end — then mapped end-to-end journeys and information architecture along the three main flows: quotation, ordering, and fulfillment. Four principles governed the design: minimalism, efficiency, readability, and modularity — only what matters on each screen, everything readable at a glance.",
          ],
        },
        {
          label: "Outcomes",
          statement: "For the first time, the sales flow worked to help salespeople close, not to keep them in check.",
          paragraphs: [
            "Breakpoints and rework were no longer part of every day.",
          ],
        },
        {
          label: "Reflections",
          tone: "reflection",
          paragraphs: [
            "Redesigning a legacy system, the hardest part is not drawing new screens — it is changing how people see the system: is it there to keep staff in check, or to help the front line succeed? 'Who does this system serve?' has been my first question on every enterprise project since.",
          ],
        },
      ],
    },
    {
      id: "ai-short-drama",
      title: "JuChuang AI",
      location: "Shanghai",
      year: "2026",
      image: "images/cases/ai-short-drama.jpg",
      subtitle: "Turning \"AI drafts, humans finalize\" into a working production line.",
      meta: [
        { label: "Role", value: "Solo design & full-stack build" },
        { label: "Client", value: "Personal project" },
        { label: "Domain", value: "AI content production · Creative workflow" },
        { label: "Duration", value: "MVP loop complete, iterating" },
        { label: "Outcome", value: "One sentence to a playable short drama" },
      ],
      sections: [
        {
          label: "Background",
          statement: "For eight years I drew the line between AI and people on client projects — this time, I wanted to build that line into a working product myself.",
          paragraphs: [
            "AI-generated short drama is a format I have followed closely: generative models make 'one person produces a series' conceivable for the first time, yet most tools stop at one-shot generation — prompt in, clip out, and then what? Real drama production is a continuous process: story, characters, storyboard, shots, timeline, export — every step builds on the last.",
            "Consulting deliverables usually stop at strategy and PoC; the boundaries live in documents and prototypes. This personal project is my own proof: can the 'AI drafts, humans finalize' method be carried end to end by one person — from a one-sentence story idea to a playable 60-second short drama?",
          ],
        },
        {
          label: "The real question",
          statement: "The question was never 'can AI generate footage' — it is 'how does generated content enter a controllable production line'.",
          paragraphs: [
            "AI generation is inherently uncertain: the same prompt yields a different result every time. Production demands certainty: immutable versions, comparable revisions, recoverable failures, auditable change. That is the contradiction — wire an uncertain model directly into a process that needs determinism, and you get chaos, not productivity.",
            "So the product's backbone is not the generative model but the production order built around it: brief, proposal, characters, storyboard, timeline, export — all immutable versioned entities; jobs are engineered to never double-run, never get lost, and always recover; every approval, rejection and rollback is recorded. Models can be swapped at any time; the order does not change.",
          ],
        },
        {
          label: "Workflow design",
          statement: "The pipeline is cut by five human approval gates: AI drafts every step, people decide what ships.",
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
          statement: "In a creative tool, engineering correctness is experiential trustworthiness.",
          paragraphs: [
            "A single video generation can take ten minutes. Whether users dare to hand that time to the system depends on whether its promises are kept: the task center separates 'elapsed time' from 'reference estimate' — one is a real clock ticking every second, the other a clearly labeled guess; progress streams over SSE with resumable reconnects; on cancel or failure, entity state and credit reservations recover safely.",
            "Jobs resume automatically after a process restart, and a deterministic mock provider — same input, same output — makes the whole loop testable. These engineering decisions, invisible to users, compound into trust they can see.",
          ],
        },
        {
          label: "Outcome",
          statement: "One person, one methodology, one working production line.",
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
  sectionLabel: "CAREER · 履历",
  title: "Career",
  jobs: [
    {
      period: "2022 — Present",
      company: "BCG · Boston Consulting Group",
      role: "Senior Experience Designer",
      location: "Shanghai",
      summary:
        "Enterprise AI and digital transformation for Fortune 500 clients across manufacturing, finance, and insurance. The last two years have centered on two things: experience design for enterprise AI workflows, and building and optimizing AI-powered creative workflows — owning experience strategy and product design from opportunity discovery to PoC validation.",
      logoPath: "images/logos/bcg.svg",
    },
    {
      period: "2020 — 2022",
      company: "Capgemini",
      role: "Senior Digital Product Manager II",
      location: "Shanghai",
      summary:
        "Led discovery and delivery of four multi-market enterprise digital products spanning real estate, automotive, retail, and pharma. Promoted within 18 months — and once took the stage as host of the company annual conference.",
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
    {
      period: "Summer 2016",
      company: "frog Design",
      role: "Design Intern",
      location: "United States",
      summary:
        "Junior-year summer at the legendary design consultancy frog — hands-on product and experience design, and a first taste of professional design practice.",
      logoPath: "images/logos/frog.svg",
    },
  ],
  clientsLabel: "SELECTED CLIENTS",
  clientsTitle: "Clients who trusted me with their projects",
  clients: [
    { name: "Ant Group", industry: "Fintech" },
    { name: "AstraZeneca", industry: "Pharma & Healthcare" },
    { name: "IKEA", industry: "Retail" },
    { name: "L'Oréal", industry: "Beauty & Personal Care" },
    { name: "BMW", industry: "Automotive" },
    { name: "Hikvision", industry: "AIoT" },
    { name: "Huawei", industry: "Telecom & Tech" },
    { name: "Hon Hai (Foxconn)", industry: "Manufacturing" },
  ],
  resumeLabel: "Download Full Résumé",
  resumePath: "resume-linfeng-hua.pdf",
}

export const aboutConfig: AboutConfig = {
  backLabel: "Back",
  eyebrow: "EXPERIENCE · 经历",
  heroTitle: "From the Qinhuai River to the Huangpu",
  scrollHint: "Scroll, and walk the road with me",
  cities: [
    {
      id: "nanjing",
      name: "Nanjing",
      latin: "南京",
      year: 1994,
      caption: "Where the story begins.",
      coords: "32.06°N 118.80°E",
    },
    {
      id: "raleigh",
      name: "Raleigh",
      latin: "罗利",
      year: 2011,
      caption: "The first long journey — landing on the American East Coast.",
      coords: "35.78°N 78.64°W",
    },
    {
      id: "sanfrancisco",
      name: "San Francisco",
      latin: "旧金山",
      year: 2013,
      caption: "Industrial design at CCA: systems thinking, rapid prototyping.",
      coords: "37.77°N 122.42°W",
    },
    {
      id: "shanghai",
      name: "Shanghai",
      latin: "上海",
      year: 2018,
      caption: "Home — bringing design into real business.",
      coords: "31.23°N 121.47°E",
    },
  ],
  presentLabel: "Present",
  clusterLabel: "Origin & destination · ~300 km apart",
  bioLabel: "ABOUT · 关于",
  bioTitle: "Linfeng Hua",
  bioParagraphs: [
    "A US-trained designer, now at BCG. Over eight years, what I design has shifted from physical products to organizations and human–machine collaboration — but the yardstick has never changed: always human scale, turning complex systems into experiences people can understand, trust, and actually want to use.",
    "Living between Nanjing and America's two coasts left me with two ways of seeing. The East taught me holism and restraint — reading relationships, honoring white space. The West taught me evidence and candor — pressing for logic, letting every voice be heard. In me they are not a compromise; they calibrate each other.",
    "That duality shapes my design philosophy: reverence for systemic complexity, insistence on the concrete human. I believe good experience is like good hospitality — thoughtful yet restrained; and the more powerful the technology, the more at ease people should feel, never smaller. My focus on enterprise AI experience and workflow design is that belief made concrete — AI and people, each in their right place.",
  ],
  eduLabel: "EDUCATION · 教育",
  eduItems: [
    {
      period: "2013 — 2018",
      school: "California College of the Arts",
      detail: "BFA Industrial Design · Minor in Interaction Design",
    },
  ],
  contactCtaLabel: "Get in touch",
  contactCtaHref: "mailto:hualinfeng2020@gmail.com",
  teaserLabel: "EXPERIENCE · 经历",
  teaserTitle: "Experience",
  teaserLine: "From Nanjing to Shanghai, via Raleigh and San Francisco — before the résumé, a transpacific journey.",
  teaserCta: "Walk the journey",
}

export const footerConfig: FooterConfig = {
  visionText:
    "Eight years in, the feedback I value most is never about being 'beautiful' — it is the user's quiet 'oh, of course.' If you are building products meant to be truly used, I would love to hear from you.",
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
        { text: "NVIDIA GenAI LLMs", href: "" },
        { text: "Azure AI Fundamentals", href: "" },
        { text: "BCG · GenAI Fluency", href: "" },
      ],
    },
    {
      heading: "Based in",
      entries: [{ text: "Shanghai, China\nHigh school & college in the US\nBFA Industrial Design, CCA · Minor in Interaction Design" }],
    },
  ],
  copyright: "© 2026 HUA LINFENG · 华临风",
  videoPath: "",
}

export const projectDetailConfig: ProjectDetailConfig = {
  backLabel: "← Back",
  demoLabel: "Interactive demo — click an alert or ask something",
  koraDemoLabel: "Interactive demo — open a candidate profile, or chat with HireNow",
  briefingDemoLabel: "Interactive demo — pick a role, brief it well, then let the AI draft",
  dramaDemoLabel: "Interactive demo — one sentence to a finished short drama, five gates approved by you",
  icustomerDemoLabel: "Interactive H5 — find a client, open the profile, then create a visit",
  playLabel: "Try it live",
  collapseLabel: "Back to poster",
  decisionsLabel: "Design decisions — every detail has a reason",
  nextLabel: "Next project",
}

export const worksIndexConfig: WorksIndexConfig = {
  indexLabel: "Works index",
  indexAriaLabel: "Works index — open any case directly",
  closeLabel: "Close",
  currentLabel: "Reading now",
  browseGalleryLabel: "Back to the gallery, in narrative order",
  featuredLabel: "Featured · AI products",
  moreLabel: "More · Enterprise systems & platforms",
  personalLabel: "Personal · Independent build",
  chaptersLabel: "Chapters",
  overviewLabel: "Overview",
  demoEntryLabel: "Live demo",
  decisionsEntryLabel: "Decisions",
  nextEntryLabel: "Next project",
}

export const copilotShowcaseConfig: CopilotShowcaseConfig = {
  sectionLabel: "Enterprise AI · Smart Manufacturing / Leading EMS manufacturer",
  title: "Manufacturing Copilot, running live",
  caption: "Scroll to watch a vague question become a trustworthy human–machine collaboration.",
  scenes: [
    "The client's brief was wide open: where can GenAI help production?",
    "A four-dimension screen picked the pilots — tuning, the most experience-dense task.",
    "Process curves, similar cases, material windows — pulled at once.",
    "Every recommendation shows its evidence, scope, and risks.",
    "Operators can push back — and get a verifiable answer.",
    "Accept or reject, every call is logged and fed back — the decision stays human.",
  ],
  ctaLabel: "View Full Case Study",
  skipLabel: "Skip demo",
}

export const agentMethodConfig: AgentMethodConfig = {
  eyebrow: "METHOD · HOW I DESIGN AGENTS",
  title: "How I design agents",
  intro: "My job is not training models; it is drawing the line between what the AI does and what people decide. Each of the six principles below is a design decision from a real project.",
  loopLabel: "One trustworthy human–AI loop",
  loop: [
    { key: "Context", detail: "Pull the data, documents and past cases" },
    { key: "Propose", detail: "Attach evidence, confidence and risk" },
    { key: "Decide", detail: "A person adopts, probes or rejects" },
    { key: "Learn", detail: "Every call is logged; the system sharpens" },
  ],
  sourceLabel: "From",
  principles: [
    { projectId: "manufacturing-copilot", decision: "Overridable, therefore adoptable" },
    { projectId: "nora-hiring", decision: "Rejection is training" },
    { projectId: "ai-short-drama", decision: "Drafts are not facts" },
    { projectId: "briefing-agent", decision: "Rework starts as unclear communication" },
    { projectId: "manufacturing-copilot", decision: "Progress is a promise" },
    { projectId: "ai-short-drama", decision: "Fail honestly" },
  ],
  toolkitLabel: "AI TOOLKIT · HANDS-ON",
  toolkitTitle: "You only know the edges by using it",
  toolkitIntro: "Each model gets the job it is best at; no single-model bets.",
  toolkit: [
    { name: "Codex", detail: "Reviews backend code." },
    { name: "Claude", detail: "My daily driver, used heavily; it builds the frontend. For design I load two skills, Impeccable and frontend-design. They act as a design system for the agent: left unconstrained it reinvents components and every page drifts in size and colour; with rules in place the output stays consistent, and I make the final calls." },
    { name: "Gemini", detail: "Writes copy." },
    { name: "Harness · Skills", detail: "I regularly write plugins on a DeepSeek harness. The model sets the ceiling; the tools, skills and permissions wired into the harness decide what an agent can actually do." },
    { name: "Local models", detail: "I deploy and run open-weight models myself, and favour mixture-of-experts: each token activates only a few experts, so inference stays fast, and with quantization and experts offloaded to system RAM it runs on mid-range GPUs." },
    { name: "ComfyUI", detail: "Node-based workflows for image and video generation pipelines." },
    { name: "JuChuang AI", detail: "Designed and built full-stack, solo: from a single line of text to a playable short drama.", projectId: "ai-short-drama" },
  ],
}

export const interludeConfig: InterludeConfig = {
  kicker: "Three products, one thread",
  lineA: "AI drafts. ",
  lineB: "Humans finalize.",
}

export const chatConfig: ChatConfig = {
  entryLabel: "Ask AI Linfeng",
  panelTitle: "Ask Linfeng",
  panelSubtitle: "AI twin · grounded in real materials",
  greeting:
    "Hi — I'm Linfeng's AI twin. Ask about his experience, projects, or design philosophy. If his published materials do not cover something, I will say so rather than fill in the gap.",
  placeholder: "Ask about his work, projects, philosophy…",
  suggestions: [
    { label: "What projects is he best at?", prompt: "What kind of projects is Linfeng best at?" },
    { label: "How did Manufacturing Copilot land?", prompt: "Tell me in detail how the Manufacturing Copilot project landed." },
    { label: "What's his design philosophy?", prompt: "What is Linfeng's design philosophy, and how does it show up in his work?" },
  ],
  leadTitle: "Want to reach Linfeng directly?",
  leadBody: "For hiring, collaboration, or a conversation about design, use one of his public contact channels below.",
  errorText: "Connection hiccup — please try again.",
  retryLabel: "Retry",
  thinkingText: "Thinking…",
  disclaimer: "Cited answers only · No sensitive information",
  privacyTitle: "Messages & privacy",
  privacyTriggerLabel: "Privacy policy",
  privacySummary: "Temporary page memory · sent to DeepSeek",
  privacyDetails: [
    "The site code does not write chats to a database, cookies, or browser storage. Messages exist in this page's memory and disappear from the interface after a reload or tab close.",
    "Each question sends the latest 12 conversation messages to the DeepSeek API to generate the next reply.",
    "This site does not use messages to train a model. DeepSeek's published policy permits processing inputs to improve services or train technology, but does not promise a fixed retention period for this site's API requests, so this site cannot promise deletion after a specific number of days.",
  ],
  privacyPolicyLabel: "Read DeepSeek's privacy policy",
  privacyPolicyUrl: "https://cdn.deepseek.com/policies/en-US/deepseek-privacy-policy.html",
  caseCtaLabel: "View full case",
  resumeTitle: "Linfeng Hua · Résumé",
  resumeSubtitle: "PDF · English",
  resumeCtaLabel: "Download",
  actionFallbackText: "The relevant link is below.",
}

export function getProjectById(id: string): ProjectData | undefined {
  return galleryConfig.projects.find((p) => p.id === id)
}
