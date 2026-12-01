import { useEffect } from 'react';

/* /tokens — hidden design-token reference page. Self-contained styles
 * (scoped under .tk) so the spec sheet never drifts with app components. */

const CSS = `
.tk-root {
  --ink: #1C1C1C; --paper: #F2EDE4; --beige: #C8C7BB;
  --line: rgba(242,237,228,0.14);
  color: var(--paper);
  font-family: 'Instrument Sans', 'Noto Sans SC', 'Noto Sans SC Full', 'PingFang SC', sans-serif;
  font-size: 15px; line-height: 1.75; letter-spacing: 0.02em;
  padding: 96px 6vw 120px; max-width: 1080px; margin: 0 auto;
  position: relative; z-index: 1; min-height: 100vh;
  -webkit-font-smoothing: antialiased;
}
.tk-root .label { font-size: 11px; letter-spacing: 0.28em; text-transform: uppercase; color: rgba(242,237,228,0.52); }
.tk-root h1 {
  font-family: 'Cormorant Garamond', 'Noto Serif SC', 'Georgia', serif;
  font-size: clamp(40px, 6vw, 72px); font-weight: 400; letter-spacing: -0.01em;
  line-height: 1.05; margin: 16px 0 12px;
}
.tk-root .sub { color: rgba(242,237,228,0.6); max-width: 38em; margin-bottom: 72px; }
.tk-root h2 {
  font-size: 12px; letter-spacing: 0.22em; text-transform: uppercase;
  color: var(--beige); font-weight: 500;
  margin: 64px 0 20px; padding-top: 40px; border-top: 1px solid var(--line);
}
.tk-root .swatches { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
.tk-root .sw { border: 1px solid var(--line); border-radius: 6px; overflow: hidden; }
.tk-root .sw .chip { height: 84px; }
.tk-root .sw .info { padding: 12px 14px; font-size: 12px; }
.tk-root .sw .name { font-weight: 600; font-size: 13px; margin-bottom: 2px; }
.tk-root .sw .hex { font-family: 'IBM Plex Mono', 'SF Mono', monospace; color: rgba(242,237,228,0.6); }
.tk-root .sw .use { color: rgba(242,237,228,0.52); margin-top: 6px; line-height: 1.6; }
.tk-root table { width: 100%; border-collapse: collapse; font-size: 13px; }
.tk-root th {
  text-align: left; font-weight: 500; font-size: 11px; letter-spacing: 0.14em;
  text-transform: uppercase; color: rgba(242,237,228,0.52);
  padding: 10px 12px; border-bottom: 1px solid var(--line);
}
.tk-root td { padding: 12px; border-bottom: 1px solid rgba(242,237,228,0.07); vertical-align: middle; }
.tk-root .ratio { font-family: 'IBM Plex Mono', 'SF Mono', monospace; font-weight: 600; }
.tk-root .badge {
  display: inline-block; font-size: 10.5px; letter-spacing: 0.1em; font-weight: 600;
  padding: 3px 10px; border-radius: 100px;
}
.tk-root .aaa { background: var(--beige); color: var(--ink); }
.tk-root .aa { border: 1px solid var(--beige); color: var(--beige); }
.tk-root code {
  font-family: 'IBM Plex Mono', 'SF Mono', monospace; font-size: 12.5px;
  background: rgba(242,237,228,0.07); padding: 1px 6px; border-radius: 3px;
}
.tk-root ul { padding-left: 1.2em; color: rgba(242,237,228,0.75); }
.tk-root li { margin-bottom: 10px; }
.tk-root li b { color: var(--paper); font-weight: 600; }
.tk-root .client-dots { display: flex; gap: 28px; flex-wrap: wrap; margin-top: 8px; }
.tk-root .cd { display: flex; align-items: center; gap: 10px; font-size: 13px; color: rgba(242,237,228,0.75); }
.tk-root .cd .dot { width: 14px; height: 14px; border-radius: 50%; }
.tk-root .note {
  margin-top: 72px; padding: 24px 28px; border: 1px solid var(--line); border-radius: 6px;
  font-size: 13px; color: rgba(242,237,228,0.6); line-height: 1.8;
}
.tk-root .note b { color: var(--beige); }
.tk-root .back {
  display: inline-block; margin-bottom: 48px; font-size: 13px; letter-spacing: 0.06em;
  color: rgba(242,237,228,0.6); text-decoration: none; transition: color 0.25s ease;
}
.tk-root .back:hover { color: #C8C7BB; }
@media (max-width: 767px) {
  .tk-root .back { display: inline-flex; align-items: center; min-height: 44px; margin-bottom: 32px; }
}
`;

export default function TokensPage() {
  useEffect(() => {
    document.title = 'Design Tokens · 暖墨 Ink';
    return () => {
      document.title = 'Linfeng Hua — Experience Designer';
    };
  }, []);

  return (
    <div className="tk-root">
      <style>{CSS}</style>
      <a className="back" href="/">← 返回首页</a>

      <div className="label">Design Tokens · v1.0 · 2026-07</div>
      <h1>暖墨 Ink</h1>
      <p className="sub">
        华临风个人网站全局配色系统。深色画廊容器,暖纸文字,米灰强调——客户品牌色只在各自展区内发光。所有文字组合通过 WCAG 2.1 AA 以上。
      </p>

      <h2>01 — 核心色板 Core Palette</h2>
      <div className="swatches">
        <div className="sw">
          <div className="chip" style={{ background: '#1C1C1C' }} />
          <div className="info">
            <div className="name">暖墨 Ink</div>
            <div className="hex">#1C1C1C · hsl(30 4% 11%)</div>
            <div className="use">全局背景。所有页面底色、遮罩基准(rgba(28,28,28,α))。</div>
          </div>
        </div>
        <div className="sw">
          <div className="chip" style={{ background: '#F2EDE4' }} />
          <div className="info">
            <div className="name">暖纸 Paper</div>
            <div className="hex">#F2EDE4 · hsl(36 32% 92%)</div>
            <div className="use">正文与标题文字。透明度阶梯派生次级文字。</div>
          </div>
        </div>
        <div className="sw">
          <div className="chip" style={{ background: '#C8C7BB' }} />
          <div className="info">
            <div className="name">米灰 Beige</div>
            <div className="hex">#C8C7BB · hsl(48 12% 76%)</div>
            <div className="use">唯一全站强调色:链接 hover、焦点环、选中态、光标、加载条。</div>
          </div>
        </div>
        <div className="sw">
          <div className="chip" style={{ background: '#4B4F40' }} />
          <div className="info">
            <div className="name">深苔 Moss</div>
            <div className="hex">#4B4F40</div>
            <div className="use">米灰的深阶,仅用于需要"色块感"的容器(引用块、标签底)。</div>
          </div>
        </div>
      </div>

      <h2>02 — 文字明度阶梯 Text Ladder</h2>
      <table>
        <thead>
          <tr><th>层级</th><th>值</th><th>对比度</th><th>等级</th><th>用途</th></tr>
        </thead>
        <tbody>
          <tr><td><span style={{ color: '#F2EDE4' }}>正文 Aa</span></td><td><code>#F2EDE4</code></td><td className="ratio">14.62:1</td><td><span className="badge aaa">AAA</span></td><td>正文、标题</td></tr>
          <tr><td><span style={{ color: 'rgba(242,237,228,0.8)' }}>次级 Aa</span></td><td><code>rgba(242,237,228,0.8)</code></td><td className="ratio">9.71:1</td><td><span className="badge aaa">AAA</span></td><td>段落副文、摘要</td></tr>
          <tr><td><span style={{ color: 'rgba(242,237,228,0.6)' }}>三级 Aa</span></td><td><code>rgba(242,237,228,0.6)</code></td><td className="ratio">6.00:1</td><td><span className="badge aa">AA</span></td><td>辅助说明、图注</td></tr>
          <tr><td><span style={{ color: 'rgba(242,237,228,0.6)' }}>弱化 Aa</span></td><td><code>rgba(242,237,228,0.52)</code></td><td className="ratio">5.48:1</td><td><span className="badge aa">AA</span></td><td>小字标签底线——不得低于此值</td></tr>
          <tr><td><span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 20 }}>装饰 01</span></td><td><code>rgba(255,255,255,0.35)</code></td><td className="ratio">3.20:1</td><td><span className="badge aa">AA 大字</span></td><td>仅限 ≥24px 装饰性大字/序号</td></tr>
        </tbody>
      </table>

      <h2>03 — 强调色组合 Accent Pairings</h2>
      <table>
        <thead>
          <tr><th>组合</th><th>对比度</th><th>等级</th><th>用途</th></tr>
        </thead>
        <tbody>
          <tr><td><span style={{ color: '#C8C7BB' }}>米灰 on 暖墨</span></td><td className="ratio">10.02:1</td><td><span className="badge aaa">AAA</span></td><td>链接、图标、焦点环</td></tr>
          <tr><td><span style={{ background: '#C8C7BB', color: '#1C1C1C', padding: '0 8px' }}>暖墨 on 米灰</span></td><td className="ratio">10.02:1</td><td><span className="badge aaa">AAA</span></td><td>实心按钮、选中态、光标 pill</td></tr>
        </tbody>
      </table>

      <h2>04 — 使用规则 Rules</h2>
      <ul>
        <li><b>全站只有一个强调色。</b>任何"想突出"的需求先用字重、字号、间距解决;米灰只给真正的交互信号(hover、focus、active)。</li>
        <li><b>小字透明度下限 0.52。</b>低于此值的文字只允许 ≥24px 的装饰大字,且必须能删除而不丢失信息。</li>
        <li><b>遮罩统一暖化。</b>深色遮罩一律 <code>rgba(28,28,28,α)</code>,禁止 <code>rgba(0,0,0,α)</code> 或冷调 rgb(5,10,15)。</li>
        <li><b>边框与分隔线</b>用 <code>rgba(242,237,228,0.07–0.14)</code>;不用纯灰。</li>
        <li><b>客户色是展品,不是墙漆。</b>BCG 绿、Kora 靛紫等只在各自展区内使用,绝不外溢到导航、Footer、全局组件。</li>
      </ul>

      <h2>05 — 客户展区色 Client Accents(局部使用)</h2>
      <div className="client-dots">
        <div className="cd"><span className="dot" style={{ background: '#147B58' }} />BCG 品牌绿 #147B58(白字 5.3:1)</div>
        <div className="cd"><span className="dot" style={{ background: '#5CC693' }} />BCG 提亮翡翠 #5CC693(暗底 7.7:1)</div>
        <div className="cd"><span className="dot" style={{ background: '#4F46E5' }} />Kora 靛蓝 #4F46E5</div>
        <div className="cd"><span className="dot" style={{ background: '#8B5CF6' }} />Kora 紫 #8B5CF6</div>
      </div>

      <h2>06 — 材质 Material</h2>
      <ul>
        <li><b>颗粒噪点层</b>:<code>body::after</code> 固定全屏,SVG feTurbulence,单像素 alpha 3.5%,整体 opacity 0.55,z-index 9000(自定义光标 9999 之下)。不得再加第二层纹理。</li>
        <li><b>无渐变装饰、无玻璃拟态。</b>纵深靠明度阶梯和阴影 token(<code>--shd-1</code> 至 <code>--shd-4</code>),不靠彩色。</li>
      </ul>

      <div className="note">
        <b>审计基准</b> — 所有对比度按 WCAG 2.1 相对亮度公式实测计算(非目测)。正文 AAA、强调 AAA、小字 AA、装饰大字 AA。新增页面或组件时,凡不在本阶梯内的文字颜色,先算对比度再提交。
      </div>
    </div>
  );
}
