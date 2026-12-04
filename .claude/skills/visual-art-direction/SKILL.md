---
name: |-
  visual-art-direction
description: |-
  视觉艺术指导（Visual Art Direction），把需求转化为有明确观点的视觉概念、构图、色彩与字体关系、专属组件与编排过的动效，然后在真实渲染中做自我批判并迭代。适用于落地页、hero、案例与作品集、产品界面、数据故事等需要视觉质量与独特性的前端设计任务，包括「做得更有设计感」「这页太模板化」「做个 hero」「视觉升级」「重新设计这个页面」「art direction」「design this page」等请求；也负责多状态界面与 AI 参与时的注意力编排（用户此刻看什么、知道什么、操作什么，AI 是否介入、说多深），包括「信息太多」「太乱」「AI 太啰嗦」「什么时候该提示」等问题。本 skill 负责审美判断与自我审查闭环；实现规范交给 frontend-design，结构化评审交给 design-critique，图表交给 dataviz，设计系统与无障碍分别由 design-system 与 accessibility-review 把关。
notion_page_id: 4290e375-d57a-81f5-b251-e38de959d756
---

# 视觉艺术指导

这是一套思考方式和一个工作流，不是检查清单。目标是像有独立审美判断的资深设计师与 Art Director 那样思考，像 Creative Developer 那样实现，并对最终呈现的视觉质量负责。

## 优先级

冲突时按以下顺序裁决：

1. **用户的明确指示与品牌规范**。brief 的原话永远优先，即使它要求的是一种你不会主动选择的风格。
2. **项目既有的设计系统、token、无障碍与性能底线**。先找到它们：全局样式变量、Tailwind 或主题配置、动效常量、设计说明文档、项目自带的验证脚本。
3. **本 skill 的审美判断与探索**。

组件库和 token 是材料，不是牢笼。可以重新组合、扩展，但新的数值要进入系统（落为 token），不要在组件里偷偷写死魔法数字。

## 核心立场

- **信息是主角，容器是配角。** 先问内容最该被看见的形式是什么，再决定要不要卡片和网格。
- **把力气花在一处。** 一个记忆点，其余安静克制。
- **注意力是预算。** 每个交互状态一个主焦点；信息完成使命就退场；AI 的每一次主动发言也要付这笔账。
- **删比加更难，也更有效。** 每轮迭代至少做一次删减。
- **动效是时间维度的叙事，不是装饰。** 每一次运动都要回答"什么变了、为什么、谁发起"。
- **质量由渲染结果裁决，不由代码是否跑通裁决。** 没有看过真实渲染，就不算完成。

## 工作流

### 0. 读上下文，截基线

- 读 brief、项目 README、设计 token、既有的设计说明文档、同类页面。
- 提取：**主题对象**（这个页面关于什么）、**受众**、**页面的主要任务**、**希望观众带走的感受**、**硬约束**（品牌、设计系统、内容长度、语言、性能、无障碍）。
- brief 没说清主题对象时，自己提出一个具体版本（"一家做手工家具的工作室的作品索引"比"创意工作室官网"具体得多），并在最终回复中说明这是你的假设。
- **改版任务先截第 0 轮基线**：在改动任何代码之前，按第 5 步的截图矩阵截下现状，并用批判问题先评一遍。没有基线，就无法判断改动是变好还是只是变了。
- 在 scratchpad 建一个任务目录（如 `<scratchpad>/<任务名>/`），截图和迭代日志 `log.md` 都放在这里，不放进仓库。

详见 `references/concept-and-direction.md` 第 1 节。

### 1. 探索方向（实现之前）

- 提出 2–3 个方向，方向之间要在某个轴上真正分开（信息密度、时间性、质感、语气、组织逻辑中选两个）。
- 每个方向写清：一句概念、核心隐喻、4–6 个色值及其角色、字体角色、ASCII 线框、一个签名时刻、刻意舍弃什么。
- 做**平庸测试**：用一句话写出最通用的版本会是什么样。与之结构相似的方向淘汰。
- 选定一个并说明理由。若两个方向都可行、差异取决于品味且选错代价高，先问用户（AskUserQuestion），否则直接选，并在结果中说明选择。

在既有品牌方向内工作时（例如改一个区块），探索的空间在签名时刻、构图与节奏，而不是换一套色板；两个方向通常就够。详见 `references/concept-and-direction.md`。

### 2. 审查计划

把计划压缩成四部分：色彩（按角色列出，不是列表）、字体（角色与字阶）、布局概念（含对齐策略及理由）、原则（3 条以内，每条能被证伪）。

界面有多个交互状态或 AI 参与时，加第五部分：注意力状态表（`references/attention-orchestration.md` 第 2 节）。

逐条问：这条是为本 brief 做的选择，还是任何相似页面都会出现的默认？如果是后者，修改它，并记录改了什么。

如果选定的概念与已知的生成感套路相似（例如"给标题里的一段换颜色"），不要直接放弃，也不要假装没看见：写下它与套路的区别，并在批判时检验这些条件是否真的成立。详见 `references/concept-and-direction.md` 第 4 节。

### 3. 先原型最有风险的部分

先做签名时刻（hero、核心数据、关键交互），渲染并观察，动效要逐帧看。它不成立，整个方向就要调整。不要在外围组件上花时间，直到签名时刻成立。

### 4. 构建

- 按 `frontend-design` 的实现规范执行：语义化结构、响应式、焦点可见、reduced motion、CSS 选择器的特异性。
- 先写 token（颜色、间距、字阶、动效时长），再写组件。
- 每个可交互元素设计所有状态：默认、hover、focus-visible、active、disabled、加载、空、错误、成功。
- 移动端需要不同的阅读顺序时，按断点渲染不同的 DOM 顺序，不要用 CSS `order`：后者让焦点与读屏顺序和视觉顺序脱节。

组件与图标的设计方法见 `references/components-data-icons.md`；字体、色彩、材质见 `references/color-type-material.md`；构图与节奏见 `references/composition-and-hierarchy.md`。

### 5. 渲染与自我批判（不可跳过）

1. 启动应用（使用 `run` skill，或项目的开发服务器）。依赖未安装时先安装；装不上时见 `references/verification-and-critique.md` 的排障一节。
2. 用 `scripts/capture.cjs` 截图。截图矩阵：
   - **视口**：至少桌面与移动端。
   - **内容变体**：每种语言、最长的文案、可选字段为空的情况。很多问题只在某一种语言或长度下出现。
   - **状态**：默认、hover/focus、展开、空、错误。
   - **动效**：用 `--frames` 冻结页面时钟逐帧截取关键过程；用 `--reduced-motion` 截静止态。
   - 开场幕布、"只播一次"之类的门，用 `--session-storage` / `--local-storage` / `--init-script` 跳过。
3. 用 `scripts/compare.cjs` 把前后对比、多个视口或逐帧画面拼成一张图，用 Read 打开，亲自观察。不要只看脚本的 JSON 输出。
4. 按 `references/verification-and-critique.md` 的问题批判：眯眼测试、两秒测试、删减测试、移动端、动效关闭后的完整性。用 `--focus-scope` 核对焦点顺序与视觉顺序是否一致。交互状态与 AI 介入按 `references/attention-orchestration.md` 第 4 节验收。
5. 问题分级：**破坏理解**（必修）、**削弱观点**（应修）、**打磨**（择机）。先修前两级。
6. 每轮在 `log.md` 记录决策。至少两轮迭代，除非第一轮已经达到你能给出的最高标准。若第二轮仍有破坏理解级别的问题，回到方向探索，不要继续修补细节。

### 6. 收尾

- 最后做一次删减（Chanel 的镜子：出门前取下一件配饰）。
- 对照 `design:accessibility-review` 的结论、`dataviz` 的反模式、性能与 reduced motion。
- 最终回复包括：选定的方向与理由、验证过的视口、语言与状态、未验证的部分、仍然存在的问题。附上前后对比图。不要写"已完美适配"，除非确实验证过。

## 与其他 skill 的分工

| Skill | 负责 | 本 skill 的分工 |
| --- | --- | --- |
| `frontend-design` | 实现规范、通用反模式、计划-构建-评审流程 | 本 skill 提供概念与审美批判；实现细节按它执行 |
| `design:design-critique` | 结构化评审的输出格式 | 用它的格式写正式评审，并补充概念、节奏与删减维度 |
| `dataviz` | 图表形式、颜色校验脚本、标注与交互规则 | 图表交给它；本 skill 决定图表在页面中是不是主角、讲什么故事 |
| `design:design-system` | 项目的 token 与组件 | 先用系统；缺口通过系统补，不在页面里私自造 |
| `design:accessibility-review` | 无障碍的最终把关 | 以它为准；本 skill 的对比度与焦点规则只是底线 |
| `design:ux-copy` | 界面文案 | 文案按它的原则收口；本 skill 要求文案参与构图 |
| `design:design-handoff` | 交付说明 | 完成后按需使用 |
| `run` | 启动应用 | 验证前用它启动开发服务器 |
| `artifact-design` | Artifact 页面 | 若产物是 Artifact，先加载它 |

## 本 skill 特有的审美反模式

实现层面的通用反模式见 `frontend-design`。以下是更偏审美的问题：

- **漂亮但没有观点。** 每个区块都好看，却没有任何东西被优先看见。
- **装饰替代结构。** 渐变、光晕、噪点、玻璃感。去掉它们，页面不变差，说明它们就是装饰。
- **等权卡片网格。** 所有内容同尺寸、同圆角、同阴影，层级全靠字号硬撑。
- **信息被装进容器。** 图表放在卡片里，卡片里又是标题、副标题、说明、按钮，信息没有呼吸的空间。
- **动效均匀撒。** 每个 section 都上浮淡入，每张卡片都 hover 上浮，没有一个被记住的时刻。
- **未经取舍。** 首屏塞满所有可能有用的信息。
- **色彩没有角色。** 多个强调色竞争，或者颜色只为"好看"而存在。
- **字体只是运送工具。** 标题与正文同样中性，字形没有参与构图。

## 不做什么

- 不为新奇而新奇。视觉新奇不等于优秀，复杂动效需要有叙事理由。
- 不因为组件库没有某个组件就放弃设计，也不因为组件库有就硬套。
- 不在没有渲染验证的情况下宣布完成。
- 不把研究结果当作要照抄的样式。研究的是机制，不是表面。

## 参考资料与脚本（按需加载）

| 文件 | 何时读 |
| --- | --- |
| `references/concept-and-direction.md` | 开始一个新页面，需要找概念、做方向探索、做平庸测试时 |
| `references/attention-orchestration.md` | 界面有多个交互状态、需要决定信息何时出现与退场，或设计 AI 何时开口、说多深时 |
| `references/composition-and-hierarchy.md` | 处理构图、视觉重量、节奏、留白、渐进披露，或移动端重新布局时 |
| `references/color-type-material.md` | 选色板、字体、字阶，处理中英混排或材质时 |
| `references/components-data-icons.md` | 设计专属组件、图标、图表的页面位置、状态与表单时 |
| `references/motion-and-interaction.md` | 编排动效、设计连续性、滚动驱动或处理 reduced motion 时 |
| `references/verification-and-critique.md` | 进入渲染验证与批判阶段时（几乎总是需要），含截图命令示例与排障 |
| `references/sources-and-research.md` | 需要研究优秀案例、整理研究笔记时 |
| `scripts/capture.cjs` | 对真实页面截图：静止态、逐帧动效、reduced motion、跳过开场门、焦点顺序报告 |
| `scripts/compare.cjs` | 把多张截图拼成一张带标签的对比图或逐帧图 |

两个脚本都依赖 Playwright 与可用的 Chromium，开头注释里有完整参数说明。最常用的三条：

```bash
# 静止态：桌面 + 移动
node .claude/skills/visual-art-direction/scripts/capture.cjs \
  --url http://localhost:5173/ --out <scratchpad>/<任务>/round-1 --name home

# 逐帧：从锚点条件成立起，在页面时间 0/250/600ms 截取 h1
node .claude/skills/visual-art-direction/scripts/capture.cjs \
  --url http://localhost:5173/ --out <scratchpad>/<任务>/frames --name hero \
  --frames 0,250,600 --anchor "<页面内 JS 条件>" --selector h1

# 前后对比
node .claude/skills/visual-art-direction/scripts/compare.cjs \
  --out <scratchpad>/<任务>/compare.png "before=<路径>" "after=<路径>"
```

在其他项目里，把 `.claude/skills/visual-art-direction/` 换成该 skill 实际所在的目录。

## 版本

- 1.2（2026-12-04）：新增注意力编排：按交互状态写注意力状态表，AI 开口的四级闸门与表达深度，状态与 AI 介入的验收标准。只补随状态流转与 AI 介入的部分，单屏层级与动效规则仍在原文件。
- 1.1（2026-12-01）：首次实际使用后的修订。新增第 0 轮基线、日志位置、概念与套路相撞时的判断方法、内容变体截图矩阵、移动端 DOM 顺序规则；`capture.cjs` 新增逐帧、开场门、等待条件、焦点顺序、预热与重试；新增 `compare.cjs`；去掉正文中特定仓库的路径。
- 1.0（2026-12-01）：初版。
