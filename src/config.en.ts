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
  PaletteConfig,
  ChatConfig,
  ProjectData,
} from './config'

export const siteConfig: SiteConfig = {
  language: "en",
  siteTitle: "Linfeng Hua — Product Designer · AI products",
  siteDescription:
    "Linfeng Hua's portfolio. Trained in industrial design, now on enterprise AI projects at BCG, and the person behind Sympo, an AI thinking tool built from scratch. Based in Shanghai.",
}

export const navigationConfig: NavigationConfig = {
  brandMark: "Linfeng Hua",
  links: [
    { label: "Sympo", targetId: "sympo" },
    { label: "Work", targetId: "gallery" },
    { label: "How I work", targetId: "method" },
    { label: "Experience", targetId: "experience" },
    { label: "About", targetId: "about" },
    { label: "Contact", targetId: "footer" },
  ],
}

export const heroConfig: HeroConfig = {
  wordmarkText: "LINFENG HUA",
  eyebrow: "Product designer, based in Shanghai",
  titleLine1: "Every project here",
  titleLine2: "holds up to questions.",
  paragraphs: [
    "Trained in industrial design at California College of the Arts (CCA). Senior Experience Designer at BCG, focused on enterprise AI products.",
    "Most of my recent work is AI products. At BCG I was responsible for the experience design of two client projects: Manufacturing Copilot, for production scheduling and process tuning, and a cross-border hiring platform. DeckBuddy helps consultants turn a vague request into a presentation.",
    "Sympo is an AI thinking tool I started and built on my own, from concept to interactive demo. Claude carries most of the front end; Codex reviews the back-end code.",
    "Every project below that can be interactive comes with a demo.",
  ],
  ctaText: "View Sympo",
  ctaTargetId: "sympo",
  paletteHint: "Search work",
  chatLinkLabel: "Ask my AI twin",
  exhibit: {
    no: "No. 01",
    title: "Sympo",
    kind: "My own product",
    year: "2026",
    caption: "A board where AI helps you think something through. Only you get to decide.",
    image: "images/cases/sympo-board-en.jpg",
    imageAlt: "The Sympo board: gathered evidence on the left, the directions the AI forked on the right",
  },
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
  title: "How I got here",
  intro:
    "I didn't wake up one day and switch to AI. Industrial design taught me one thing: build a prototype and try it where it will be used. Service design, product management, then enterprise work at BCG; what I worked on kept changing, that habit didn't.",
  stages: [
    { discipline: "Industrial Design", org: "California College of the Arts", gained: "Build a prototype, test it in the real setting" },
    { discipline: "UX & Service Design", org: "CBi ChinaBridge", gained: "Seeing the whole service, and the people behind it" },
    { discipline: "Digital Product Design & Management", org: "Capgemini", gained: "Going back and forth between business, tech and the org" },
    { discipline: "Enterprise AI Experience & Workflow Design", org: "BCG", gained: "Working out what goes to the AI and what stays with people" },
  ],
  nowLabel: "NOW",
  statements: [
    "BCG is where I ran into the hard part of enterprise work: whether the front line will use it, whether leadership believes it pays off, whether IT and data can hold it up, and which jobs can go to AI and which have to stay with people.",
    "What I do is work out the split between AI and people: how someone reads what the model gives them, when a person has to sign off, how you take it back when it's wrong. Model capability changes every month, so I prototype first, watch how people and the model actually work together, and move the line from there.",
  ],
}

export const galleryConfig: GalleryConfig = {
  sectionLabel: "WORK",
  title: "At BCG and before",
  lede: "First up is Manufacturing Copilot, a BCG client project, and you can watch it run: scroll, and the demo follows. Client names are left out.",
  exhibitIds: ["briefing-agent", "recruiting-platform", "ai-short-drama"],
  exhibitDemoLabel: "Try the demo",
  exhibitReadLabel: "Read the case",
  exhibitRoleLabel: "Role",
  archiveLabel: "MORE PROJECTS",
  archiveTitle: "More projects",
  projects: [
    {
      id: "sympo",
      title: "Sympo",
      location: "Shanghai",
      year: "2026",
      image: "images/cases/sympo-board-en.jpg",
      subtitle: "A board where AI helps you think something through. Only you get to decide.",
      meta: [
        { label: "Role", value: "Led it alone: research, design, product, front end" },
        { label: "Client", value: "My own product" },
        { label: "Field", value: "AI thinking tool · multi-agent" },
        { label: "Timeline", value: "2026, pre-release" },
        { label: "Outcome", value: "A demo you can play in the browser, a 49-component design system" },
      ],
      link: { label: "Try the demo", href: "https://sympo-demo.pages.dev/" },
      sections: [
        {
          label: "Why I built it",
          statement: "I'd think things through with AI, and a few hours in it would all turn to mush.",
          paragraphs: [
            "A chat only scrolls down. What we decided three days ago, the options I'd turned down, why I'd turned them down, all of it buried under hundreds of messages. Open a new window and it recommends the same things from scratch.",
            "What I wanted was a table: the evidence laid out, a few directions side by side, and at a glance which one got rejected and why. Sympo is that table, for one person with no teammates, where the AI is the team.",
          ],
        },
        {
          label: "Four AI roles",
          statement: "They can argue with me. Only I get to decide.",
          paragraphs: [
            "Scout weighs the evidence, Strategist forks it into directions, Wright builds the proof, Critic checks it against the sources. Each one sticks to its job, and before any of them speaks it gets a short brief: what stage we're in, what's decided, what's still open, how solid each piece of evidence is.",
            "The stage is worked out from the board, I don't switch it by hand: no claim I've kept yet means Gather; a claim but no chosen direction means Explore; a chosen direction means Prototype; a frozen proof means Snapshot. Who leads at each stage and who should stay out of it, I wrote down as a contract. Any AI feature that breaks it is a bug, however clever it is.",
          ],
        },
        {
          label: "The rules I gave the AI",
          statement: "Whatever the AI makes is a draft by default.",
          paragraphs: [
            "A card it makes only counts once I keep it. Anything I've already kept, it can only suggest changes to. It can't edit it, and it certainly can't delete it.",
            "Failed directions stay. If a test fails, the result and the reason go at the foot of the card and it stays on the board, so I can always go back. The result also goes into its memory, so it won't pitch me the same idea again.",
            "Its opinions can only be marked Proposal, never Observed. Real-world evidence has to come from me: it can draft the interview questions, the landing page, the test plan, but I run the test.",
          ],
        },
        {
          label: "Local and cloud",
          statement: "Light work stays local, heavy work goes to the cloud, on a daily budget.",
          paragraphs: [
            "My Mac mini runs Qwen3.5 9B. It's fine for chat, follow-up questions and labels. For forking directions, synthesis or checking sources, a small model falls well short.",
            "So in Auto, heavy work goes to the cloud API first and light work stays local. The cloud has a daily call budget, and the last quarter of it is kept for heavy work or for redoing a local draft that failed its checks. When the cloud is down (out of credit, key refused) the app says so, instead of passing off built-in rules as a model's answer.",
          ],
        },
        {
          label: "How Critic pushes back",
          statement: "I didn't want a Critic that says \"good point\" to everything.",
          paragraphs: [
            "When new evidence comes in and a decision might need another look, Critic reads the board first and writes down its own verdict, and only then sees Strategist's reading. If they agree, it stays quiet. Only when they disagree does it object, and the objection has to point at specific cards and come with a check I can actually do, or it isn't shown.",
            "Critic has its own eval: a set of boards where half the readings are wrong on purpose (one forum post treated as reason to reopen a decision, for example) and half are sound, to see whether it catches the wrong ones and leaves the sound ones alone. Two of the boards are in Chinese.",
          ],
        },
        {
          label: "What I didn't build",
          statement: "On 18 November I decided not to build a 24/7 agent, for now.",
          paragraphs: [
            "I'd read a guide to always-on agents: an event inbox, timers, durable memory, permissions that stop and wait for approval. Very thorough. But Sympo is local-first with the person present, and its stage rules exist precisely to stop the AI acting ahead of you. Background work costs money, raises privacy questions, and surprises people.",
            "What I took from it is the separation of concerns, and most of it already has a home in Sympo: drafts are the stop-and-wait-for-approval step, the return briefing is the outbox. The one timer worth building is a \"check back on this date\" on a test. If a task ever has to run while the app is closed, I'll revisit it.",
          ],
        },
        {
          label: "Design system",
          statement: "49 components, one tokens.json.",
          paragraphs: [
            "Colour, type and spacing all come from one tokens.json, and every text colour passes WCAG AA. A few scripts check that the app and the design system haven't drifted apart, and that no two semantic colours sit too close.",
            "The website is built from the app's own cards, lines and colours rather than screenshots: A to D are only for directions, green and red only mean supports and counters, and set-aside ideas sit under a sheet of vellum, still readable, with the reason on top.",
          ],
        },
        {
          label: "Where it is now",
          tone: "reflection",
          paragraphs: [
            "Not released yet; macOS and Windows builds are in the works. The browser demo is playable: the board holds a decision an AI video-editing agent has already made. You add a new piece of beta evidence, watch the four roles re-check the decision, then decide whether to keep it or reopen it. The demo replays one real recorded run (local Qwen3.5 9B, 29 November 2026), not hand-written fake data.",
          ],
        },
      ],
      decisions: [
        { title: "What the AI makes is a draft", rationale: "A card only counts once I keep it; anything I've kept, it can only suggest changes to." },
        { title: "Failed directions stay on the board", rationale: "A failed test gets its result and reason, and I can always go back. It joins memory, so the same idea isn't pitched again." },
        { title: "Critic forms its own view first", rationale: "Read the board, write a verdict, then see Strategist's. Agree and stay quiet; an objection must cite cards and give a check I can do." },
        { title: "No 24/7 agent, for now", rationale: "Local-first, person present. Background work costs money, raises privacy questions and surprises people. Revisit when it's needed." },
        { title: "Heavy work to the cloud, light work local", rationale: "A 9B local model handles chat and labels; forking and synthesis go to the cloud, on a daily budget with a quarter kept for heavy work." },
      ],
    },
    {
      id: "manufacturing-copilot",
      title: "Manufacturing Copilot",
      location: "Shanghai",
      year: "2024",
      image: "images/cases/factory-ai-copilot.jpg",
      subtitle: "Scheduling and process tuning: the two jobs in the factory that lean hardest on veterans.",
      meta: [
        { label: "Role", value: "UX Lead" },
        { label: "Client", value: "BCG client project · Leading EMS manufacturer" },
        { label: "Domain", value: "Enterprise AI · Smart Manufacturing" },
        { label: "Duration", value: "3 months" },
        { label: "Outcome", value: "PoC validated by the client and formally greenlit" },
      ],
      sections: [
        {
          label: "Background",
          statement: "The client opened with one question: where can GenAI improve production? You can't design from that.",
          paragraphs: [
            "The client was a leading global EMS manufacturer. In early 2024, as product types, equipment, and processes grew ever more complex, a production system long carried by senior staff's experience began to strain — the client wanted to explore where generative AI could help, but the brief they brought was wide open: it named no role to serve, no task to solve, no data required, and no responsibility for the AI.",
            "As UX Lead, the first move I helped make was turning a technology-centered question into a task-centered one: which role, completing which task, is slowed by which gap in information or judgment — and is AI the right answer to that gap?",
          ],
        },
        {
          label: "Research Findings",
          statement: "We spent weeks on the floor. What held people back: whoever made the call never had the full picture in front of them.",
          paragraphs: [
            "Weeks of field research covered front-line operators, engineers, production managers, and maintenance crews. The findings converged on four points — mutually exclusive, jointly covering every link in why production judgment is hard: first, fragmented data and knowledge — production data, equipment information, process documents, and past experience scattered across sources, with no unified task context; second, experience locked in individuals — critical judgment held by a few senior staff, resisting systematic reuse; third, a long incident chain — anomalies relayed across operators, engineers, maintenance, and managers, with information degrading at every handoff; fourth, the learning-cost constraint — the front line cannot absorb a complex tool, so anything new must embed inside existing tasks rather than add a process on top.",
          ],
        },
        {
          label: "Scenario Selection",
          statement: "We scored candidate pilots on four dimensions. Scheduling and process tuning made the cut.",
          paragraphs: [
            "The framework asks only two groups of questions. Is it worth doing: user task value — is it frequent, clearly inefficient, experience-dependent; and business value — can it cut downtime and rework, can it scale across lines. Can it be done: data maturity — is the data accessible, usable, and linkable to real production context; and technical & risk feasibility — is the error cost containable, can a human review the output. Priorities were confirmed jointly by business, technology, and project teams.",
            "The conclusion was a complementary pair of pilots: production scheduling validates a plan-recommendation Copilot — a multi-constraint coordination task where the AI gathers context, flags conflicts, generates candidate plans, and explains the trade-offs; process tuning validates a knowledge-assistance Copilot — an experience-dense knowledge task where the AI retrieves similar cases and proposes parameter ranges with their evidence. One answers macro resource coordination, the other micro process optimization — together testing whether a production Copilot can extend to more tasks.",
            "What we chose not to do matters just as much: automatic line-stops and direct equipment control were out of the first phase. A PoC is not about maximum automation — it is about whether AI can offer advice that is credible, reviewable, and embedded in the existing workflow.",
          ],
        },
        {
          label: "Workflow Design",
          statement: "The AI gathers the context. A person makes the call.",
          paragraphs: [
            "Take equipment fault diagnosis. Traditionally, one anomaly travels a long chain — describe the problem, reach an engineer, pull equipment documentation, hunt for historical cases, check machine state, propose candidate causes, decide the repair. The redesigned Copilot workflow cuts that chain in half: the AI aggregates machine and task context, retrieves documents and past cases, generates candidate causes with a troubleshooting order, and shows its evidence and sources; the human verifies conditions on the floor, judges whether the advice applies, approves any repair or parameter change, and owns the final production decision.",
            "Conversation is the entry point, not the product. The interface also carries task context, source citations, risk warnings, blast radius, human confirmation steps, and decision records — every acceptance and rejection, with its reason, flows back into the knowledge base as reusable organizational experience. Anything less would be a clever-looking chat window that cannot carry a production task.",
          ],
        },
        {
          label: "Outcomes",
          statement: "The PoC answered one thing: would the floor accept this split, and could it actually be built. Business numbers were out of scope.",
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
      subtitle: "Get the request straight first, then make the deck.",
      meta: [
        { label: "Role", value: "Product Lead" },
        { label: "Client", value: "Leading consultancy · Internal product" },
        { label: "Domain", value: "AI Workflow · Presentation Production" },
        { label: "Outcome", value: "Higher throughput & consistency" },
      ],
      sections: [
        {
          label: "Background",
          statement: "Most rework happens because the request was never clear to begin with.",
          paragraphs: [
            "The project grew out of a real pain point inside the internal production team: consultants often couldn't say clearly whether they wanted reformatting, polishing, or a full rebuild — designers were left guessing, rework piled up, and complaints followed.",
          ],
        },
        {
          label: "The Challenge",
          statement: "Look at where the hours go: mostly repetitive production. Coming up with the idea takes far less.",
          paragraphs: [
            "I ran internal interviews and found the deeper pattern: the real time sink in presentation production was never ideation — it was the repetitive work of briefing, layout adjustment, screenshot reconstruction, and quality checks.",
          ],
        },
        {
          label: "The Users",
          statement: "Associates, consultants and PLs all use it, and each wants something different from the AI.",
          paragraphs: [
            "The research also surfaced the tool's real difficulty: it must serve three audiences with fundamentally different needs. Junior Associates simply want to polish a slide — whose direction and rough framing the PL has already set — into presentable quality, since hands-on slide writing and beautification are their daily work. Seasoned Consultants care about turning their own insights into a structured page quickly — which template for the page, which data-visualization form, how pages connect logically — to earn the PL's approval. And senior PLs (project leaders) and Principals, carrying revenue targets and resource-allocation power, weigh whether the narrative and angle are persuasive enough to win the client's buy-in and repeat business, answering to the partners' expectations. The three groups think from different altitudes, so their expectations of the same AI diverge by nature — the design must address each group's needs on its own terms, not hand down an averaged answer that serves no one well.",
          ],
        },
        {
          label: "Design Approach",
          statement: "Let the AI take more of the back-and-forth and the production. Judgment and the final call stay with people.",
          paragraphs: [
            "The first layer of AI intervention is the briefing itself: consultants simply pour in their existing thoughts and materials, and the AI proactively clarifies what is missing — who is this page for, what argument should it support, where is the data — turning a vague request into a structured brief both sides confirm. Unclear communication is the root of rework, so clarity happens before any work begins.",
            "Once the brief is confirmed, generation begins: the AI organizes the narrative argument-first, expanding the consultants' existing insights into a page that is clearly structured, logically rigorous, and content-rich — layout automatically aligned to the corporate template library, fully editable throughout. It doesn't finish the work for people; it lets them refine from an 80-point draft. Each group's needs are met here: for Associates, the AI takes over the foundational polish of layout and language; for Consultants, it recommends suitable single-page templates and data-visualization forms while untangling cross-page logic; for PLs and Principals, it lays out a clear narrative skeleton for them to sharpen the angle and persuasiveness.",
            "Human judgment is explicitly positioned: the core argument is decided by the consultant, high-value pages are flagged for human confirmation, layout options are chosen by people rather than the AI, and the final output is checked by a designer.",
          ],
        },
        {
          label: "Outcomes",
          statement: "What we handed over was a concept and a PoC roadmap that other teams can follow too.",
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
      id: "recruiting-platform",
      title: "Cross-border hiring platform",
      location: "Shanghai",
      year: "2024",
      image: "images/cases/recruiting-platform.jpg",
      subtitle: "Employers want to know why this person was recommended. Candidates want to know where their application is.",
      meta: [
        { label: "Role", value: "Product Experience Design" },
        { label: "Client", value: "BCG client project, a startup backed by a top-tier investor (name withheld)" },
        { label: "Domain", value: "Two-sided Platform · AI Matching" },
        { label: "Outcome", value: "Core two-sided experience, 0→1" },
      ],
      sections: [
        {
          label: "Background",
          statement: "Both sides were stuck: employers couldn't find people, candidates applied and heard nothing.",
          paragraphs: [
            "The platform set out to fix matching efficiency in overseas tech hiring: employers abroad struggled to reach the right Chinese tech talent, and seekers' résumés vanished into silence.",
          ],
        },
        {
          label: "The Challenge",
          statement: "On a two-sided platform, if one side has a bad time, the other side leaves soon after.",
          paragraphs: [
            "A two-sided platform connects employers on one side and job seekers on the other. The hard part is that both experiences must hold at once — imbalance on one side starves the other of supply.",
          ],
        },
        {
          label: "The Users",
          statement: "Employers have plenty of résumés, candidates have plenty of places to apply. Each side is missing something else.",
          paragraphs: [
            "The two sides carry entirely different anxieties. On the employer side are overseas hiring teams: screening is expensive, and candidates from China sit behind a natural layer of distance — they don't need more résumés, they need recommendations whose reasoning they can read. On the seeker side are Chinese tech professionals: applications vanish without a word, they don't know where they fall short or how to improve — they don't need another channel, they need transparency and a sense of direction. The design must convince both sides at once.",
          ],
        },
        {
          label: "Design Approach",
          statement: "Tell employers why we recommended someone. Show candidates where they stand.",
          paragraphs: [
            "On the employer side, I designed around explainable matching: every candidate arrives with a match score and its reasoning. Employers can open a profile or reject with one tap — every rejection flows back to train the recommendation model. For the first time, the hiring funnel (invited / pending / not a fit) is visible in real time. On the seeker side, the goal was to make waiting transparent: a Skill Map radar shows people where they stand, the AI agent auto-applies and tracks every application's state, and the career agent turns spray-and-pray into a directed conversation.",
            "Human judgment stays at the center of the system: the match score is the AI's confidence, not the AI's decision — every acceptance and rejection from employers defines the model's next round of recommendations.",
          ],
        },
        {
          label: "Outcomes",
          statement: "Took both sides' core experience from zero to live.",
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
        { title: "Rejection is training", rationale: "'Not a Fit' demands a reason, and each reason maps to a dimension's weight: 'Rate too high' raises compensation fit, 'Not senior enough' raises experience, 'Timezone mismatch' raises timezone overlap — while similar profiles are trimmed on that dimension. Scores re-rank across the pool in real time, the bars themselves shift, and a 'Agent learned' note states exactly what the model took away." },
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
      subtitle: "Helping a client turn \"is the experience good?\" into something they could compare.",
      meta: [
        { label: "Role", value: "Senior UX Strategy Consultant" },
        { label: "Client", value: "A global digital tech company" },
        { label: "Domain", value: "Experience Strategy · Measurement" },
        { label: "Outcome", value: "Strategy proposal · unshipped" },
      ],
      sections: [
        {
          label: "Background",
          statement: "Every team described \"good experience\" differently, so leadership had no way to compare them.",
          paragraphs: [
            "In 2023, the research arm of a global digital technology company set out to build a measurement system for a core product in strategic transition — one that could hold business goals and user experience in the same frame. Teams lacked a shared definition of good experience: metrics, data sources, and evaluation methods were all local. Leadership could not compare experience performance across teams, and product teams had no common evidence for spotting problems or validating redesigns.",
          ],
        },
        {
          label: "Scope & Status",
          statement: "Up front: this one stopped at the proposal. It never shipped.",
          paragraphs: [
            "This was a four-week strategic engagement: as senior UX strategy consultant, I led stakeholder interviews, research synthesis, the experience-metrics framework, and the pilot plan. The engagement ended at the proposal stage when the client's budget priorities shifted — so this case presents a complete strategic proposal and its reasoning, not a shipped system.",
          ],
        },
        {
          label: "The Challenge",
          statement: "The hard part was meeting four needs at once: comparable across teams, trackable over years, one shared definition, and room for each business to differ.",
          paragraphs: [
            "Four difficulties had to be solved at once. Comparability: experience gains and costs must be converted into a single unit before any trade-off is legitimate. Long horizons: A/B tests and surveys only capture short-term behavior, while experience-driven churn unfolds quietly over months. Unity: one system must cover every business and cohort without collapsing under its own metric count. And difference: losing a high-value user and losing a dormant one cost very different things.",
          ],
        },
        {
          label: "Design Approach",
          statement: "Two layers of metrics, plus one line that connects experience to business results.",
          paragraphs: [
            "The proposal was a two-layer UX measurement framework: universal metrics keep businesses comparable, contextual metrics preserve each business's specifics. The layers connect through a causal chain — product-level metrics as independent variables, driving short-term experience satisfaction, predicting long-term satisfaction, and finally converting into business value — with classic generalized linear models providing explainable relationships rather than a black-box score.",
            "To ground the framework, we ran a sprint of desk research and expert interviews: decomposing benchmark products' core scenarios, metrics and tracking design, business models and internal decision flows — building a metric pool across business, satisfaction and product dimensions, then grading each entry as an outcome metric or a key lever. Red lines came before optimization: whatever the commercial goal, certain experience floors are non-negotiable and were written into the system.",
          ],
        },
        {
          label: "Outcomes",
          statement: "Four weeks, a framework and sample dashboards. The client's budget changed, it went no further, and it was never tested on live data.",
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
      subtitle: "56 data sources, several definitions of the same number. First, stop people spending their days reconciling.",
      meta: [
        { label: "Role", value: "Product & Experience Design" },
        { label: "Client", value: "L'ORÉAL" },
        { label: "Domain", value: "Data Platform · Enablement" },
        { label: "Outcome", value: "Up to -50% data-handling time" },
      ],
      sections: [
        {
          label: "Background & Challenge",
          statement: "Data sat in 56 places, and people spent their time finding it and checking it.",
          paragraphs: [
            "L'ORÉAL's enterprise data lived across 56 sources and 20+ datasets with inconsistent business logic — employees spent hours every month collecting, cleaning, and reconciling. The mandate was clear: build on a Shared Domain Data Set (SDDS) and get employees across the company to actually use data in their daily work.",
          ],
        },
        {
          label: "Design & Users",
          statement: "Training went straight into the portal, as its learning center.",
          paragraphs: [
            "I segmented users into three groups — business users, power users, and data specialists — and designed personalized learning paths embedded directly into the platform's Learning Center. Data literacy became part of the product, not an afterthought.",
          ],
        },
        {
          label: "Outcomes",
          statement: "After the portal launched, the time each person spent on data each month went from 8 hours to 4.",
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
      subtitle: "Medical reps are out on the road all day, so the CRM had to work on a phone.",
      meta: [
        { label: "Role", value: "UX/UI Designer" },
        { label: "Client", value: "AstraZeneca" },
        { label: "Domain", value: "Mobile CRM · Pharma Digital" },
        { label: "Outcome", value: "One mobile platform for 14 user types" },
      ],
      sections: [
        {
          label: "Background & Challenge",
          statement: "Reps spend most of their time out visiting, and the system only worked on a desktop.",
          paragraphs: [
            "In 2021, AstraZeneca Shanghai engaged our team to build a mobile CRM for medical sales reps. The existing system ran on a PC-based Salesforce architecture — reps couldn't check client information on the road, schedules were opaque, and approvals vanished into a black box. The rep's core work scenario was precisely nowhere near a desk.",
          ],
        },
        {
          label: "Design & Users",
          statement: "We started from a rep's day and ordered things by when they need them. The feature list came second.",
          paragraphs: [
            "We ran a full design audit of the legacy system, distilled four core pain points, then designed complete journeys and flows for 14 user types across 5 business units — validating and iterating with stakeholders through multiple rounds. The final design orbits a rep's day: a home page aggregating KPIs and frequent actions, client management with pinning and potential grading, and two-way transparent approvals — plus a help center built for a high-turnover team.",
          ],
        },
        {
          label: "Outcomes",
          statement: "After launch, a rep's core work could be done on a phone.",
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
      subtitle: "SAP was built for control, and the sales team fought it every day.",
      meta: [
        { label: "Role", value: "Product & Experience Design" },
        { label: "Client", value: "HIKVISION" },
        { label: "Domain", value: "Enterprise System Redesign · Retail Digital" },
        { label: "Outcome", value: "End-to-end sales flow rebuild" },
      ],
      sections: [
        {
          label: "Background & Challenge",
          statement: "The system followed the logic of control. Sales had to work around it, and things broke or got redone every day.",
          paragraphs: [
            "HIKVISION's store sales ran on an SAP system designed for operators and administrators — control-first, with salespeople forced to adapt. Breakpoints and rework were simply part of every day.",
          ],
        },
        {
          label: "Design & Users",
          statement: "SAP and WMS stay in the back. The front is organized around the sales team's actual work: quote, order, pay, ship.",
          paragraphs: [
            "Starting from a gap analysis, we re-layered the architecture — front-end sales scenarios, a central data platform, and the SAP/WMS back end — then mapped end-to-end journeys and information architecture along the three main flows: quotation, ordering, and fulfillment. Four principles governed the design: minimalism, efficiency, readability, and modularity — only what matters on each screen, everything readable at a glance.",
          ],
        },
        {
          label: "Outcomes",
          statement: "The reworked flow starts from one goal: help the salesperson close.",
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
      subtitle: "One sentence in, a playable short drama out. The AI drafts every step, and nothing moves until I approve it.",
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
        "AI and digital projects for large companies, mostly Fortune 500, in manufacturing, finance and insurance. The last two years have been two things: experience design for enterprise AI workflows, and building AI creative workflows. From finding the opportunity to a PoC you can test, experience strategy and product design are mine.",
      logoPath: "images/logos/bcg.svg",
    },
    {
      period: "2020 — 2022",
      company: "Capgemini",
      role: "Senior Digital Product Manager II",
      location: "Shanghai",
      summary:
        "Led four enterprise digital products from discovery through delivery, in real estate, automotive, retail and pharma, each across several markets. Promoted after 18 months, and hosted the company annual conference once.",
      logoPath: "images/logos/capgemini.svg",
    },
    {
      period: "2019 — 2020",
      company: "CBi ChinaBridge",
      role: "UX & Service Design Strategist",
      location: "Shanghai",
      summary:
        "User research, journey maps and service blueprints to help clients build new B2B businesses. Ran cross-functional co-creation workshops, from concept to a tested prototype.",
      logoPath: "images/logos/cbi.png",
    },
    {
      period: "Summer 2016",
      company: "frog Design",
      role: "Design Intern",
      location: "United States",
      summary:
        "Interned at frog the summer after junior year, on product and experience design projects. The first time I saw how professional designers actually work.",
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
  ],
  resumeLabel: "Download Full Résumé",
  resumePath: "resume-linfeng-hua.pdf",
}

export const aboutConfig: AboutConfig = {
  backLabel: "Back",
  eyebrow: "EXPERIENCE · 经历",
  heroTitle: "Nanjing, Raleigh, San Francisco, Shanghai",
  scrollHint: "Scroll",
  cities: [
    {
      id: "nanjing",
      name: "Nanjing",
      latin: "南京",
      year: 1994,
      caption: "Born here, lived here until 17.",
      coords: "32.06°N 118.80°E",
    },
    {
      id: "raleigh",
      name: "Raleigh",
      latin: "罗利",
      year: 2011,
      caption: "Came here at 17 for high school.",
      coords: "35.78°N 78.64°W",
    },
    {
      id: "sanfrancisco",
      name: "San Francisco",
      latin: "旧金山",
      year: 2013,
      caption: "Industrial design at CCA, with a minor in interaction design.",
      coords: "37.77°N 122.42°W",
    },
    {
      id: "shanghai",
      name: "Shanghai",
      latin: "上海",
      year: 2018,
      caption: "Moved back in 2018 and have worked in Shanghai since.",
      coords: "31.23°N 121.47°E",
    },
  ],
  presentLabel: "Present",
  clusterLabel: "Origin & destination · ~300 km apart",
  bioLabel: "ABOUT · 关于",
  bioTitle: "Linfeng Hua",
  bioParagraphs: [
    "I was born in Nanjing in 1994 and went to the US for high school at 17. Later I studied industrial design at CCA in San Francisco, with a minor in interaction design. The summer after my third year I interned at frog, and saw for the first time how professional designers actually work.",
    "I came back to Shanghai in 2018, did service design, then digital product management, and joined BCG in 2022. What I design has moved from physical products and apps to how people in an organization work alongside AI.",
    "Outside work I run local models on my Mac mini, build ComfyUI workflows, and work on Sympo. I still like making the thing and putting it on the table to look at.",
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
  teaserLine: "I grew up in Nanjing, left for the US at 17, and came back to Shanghai in 2018 after school.",
  teaserCta: "See the route",
}

export const footerConfig: FooterConfig = {
  visionText:
    "If you're building agent products and need a design lead who can think it through and build it too, let's talk.",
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
  recruitingDemoLabel: "Interactive demo — open a candidate profile, or chat with the AI hiring agent",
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
  sectionLabel: "BCG client project · Smart Manufacturing / Leading EMS manufacturer",
  title: "Manufacturing Copilot demo",
  caption: "Scroll and the demo walks through it: from a very broad question to a recommendation on the floor that someone can accept or reject.",
  scenes: [
    "The client started very broad: where can GenAI improve production?",
    "Four dimensions to pick a pilot. Tuning won: it leans hardest on veterans' experience.",
    "Pull the process curves, look up past cases, check the process window.",
    "Every recommendation comes with evidence: hit rate, scope, risks.",
    "Operators can ask follow-ups, and the AI has to answer with something they can check.",
    "Accepted or rejected, it gets recorded for next time. A person makes the call.",
  ],
  ctaLabel: "View Full Case Study",
  skipLabel: "Skip demo",
}

export const agentMethodConfig: AgentMethodConfig = {
  eyebrow: "HOW I WORK",
  title: "A few house rules for AI products",
  intro: "I don't train models. Most of my time goes into working out which jobs go to the AI and which stay with people, then building that line into the interface. Each of these came out of a real project.",
  loopLabel: "AI proposes, a person decides, the result feeds the next round",
  loop: [
    { key: "Context", detail: "First it learns where we are and what's settled" },
    { key: "Propose", detail: "It offers options, with its reasons" },
    { key: "Decide", detail: "A person signs off, or says no" },
    { key: "Learn", detail: "Yeses and nos are kept for next time" },
  ],
  sourceLabel: "From",
  principles: [
    {
      title: "What the AI hands in is a draft",
      body: "Storyboards in JuChuang AI, cards in Sympo: whatever the AI makes goes into a draft area first and only counts once I keep it. Anything already kept, it can only suggest changes to.",
      projectId: "sympo",
    },
    {
      title: "People have to be able to say no",
      body: "Every suggestion in Manufacturing Copilot waits for a person to confirm it, saying no costs nothing, and you can see why it suggested what it did. People on the shop floor only really use it once they know they can overrule it.",
      projectId: "manufacturing-copilot",
    },
    {
      title: "If it failed, say it failed",
      body: "When JuChuang AI can't reach the external model it says so, instead of dressing up local rules as AI output. If lip sync fails, it keeps the original video and records why it fell back. A fake success does more damage than a failure.",
      projectId: "ai-short-drama",
    },
    {
      title: "Don't lie about progress",
      body: "A video can take ten minutes to generate. JuChuang AI shows time elapsed and time remaining separately: one is a real clock, the other is clearly labelled an estimate.",
      projectId: "ai-short-drama",
    },
  ],
  toolkitLabel: "TOOLKIT",
  toolkitTitle: "What I use every day",
  toolkitIntro: "Different jobs go to different models.",
  toolkit: [
    { name: "Claude", detail: "I use it every day, and most front-end work goes to it. For design I load two skills, Impeccable and frontend-design. Left without constraints, AI keeps reinventing the wheel: type sizes all over the place, colours that don't match, two pages that look like different products. With those rules in place, what it makes stays consistent." },
    { name: "Codex", detail: "Mostly for reviewing back-end code." },
    { name: "Gemini", detail: "Most of the copywriting goes to it." },
    { name: "DeepSeek harness", detail: "I often write plugins on it. The model sets the ceiling; the tools and permissions the harness gives it decide how much work it actually gets done." },
    { name: "Local models", detail: "I deploy them myself, and I like mixture-of-experts: each token activates only a few experts, so inference stays fast, and with quantization and some experts offloaded to system RAM it runs on mid-range GPUs. Sympo runs Qwen3.5 9B locally on a Mac mini." },
    { name: "ComfyUI", detail: "Node workflows for image and video generation." },
  ],
}

export const sympoConfig: SympoConfig = {
  projectId: "sympo",
  eyebrow: "No. 01 · My own product · 2026",
  title: "Sympo",
  tagline: "A board where AI helps you think something through. Only you get to decide.",
  lede: [
    "It started simply: I'd think things through with AI, and it would all turn to mush. A chat only scrolls down, and an idea I'd turned down a few days earlier would get recommended to me all over again.",
    "So I made a board. Evidence, claims and directions all laid out on it. Four AI roles find material, fork directions, build proofs and pick holes, but only I make the call. Rejected directions aren't deleted; the reasons stay. When new evidence turns up later, it asks whether I want to look again.",
  ],
  facts: [
    { label: "My role", value: "Idea to demo, on my own: research, interaction, visual, front end" },
    { label: "Code", value: "Written by me with AI: Claude on the front end, Codex reviewing the back end" },
    { label: "Models", value: "Local Qwen3.5 9B + cloud API, split by job" },
    { label: "Status", value: "Pre-release, playable in the browser" },
  ],
  demoHref: "https://sympo-demo.pages.dev/",
  demoLabel: "Try the demo",
  demoNote: "The demo replays one real recorded run: local Qwen3.5 9B, 29 November 2026.",
  sourceHref: "https://github.com/hlf2010-art/Vellum",
  sourceLabel: "GitHub",
  caseLabel: "Read the full case",
  boardImage: "images/cases/sympo-board-en.jpg",
  boardAlt: "The Sympo board: evidence, claims and directions laid out by stage",
  boardCaption: "The Sympo board, in four zones: Gather, Explore, Prototype, Snapshot.",
  crewLabel: "Four AI roles",
  crewTitle: "They can argue with me. Only I get to decide.",
  crew: [
    { name: "Scout", job: "Weighs the evidence", line: "“These two bad reviews came from the same person.”" },
    { name: "Strategist", job: "Forks it into directions", line: "“If B is right, editors keep 9 in 10 rough cuts.”" },
    { name: "Wright", job: "Builds the proof", line: "“The moment-marker prototype for B is ready. Keep it?”" },
    { name: "Critic", job: "Checks it against the sources", line: "“Nothing here says editors want one click.”" },
  ],
  crewFoot: "The quotes are the sample lines on the Sympo site, about an AI video-editing agent's decision.",
  rulesLabel: "The rules I gave the AI",
  rulesTitle: "Written down as a contract. A feature that breaks it is a bug, however clever.",
  rules: [
    "Whatever the AI makes is a draft until I keep it.",
    "Anything I've kept, it can only suggest changes to. No edits, no deletes.",
    "Failed directions stay, with the result and the reason, so I can go back.",
    "Its opinions are marked Proposal. Real-world evidence has to come from me.",
    "Every question leaves a row for my own words. The options are suggestions.",
  ],
  logLabel: "Decision log",
  logTitle: "The calls I thought about longest",
  log: [
    {
      date: "2026.11.18",
      title: "No 24/7 agent, for now",
      body: "I read a thorough guide to always-on agents. But Sympo is local-first with the person present; background work costs money, raises privacy questions, and surprises people. I took the separation of concerns and left the rest until a task really has to run with the app closed.",
    },
    {
      date: "Routing",
      title: "Light work local, heavy work to the cloud",
      body: "A 9B local model is fine for chat and labels and falls short at forking and synthesis. In Auto, heavy work goes to the cloud first, on a daily budget with the last quarter kept for heavy work. When the cloud is down the app says so.",
    },
    {
      date: "Critic",
      title: "Its own verdict first, then the other one",
      body: "I didn't want a Critic that agrees with everything. It reads the board and writes its own verdict before seeing Strategist's; if they agree it stays quiet, and an objection has to cite cards and give a check I can do. It has its own eval where half the boards are read wrong on purpose.",
    },
  ],
  systemLabel: "Design system",
  systemTitle: "49 components, one tokens.json",
  systemBody: "Colour, type and spacing all come from one tokens.json, and every text colour passes WCAG AA. Scripts check that the app and the design system haven't drifted. Even the website is built from the app's own cards and lines, not screenshots.",
  systemStats: [
    { value: "49", label: "components" },
    { value: "4", label: "AI roles" },
    { value: "AA", label: "text contrast" },
    { value: "2", label: "languages (EN / 中文)" },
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
    { label: "How was Sympo made?", prompt: "Tell me about Sympo: why he built it, and how he split the work between the AI roles." },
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

export const paletteConfig: PaletteConfig = {
  placeholder: "Find a project, jump to a section, or get in touch…",
  ariaLabel: "Command palette",
  empty: "Nothing found. Try another word, or ask my AI twin.",
  groups: { work: "Work", go: "Go to", contact: "Contact", settings: "Settings" },
  sections: [
    { id: "sympo", label: "Sympo", hint: "My own product" },
    { id: "gallery", label: "Other work", hint: "BCG and before" },
    { id: "method", label: "How I work", hint: "House rules and tools" },
    { id: "experience", label: "Experience", hint: "2016 to now" },
    { id: "about", label: "About me", hint: "Nanjing to Shanghai" },
    { id: "footer", label: "Contact", hint: "Email, WeChat, phone" },
  ],
  copyEmail: "Copy email",
  copied: "Copied",
  resume: "Download résumé (PDF)",
  chat: "Ask my AI twin",
  switchLang: "切换到中文",
  footHint: "↑↓ select · ↵ open · esc close",
}
