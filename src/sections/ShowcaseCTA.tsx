import { ArrowRight } from 'lucide-react';
import { useIsMobile } from '../hooks/useIsMobile';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Ghost-button CTA that fades in with a showcase's final scene —
 * "the story is over, the full case study is here".
 * Desktop: right-aligned under the board. Mobile: centered.
 */
export default function ShowcaseCTA({
  label,
  progress,
  start = 0.96,
  accent,
  hoverText = '#0B1210',
  onClick,
}: {
  label: string;
  progress: number;
  start?: number;
  accent: string;
  hoverText?: string;
  onClick: () => void;
}) {
  const isMobile = useIsMobile();
  const op = clamp01((progress - start) / 0.03);
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        marginTop: isMobile ? 16 : 14,
      }}
    >
      <button
        onClick={onClick}
        className="font-sans-body"
        style={{
          opacity: op,
          transform: `translateY(${(1 - op) * 12}px)`,
          pointerEvents: op > 0.6 ? 'auto' : 'none',
          display: 'inline-flex', alignItems: 'center', gap: 9,
          fontSize: 12, fontWeight: 400, letterSpacing: '0.14em',
          color: '#FFFFFF', background: 'transparent',
          border: '1px solid rgba(255,255,255,0.35)',
          borderRadius: 999, padding: '11px 24px',
          cursor: 'pointer',
          transition: 'background 0.25s, border-color 0.25s, color 0.25s',
          textShadow: '0 2px 24px rgba(0,0,0,0.45)',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = accent;
          e.currentTarget.style.borderColor = accent;
          e.currentTarget.style.color = hoverText;
          e.currentTarget.style.textShadow = 'none';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'transparent';
          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.35)';
          e.currentTarget.style.color = '#FFFFFF';
          e.currentTarget.style.textShadow = '0 2px 24px rgba(0,0,0,0.45)';
        }}
      >
        {label}
        <ArrowRight size={13} />
      </button>
    </div>
  );
}
