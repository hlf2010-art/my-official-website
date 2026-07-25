import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useIsMobile } from '../hooks/useIsMobile';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const EASE_EXPO = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * Ghost-button CTA that fades in with a showcase's final scene —
 * "the story is over, the full case study is here".
 * Press feedback: instant 0.96 scale on, springy release off (iOS-style).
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
  const [pressed, setPressed] = useState(false);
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
        className="font-sans-body showcase-cta"
        onMouseDown={() => setPressed(true)}
        onMouseUp={() => setPressed(false)}
        onMouseLeave={(e) => {
          setPressed(false);
          e.currentTarget.style.background = 'transparent';
          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.35)';
          e.currentTarget.style.color = '#FFFFFF';
          e.currentTarget.style.textShadow = '0 2px 24px rgba(0,0,0,0.45)';
        }}
        style={{
          opacity: op,
          transform: `translateY(${(1 - op) * 12}px) scale(${pressed ? 0.96 : 1})`,
          pointerEvents: op > 0.6 ? 'auto' : 'none',
          display: 'inline-flex', alignItems: 'center', gap: 9,
          fontSize: 12, fontWeight: 400, letterSpacing: '0.14em',
          color: '#FFFFFF', background: 'transparent',
          border: '1px solid rgba(255,255,255,0.35)',
          borderRadius: 999, padding: '11px 24px',
          cursor: 'pointer',
          transition: `background-color 0.3s ${EASE_EXPO}, border-color 0.3s ${EASE_EXPO}, color 0.3s ${EASE_EXPO}, transform ${pressed ? '0.06s' : `0.35s ${EASE_EXPO}`}`,
          textShadow: '0 2px 24px rgba(0,0,0,0.45)',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = accent;
          e.currentTarget.style.borderColor = accent;
          e.currentTarget.style.color = hoverText;
          e.currentTarget.style.textShadow = 'none';
        }}
      >
        {label}
        <ArrowRight size={13} className="cta-arrow" />
      </button>
    </div>
  );
}
