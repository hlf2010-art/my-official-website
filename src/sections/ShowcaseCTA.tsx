import { useState } from 'react';
import { ArrowRight, Play } from 'lucide-react';
import { useIsMobile } from '../hooks/useIsMobile';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const EASE_EXPO = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * Finale CTA row of a showcase — "the story is over; now touch it".
 * Primary (filled): jump straight into the interactive demo on the detail
 * page. Secondary (ghost): the full case study, top to bottom.
 * Press feedback: instant 0.96 scale on, springy release off (iOS-style).
 */
export default function ShowcaseCTA({
  label,
  progress,
  start = 0.96,
  accent,
  hoverText = '#0B1210',
  onClick,
  demoLabel,
  onDemoClick,
}: {
  label: string;
  progress: number;
  start?: number;
  accent: string;
  hoverText?: string;
  onClick: () => void;
  demoLabel?: string;
  onDemoClick?: () => void;
}) {
  const isMobile = useIsMobile();
  const [pressed, setPressed] = useState<'demo' | 'case' | null>(null);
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
      {/* primary — try the interactive demo */}
      {demoLabel && onDemoClick && (
        <button
          onClick={onDemoClick}
          className="font-sans-body"
          onMouseDown={() => setPressed('demo')}
          onMouseUp={() => setPressed(null)}
          onMouseLeave={(e) => {
            setPressed(null);
            e.currentTarget.style.filter = 'none';
            e.currentTarget.style.boxShadow = `0 2px 10px ${accent}44, 0 10px 30px ${accent}33`;
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.filter = 'brightness(1.12)';
            e.currentTarget.style.boxShadow = `0 3px 14px ${accent}55, 0 16px 40px ${accent}44`;
          }}
          style={{
            opacity: op,
            transform: `translateY(${(1 - op) * 12}px) scale(${pressed === 'demo' ? 0.96 : 1})`,
            pointerEvents: live ? 'auto' : 'none',
            display: 'inline-flex', alignItems: 'center', gap: 8,
            fontSize: 12, fontWeight: 600, letterSpacing: '0.08em',
            color: hoverText, background: accent,
            border: `1px solid ${accent}`,
            borderRadius: 999, padding: '12px 26px',
            cursor: 'pointer',
            boxShadow: `0 2px 10px ${accent}44, 0 10px 30px ${accent}33`,
            transition: `filter 0.3s ${EASE_EXPO}, box-shadow 0.3s ${EASE_EXPO}, transform ${pressed === 'demo' ? '0.06s' : `0.35s ${EASE_EXPO}`}`,
          }}
        >
          <Play size={12} fill="currentColor" strokeWidth={0} />
          {demoLabel}
        </button>
      )}

      {/* secondary — read the full case study */}
      <button
        onClick={onClick}
        className="font-sans-body showcase-cta"
        onMouseDown={() => setPressed('case')}
        onMouseUp={() => setPressed(null)}
        onMouseLeave={(e) => {
          setPressed(null);
          e.currentTarget.style.background = 'transparent';
          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.35)';
          e.currentTarget.style.color = '#FFFFFF';
          e.currentTarget.style.textShadow = '0 2px 24px rgba(0,0,0,0.45)';
        }}
        style={{
          opacity: op,
          transform: `translateY(${(1 - op) * 12}px) scale(${pressed === 'case' ? 0.96 : 1})`,
          pointerEvents: live ? 'auto' : 'none',
          display: 'inline-flex', alignItems: 'center', gap: 9,
          fontSize: 12, fontWeight: 400, letterSpacing: '0.14em',
          color: '#FFFFFF', background: 'transparent',
          border: '1px solid rgba(255,255,255,0.35)',
          borderRadius: 999, padding: '11px 24px',
          cursor: 'pointer',
          transition: `background-color 0.3s ${EASE_EXPO}, border-color 0.3s ${EASE_EXPO}, color 0.3s ${EASE_EXPO}, transform ${pressed === 'case' ? '0.06s' : `0.35s ${EASE_EXPO}`}`,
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
