import { createElement } from 'react';
import { iconFor } from './labelIconMap';

/** Glyph leading a label. The glyph is read first; a small word beside it
 * settles any doubt, since abstract labels (field, outcome) are not
 * self-evident as shapes alone. Falls back to the text when there is no glyph. */
export function LabelGlyph({ label, size = 15, className = '' }: { label: string; size?: number; className?: string }) {
  const Icon = iconFor(label);
  if (!Icon) return <>{label}</>;
  return (
    <span className={`label-glyph ${className}`}>
      {createElement(Icon, { size, strokeWidth: 1.5, 'aria-hidden': true })}
      <span className="label-glyph-text">{label}</span>
    </span>
  );
}

/** Glyph beside a name that stays visible (tool names, role names). */
export function NameGlyph({ name, size = 15 }: { name: string; size?: number }) {
  const Icon = iconFor(name);
  if (!Icon) return null;
  return createElement(Icon, { className: 'name-glyph', size, strokeWidth: 1.5, 'aria-hidden': true });
}
