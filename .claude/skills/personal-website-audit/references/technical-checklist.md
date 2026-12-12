# 技术与发布检查

每项写明：检查方法、结果、证据。运行环境无法访问的项标 `Not Verified`，不得推测。阈值来源附在文末，引用前确认仍为现行标准。

## 1. 关键路径测试

| 路径 | 操作 | 预期 | 实际 | 证据 |
| --- | --- | --- | --- | --- |
| 进入核心案例 | 首页点击主打项目 | 打开对应案例页，位置正确 | | |
| 返回 | 案例页返回首页或上一页 | 回到原位置或合理位置 | | |
| 语言切换 | 在任一深层页面切换语言 | 停留在同一页面的另一语言版本 | | |
| 简历 | 点击下载 | 文件可下载，内容与网站一致 | | |
| 联系 | 点击邮件或其他联系方式 | 打开正确的邮件地址或页面 | | |
| 导航锚点 | 逐个点击 | 到达目标且标题不被固定头部遮挡 | | |
| 交互演示 | 按演示提示操作 | 有反馈，状态变化符合说明 | | |
| 核心功能 | 例如站内对话：发送一条简短测试消息（须站主同意，见 `site-profile.md`） | 正常响应或明确的错误提示 | | |
| 手机导航 | 打开、跳转、关闭菜单 | 无遮挡、无滚动穿透 | | |
| 键盘 | Tab 遍历首页与一个案例页 | 焦点可见、顺序合理、可跳过重复内容 | | |
| 深链与刷新 | 直接打开深层 URL 并刷新 | 正常渲染，非空白或 404 | | |

「看起来可交互」的元素（带悬停态、箭头、按钮样式）逐一点击，确认确有行为。

## 2. 搜索（SEO）

- 每页独立的 `title` 与 `description`，与页面内容和目标定位一致。Google 不设标题长度上限，不以字数扣分，以首屏截断后是否仍可识别为准。
- `canonical` 指向自身规范 URL；预渲染 HTML 与运行时一致。
- 多语言：每个语言版本有独立 URL；`hreflang` 双向互指并包含 `x-default`；不按浏览器语言自动跳转。
- `sitemap.xml` 覆盖全部公开页面且无已下线页面；`robots.txt` 不误拦。
- 未知路径返回真实 404（而不是 200 的空壳页面），并带 `noindex`。
- 单页应用：正文是否在初始 HTML（预渲染）中可读；关闭 JavaScript 或查看源代码确认。
- 结构化数据：首页或 About 使用 `Person`（可配合 `ProfilePage`），`sameAs` 指向真实的个人主页与社交账号；一个实体一个 `@id`。FAQ 富结果已停止展示，不作为加分项。

## 3. 生成式搜索（GEO）

- 关键事实（姓名、职位、所在地、专长、代表项目、联系方式）以纯文本出现，不只存在于图片或动画中。
- 实体信息在各页面、结构化数据、社交账号中一致。
- 主要 AI 爬虫未被 robots 误拦（按站主意愿判断，不默认要求开放）。
- `llms.txt` 为可选项：缺失不算缺陷；若站点用 HTML 空壳响应该路径，记为缺失。
- 无法核实的主张对 AI 摘要同样是负面信号。

## 4. 无障碍（WCAG 2.2 AA）

- 正文对比度 ≥ 4.5:1，大字 ≥ 3:1；深色主题上的次要文字单独检查。
- 焦点可见且不被固定元素遮挡（2.4.11）。
- 触控目标 ≥ 24×24 CSS px 或有足够间距（2.5.8）。
- 图片替代文字准确；装饰图 `alt=""`。
- `html lang` 正确；页面内另一语言片段有 `lang` 标注。
- 标题层级连续，每页一个 `h1`；地标区域完整。
- 尊重 `prefers-reduced-motion`；自动播放的内容可暂停。
- 自动化工具无报错只能写「未发现自动化可检测的问题」，不能写「符合 WCAG」。

## 5. 性能

- Core Web Vitals 良好阈值（第 75 百分位）：LCP ≤ 2.5s，INP ≤ 200ms，CLS ≤ 0.1。实验室环境无法测 INP，用 TBT 参照。
- 区分实验室数据与真实用户数据；本地服务器的加载时间不代表线上。
- 检查首屏图片尺寸与格式、字体加载策略（尤其是中文字体子集）、首屏阻塞脚本、可下载文件体积（如简历 PDF）。
- 站点自带 Lighthouse 或性能脚本时优先运行，并引用其阈值。

## 6. 安全与稳定

- 响应头：`Strict-Transport-Security`、`Content-Security-Policy`（或 `frame-ancestors`）、`X-Content-Type-Options`、`Referrer-Policy`、`Permissions-Policy`。
- 无混合内容；外链 `target="_blank"` 时浏览器默认 `noopener`，仍建议显式 `rel="noopener"`。
- 构建产物中无密钥、内部地址、调试信息、公开的 source map。
- 站点接口（如 AI 对话代理）：方法限制、频率限制、超时、输入长度限制、错误时不泄露内部信息。只做只读探测，不做压力或攻击性测试。
- 控制台无错误；失败请求逐条解释。
- 页面在弱网或脚本加载失败时有兜底，不出现整页空白。

## 7. 链接与资源

- 站内链接、锚点、下载文件全部可用。
- 外链可访问；指向自有产品与社交账号的链接为当前有效地址。
- 图片无坏图、无明显超出显示尺寸的原图。

## 8. 元数据与社交分享

- `og:title`、`og:description`、`og:image`（建议 1200×630）、`og:url`、`og:locale`；`twitter:card`。
- 每个案例页有自己的分享标题与描述；分享图在深色与浅色聊天界面中都清晰。
- favicon 与 Apple touch icon 存在。

## 9. 联系方式

- 邮箱全站一致，`mailto` 正确；如有表单，提交成功与失败都有反馈。
- 社交与职业平台链接指向正确的个人页面。
- 联系入口在首页、About 与页脚都可达。

## 阈值与依据

- Core Web Vitals：web.dev/articles/vitals
- WCAG 2.2 新增条款：w3.org/WAI/standards-guidelines/wcag/new-in-22/
- 多语言网站：developers.google.com/search/docs/specialty/international/managing-multi-regional-sites
- ProfilePage 结构化数据：developers.google.com/search/docs/appearance/structured-data/profile-page
- JavaScript SEO：developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- 标题链接：developers.google.com/search/docs/appearance/title-link
