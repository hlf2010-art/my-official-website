# iCustomer 客户管理 H5 — Design QA

## Comparison target

- Source visual truth: 2026-07-29 用户在 `browser:上海西区 · 2021 客户管理` 留下的 1375 × 998 浏览器标注截图。该截图明确指出三项需修复内容：主色不符合阿斯利康玫红体系、缺少可用筛选器、缺少添加客户 CTA。
- Implementation: `http://localhost:4173/zh/work/icustomer#project-demo`，交互根节点为 `[data-icustomer-mode="interactive"]`。
- Viewport and state: in-app browser，1375 × 998 CSS px，桌面案例页中展开的 393 px 宽 iOS 风格客户管理 H5。原截图和实现截图均为 1× 浏览器捕获，无需密度归一化。

## Comparison history

### Pass 1 — actionability and brand drift

**Findings**

- [P1] 主交互色偏离阿斯利康玫红体系。
  - Location: `IcustomerInteractive.tsx` 客户列表、按钮、图标、选中态。
  - Evidence: 标注截图中的系统蓝色与用户指定的玫红体系不符。
  - Fix: 将主要色替换为 `#C32670`，并为选中态、弱背景、头像与展示容器建立对应的玫红色阶。
- [P1] 筛选图标没有可用的筛选流程。
  - Location: 客户列表头部。
  - Evidence: 原页面只显示筛选图标，点击后没有筛选条件或结果反馈。
  - Fix: 添加 iOS 底部筛选面板，支持客户分层（全部、A 类、B 类）与拜访状态（全部、已安排、待安排），并在列表标题显示已生效条件数。
- [P1] 客户列表首页没有添加客户入口。
  - Location: 客户管理页标题区。
  - Evidence: 原截图只有筛选图标，无法建立新客户。
  - Fix: 添加带 `UserPlus` 图标的“添加”CTA；表单通过姓名、所属医院、科室三项创建客户，并在列表中即时展示新记录和成功反馈。

### Pass 2 — post-fix inspection

**Full-view evidence**

- in-app browser 已渲染客户管理 H5：标题区右侧同时显示玫红色“添加”与筛选图标；搜索、分段控制和客户列表保留原有信息密度。
- 展开演示后，客户详情、新建拜访及客户管理首页的主按钮和状态色均采用同一玫红色阶，未改变 iOS 分组列表的白底、浅灰画布和分隔线层级。

**Focused region evidence**

- 顶部行动区：44 px 高的添加与筛选触控目标并列，名称和图标保持可读，不挤压“客户管理”标题。
- 筛选层：底部弹层提供两组单选条件、重置和查看结果操作；选中态使用低饱和玫红背景和深玫红文字。
- 添加层：三项必填信息以清晰标签和输入框呈现，未填写时提交按钮禁用；提交后新增 B 类、待安排客户会即时出现于列表。

**Required fidelity surfaces**

- Fonts and typography: 继续使用 Noto Sans SC 与系统字体回退；标题、辅助文本、输入标签和列表元数据层级清晰。
- Spacing and layout rhythm: 393 px 宽手机内容内，标题区、搜索、分段筛选、列表和底部弹层维持 12 到 16 px 的间距节奏；弹层底部主按钮高度为 50 px。
- Colors and visual tokens: 主色、浅色背景、强调文案和阴影均切换为玫红体系；绿色、琥珀色继续只承担成功与重点客户等语义状态。
- Image quality and asset fidelity: 该界面没有需要替换的照片、Logo 或插图；标准操作图标来自统一的 Lucide 图标库。
- Copy and content: 添加客户、筛选客户、客户分层、拜访状态、查看筛选结果等操作文案与 CRM 任务一致。

## Interaction verification

1. 从案例页打开演示后，客户管理页显示玫红 CTA 与筛选入口。
2. 添加客户 CTA 会打开三字段底部表单，空表单的提交按钮保持禁用。
3. 筛选器提供 A/B 分层和已安排/待安排拜访状态，结果数量与生效条件数由同一列表数据计算。
4. 原有客户详情、重点标记与新建拜访路径仍可见，详情页的主操作已同步为玫红色。

## Console check

- 页面仍会输出既有的 React Fragment `code-path` 开发期错误；它们未指向 iCustomer 组件，且不影响本次 H5 的构建与交互状态。

## Result

final result: passed
