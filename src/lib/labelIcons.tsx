import { createElement } from 'react';
import { iconFor } from './labelIconMap';
import { BRAND_MARKS } from './brandMarks';

/** Glyph leading a label. The glyph is read first; a small word beside it
 * settles any doubt, since abstract labels (field, outcome) are not
 * self-evident as shapes alone. Falls back to the text when there is no glyph. */
export function LabelGlyph({ label, size = 15, className = '' }: { label: string; size?: number; className?: string }) {
  const Icon = iconFor(label);
  if (!Icon) return <>{label}</>;
  return (
    <span className={`label-glyph ${className}`} title={label}>
      {createElement(Icon, { size, strokeWidth: 1.5, 'aria-hidden': true })}
      <span className="label-glyph-text">{label}</span>
    </span>
  );
}

const BRAND_FOR: Record<string, string> = {
  Claude: 'Claude',
  'Claude Code': 'Claude',
  ChatGPT: 'OpenAI',
  Codex: 'Codex',
  Gemini: 'Gemini',
  'DeepSeek harness': 'DeepSeek',
  ComfyUI: 'ComfyUI',
};

/** Glyph beside a name that stays visible (tool names, role names). A named
 * product shows its own mark; everything else gets a line icon. */
export function NameGlyph({ name, size = 15 }: { name: string; size?: number }) {
  const mark = BRAND_MARKS[BRAND_FOR[name] ?? ''];
  if (mark) {
    return (
      <svg className="name-glyph brand-mark" width={size} height={size} viewBox={mark.viewBox} fill="currentColor" fillRule="evenodd" aria-hidden="true" focusable="false">
        {mark.paths.map((p, i) => <path key={i} d={p.d} clipRule={p.clipRule} />)}
      </svg>
    );
  }
  const Icon = iconFor(name);
  if (!Icon) return null;
  return createElement(Icon, { className: 'name-glyph', size, strokeWidth: 1.5, 'aria-hidden': true });
}
