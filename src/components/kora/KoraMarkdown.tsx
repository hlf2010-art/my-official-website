import React from 'react';
import { K } from './koraData';

/* Minimal markdown renderer for Nora's chat bubbles (light theme):
 * **bold**, `code`, [links](url), bare URLs, unordered/ordered lists,
 * paragraphs and blank-line spacing. No italic (CJK-hostile). */

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex =
    /(\*\*[^*]+\*\*)|(`[^`]+`)|(\[[^\]]+\]\([^)\s]+\))|(https?:\/\/[^\s)，。；]+)/g;
  let last = 0;
  let k = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text))) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('**')) {
      nodes.push(
        <strong key={k++} style={{ fontWeight: 700, color: K.textHi }}>
          {tok.slice(2, -2)}
        </strong>
      );
    } else if (tok.startsWith('`')) {
      nodes.push(
        <code
          key={k++}
          style={{
            fontFamily: `'SF Mono', 'JetBrains Mono', Consolas, monospace`,
            fontSize: '0.92em',
            background: K.cardSoft,
            border: `1px solid ${K.border}`,
            borderRadius: 4,
            padding: '0 4px',
            color: K.indigoDeep,
          }}
        >
          {tok.slice(1, -1)}
        </code>
      );
    } else if (tok.startsWith('[')) {
      const mm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)/);
      if (mm) {
        nodes.push(
          <a
            key={k++}
            href={mm[2]}
            target="_blank"
            rel="noreferrer"
            style={{
              color: K.indigo,
              textDecoration: 'none',
              borderBottom: `1px solid rgba(79,70,229,0.35)`,
            }}
          >
            {mm[1]}
          </a>
        );
      } else nodes.push(tok);
    } else {
      nodes.push(
        <a
          key={k++}
          href={tok}
          target="_blank"
          rel="noreferrer"
          style={{
            color: K.indigo,
            textDecoration: 'none',
            borderBottom: `1px solid rgba(79,70,229,0.35)`,
            wordBreak: 'break-all',
          }}
        >
          {tok}
        </a>
      );
    }
    last = m.index + tok.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function KoraMarkdown({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flush = () => {
    if (!list) return;
    const items = list.items;
    const inner = items.map((it, i) => <li key={i}>{renderInline(it)}</li>);
    const style: React.CSSProperties = {
      margin: '3px 0',
      paddingLeft: 16,
      display: 'flex',
      flexDirection: 'column',
      gap: 2,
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
        blocks.push(<div key={idx} style={{ height: 6 }} />);
      }
    }
  });
  flush();
  return <>{blocks}</>;
}
