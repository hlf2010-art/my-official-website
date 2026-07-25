export const koraShowcaseConfig: CopilotShowcaseConfig = {
  sectionLabel: "LIVE DEMO / 动态演示",
  title: "跨境招聘云，正在匹配",
  caption: "最后一次滚动——前半场看雇主如何挑人，后半场看求职者如何被看见。",
  scenes: [
    "一份 JD 输入，AI 开始在全球人才库里检索。",
    "候选人按匹配度排序——分数，就是 AI 的把握。",
    "点开、否决，每一次判断都在教它变得更准。",
    "平台的另一端：求职者先看清自己的竞争力。",
    "Kora 已经替他投出了 10+ 份申请。",
    "对话还在继续，offer 在路上。",
  ],
}

export const interludeConfig: InterludeConfig = {
  kicker: "两个产品，同一条原则",
  lineA: "AI 起草，",
  lineB: "人做决策。",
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
