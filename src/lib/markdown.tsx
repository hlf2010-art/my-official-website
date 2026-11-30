import React from 'react';

/* Minimal markdown renderer for chat replies: **bold**, [links](url),
 * bare URLs, unordered/ordered lists, paragraphs. No italic (CJK-hostile). */

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)\s]+\))|(【来源：[^】]+】)|(【资料状态：[^】]+】)|(\[Source: [^\]]+\])|(\[Material status: [^\]]+\])|(https?:\/\/[^\s)，。；]+)/g;
  let last = 0;
  let k = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text))) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('**')) {
      nodes.push(
        <strong key={k++} style={{ fontWeight: 500, color: '#EDEAE3' }}>
          {tok.slice(2, -2)}
        </strong>
      );
    } else if (
      tok.startsWith('【来源：') ||
      tok.startsWith('【资料状态：') ||
      tok.startsWith('[Source: ') ||
      tok.startsWith('[Material status: ')
    ) {
      const isMissing =
        tok.startsWith('【资料状态：') || tok.startsWith('[Material status: ');
      nodes.push(
        <span
          key={k++}
          style={{
            display: 'inline-block',
            marginLeft: 4,
            padding: '1px 7px',
            border: `1px solid ${isMissing ? 'rgba(224,168,126,0.35)' : 'rgba(200,199,187,0.28)'}`,
            borderRadius: 999,
            color: isMissing ? 'rgba(242,190,150,0.82)' : 'rgba(200,199,187,0.78)',
            fontSize: '0.78em',
            lineHeight: 1.6,
            letterSpacing: '0.02em',
          }}
        >
          {tok}
        </span>
      );
    } else if (tok.startsWith('[')) {
      const mm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)/);
      if (mm) {
        nodes.push(
          <a key={k++} href={mm[2]} target="_blank" rel="noreferrer" style={{ color: '#C8C7BB', textDecoration: 'none', borderBottom: '1px solid rgba(200,199,187,0.4)' }}>
            {mm[1]}
          </a>
        );
      } else nodes.push(tok);
    } else {
      nodes.push(
        <a key={k++} href={tok} target="_blank" rel="noreferrer" style={{ color: '#C8C7BB', textDecoration: 'none', borderBottom: '1px solid rgba(200,199,187,0.4)', wordBreak: 'break-all' }}>
          {tok}
        </a>
      );
    }
    last = m.index + tok.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function Markdown({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flush = () => {
    if (!list) return;
    const items = list.items;
    const inner = items.map((it, i) => <li key={i}>{renderInline(it)}</li>);
    const style: React.CSSProperties = {
      margin: '2px 0',
      paddingLeft: 20,
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
    };
    blocks.push(
      list.ordered ? (
        <ol key={blocks.length} style={style}>{inner}</ol>
      ) : (
        <ul key={blocks.length} style={style}>{inner}</ul>
      )
    );
    list = null;
  };

  lines.forEach((line, idx) => {
    const ul = line.match(/^\s*[-*]\s+(.*)/);
    const ol = line.match(/^\s*\d+[.、]\s+(.*)/);
    if (ul) {
      if (!list || list.ordered) {
        flush();
        list = { ordered: false, items: [] };
      }
      list.items.push(ul[1]);
    } else if (ol) {
      if (!list || !list.ordered) {
        flush();
        list = { ordered: true, items: [] };
      }
      list.items.push(ol[1]);
    } else {
      flush();
      if (line.trim()) {
        blocks.push(
          <p key={idx} style={{ margin: 0 }}>
            {renderInline(line)}
          </p>
        );
      } else {
        blocks.push(<div key={idx} style={{ height: 8 }} />);
      }
    }
  });
  flush();
  return <>{blocks}</>;
}
