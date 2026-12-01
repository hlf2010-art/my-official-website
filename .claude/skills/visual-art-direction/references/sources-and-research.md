# 研究来源与方法

本文件回答：研究哪些案例、如何研究，以及如何把研究结果转化为可迁移的原则。

## 1. 研究的是逻辑，不是表面

看一个出色的作品，记录的应该是它**为什么这样做**，而不是它**长什么样**：

- 它解决了什么问题？
- 它的签名时刻是什么？
- 它舍弃了什么？
- 我能迁移的原则是什么？
- 哪些部分依赖它的品牌或语境，无法迁移？

如果你的笔记只有"渐变、大字、圆角、玻璃感"，你只看到了表面。

## 2. 研究记录模板

```
案例：<名称 + 链接 + 年份>
解决的问题：
签名时刻：
舍弃的东西：
可迁移的原则：（一条，能被证伪）
不可迁移的部分：（品牌、语境、预算）
```

研究笔记的存放位置遵循用户的偏好：研究与计划默认放在 Notion；仓库内只保留可复用的原则与代码。

## 3. 起点来源

以下来源是本 skill 编写时的起点，**不是完整清单，也会过时**。每次使用时都应该用 WebSearch 查找近期案例，并核实链接仍然有效。

- **Dribbble Select 2026 年度精选**：按品牌、UI/UX、产品设计等分类的编辑精选。适合看"哪些作品在色彩、字体与结构上协同工作"。
  <https://content-hub.dribbble.com/agencies/ultimate-dribbble-select-best-shots/>
- **Codrops：Denis Avramenko 的交互设计访谈（2026 年 8 月）**：讨论动效、字体与交互如何合为一体，其中提到标题同时作为导航、打开与关闭章节。
  <https://tympanus.net/codrops/2026/08/13/from-motion-to-meaning-denis-avramenkos-approach-to-interactive-design/>
- **Codrops：Unseen Studio 的工作方法（2026 年 7 月）**：字体发布站让读者通过交互去发现字体，而不是被动看样张。
  <https://tympanus.net/codrops/2026/07/20/the-craft-behind-memorable-digital-experiences-inside-unseen-studio/>
- **Bigdrop：2025 年度设计案例回顾**（注意年份，仅作参考）：观察到排版、空间、动效与图像先于文字建立可信度与语气；简单的用户路径往往优于功能堆叠。
  <https://www.bigdropinc.com/blog/year-in-review-design-case-studies-our-best-of-2025-examples/>
- **Pentagram：数据可视化与数据驱动设计**：观点是数据可视化不是简化现实，而是提供进入复杂性的通道。
  <https://www.pentagram.com/data-visualization>
  <https://www.pentagram.com/data-driven-design>
- **Experimental Jetset**（阿姆斯特丹设计工作室）：以印刷品与空间装置为主，常被描述为"把语言变成物件"的概念驱动方法。这一描述来自检索摘要，链接需要自行核实。

## 4. 其他值得搜索的方向

- 信息可视化：The Pudding、纽约时报图形团队、彭博社图形团队的长文报道。
- 作品集与工作室：Awwwards 的年度与月度获奖站点、Codrops 的案例文章。
- 设计系统与组件：Vercel、Linear、Stripe 的文档与产品界面。注意它们的组件是为效率设计的，学习的是它们对密度与状态的处理，不是照搬它们的外观。
- 字体：Type Network、Future Fonts 等字体发布页，看字体如何被展示。
- 动效：Codrops 的 Motion 系列、各设计工作室的交互演示。

## 5. 研究时的反例

研究好作品的同时，也要研究失败的作品：

- 只有渐变与大字的 hero，删掉它们后没有任何内容。
- 每个卡片都有 hover 上浮，却没有一个时刻被记住。
- 一屏里有五个强调色，没有一个被看见。
- 动效精美，但关掉后信息消失。

这些反例比好作品更能训练判断：它们让你看到"看起来在设计"与"真的在设计"之间的差距。

## 6. 避免模板化的自检

如果你的研究笔记里的"可迁移原则"都是"大胆、简洁、有张力"这类词语，说明你还没有提炼到具体的机制。改写成可以被证伪的句子，例如：

- 不好："动效要有张力。"
- 好："标题在滚动中从左侧移入，并保持与正文的基线对齐，让读者感觉标题'跟着读'。"
