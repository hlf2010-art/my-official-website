import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useIsMobile } from '../hooks/useIsMobile';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const EASE_EXPO = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * Finale CTA of a showcase — "the story is over; now read it".
 * Single primary: filled accent pill with a soft glow, brightening on hover.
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
  const live = op > 0.6;
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
        flexWrap: 'wrap',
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
          e.currentTarget.style.filter = 'none';
          e.currentTarget.style.boxShadow = `0 2px 10px ${accent}44, 0 10px 30px ${accent}33`;
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.filter = 'brightness(1.12)';
          e.currentTarget.style.boxShadow = `0 3px 14px ${accent}55, 0 16px 40px ${accent}44`;
        }}
        style={{
          opacity: op,
          transform: `translateY(${(1 - op) * 12}px) scale(${pressed ? 0.96 : 1})`,
          pointerEvents: live ? 'auto' : 'none',
          display: 'inline-flex', alignItems: 'center', gap: 9,
          fontSize: 12, fontWeight: 600, letterSpacing: '0.08em',
          color: hoverText, background: accent,
          border: `1px solid ${accent}`,
          borderRadius: 999, padding: '12px 26px',
          cursor: 'pointer',
          boxShadow: `0 2px 10px ${accent}44, 0 10px 30px ${accent}33`,
          transition: `filter 0.3s ${EASE_EXPO}, box-shadow 0.3s ${EASE_EXPO}, transform ${pressed ? '0.06s' : `0.35s ${EASE_EXPO}`}`,
        }}
      >
        {label}
        <ArrowRight size={13} className="cta-arrow" />
      </button>
    </div>
  );
}
