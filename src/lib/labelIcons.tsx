import { createElement } from 'react';
import { iconFor } from './labelIconMap';

/** Glyph in place of a label. Falls back to the text when there is no glyph. */
export function LabelGlyph({ label, size = 15, className = '' }: { label: string; size?: number; className?: string }) {
  const Icon = iconFor(label);
  if (!Icon) return <>{label}</>;
  return (
    <span className={`label-glyph ${className}`} title={label}>
      {createElement(Icon, { size, strokeWidth: 1.5, 'aria-hidden': true })}
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** Glyph beside a name that stays visible (tool names, role names). */
export function NameGlyph({ name, size = 15 }: { name: string; size?: number }) {
  const Icon = iconFor(name);
  if (!Icon) return null;
  return createElement(Icon, { className: 'name-glyph', size, strokeWidth: 1.5, 'aria-hidden': true });
}
