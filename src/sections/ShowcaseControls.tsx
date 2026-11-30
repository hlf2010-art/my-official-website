import { useLang } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';

interface Props {
  /** 0..1 narrative progress of the pinned demo */
  progress: number;
  /** true only while the track is actually pinned on screen */
  active?: boolean;
  /** accent color for the progress fill + skip hover */
  accent: string;
  skipLabel: string;
  onSkip: () => void;
}

/**
 * Persistent demo controls, bottom-left of the pinned viewport:
 * an explicit progress readout (bar + percentage) and a "skip demo" exit
 * that lands past the pinned track. Complements the thin top rule, which
 * alone was too subtle to orient visitors inside a ~600vh narrative.
 */
export default function ShowcaseControls({ progress, active = true, accent, skipLabel, onSkip }: Props) {
  const { lang } = useLang();
  const isMobile = useIsMobile();
  const pct = Math.round(progress * 100);
  /* fixed (viewport-relative) rather than absolute: the sticky container is
     taller than the viewport mid-demo, so an absolutely-positioned bar would
     ride below the visible area exactly when guidance matters most.
     Visible only while the pinned narrative owns the viewport; the finale
     CTAs take over near the end. */
  const visible = active && progress > 0.001 && progress < 0.97;

  return (
    <div
      style={{
        position: 'fixed',
        left: isMobile ? 14 : '2rem',
        bottom: isMobile ? 14 : 18,
        display: 'flex',
        alignItems: 'center',
        gap: isMobile ? 12 : 16,
        zIndex: 20,
        opacity: visible ? 1 : 0,
        pointerEvents: visible ? 'auto' : 'none',
        transition: 'opacity 0.4s ease',
        /* on phones the board fills the viewport, so the bare text used to
           collide with the board's own input row — give the controls a
           floating-chip backdrop so the overlap reads as layering */
        ...(isMobile
          ? {
              background: 'rgba(10,8,6,0.55)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              border: '1px solid rgba(255,255,255,0.10)',
              borderRadius: 999,
              padding: '11px 16px',
            }
          : {}),
      }}
    >
      <div
        role="progressbar"
        aria-label={lang === 'en' ? 'Demo progress' : '演示进度'}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        style={{ display: 'flex', alignItems: 'center', gap: 10 }}
      >
        <div
          style={{
            width: isMobile ? 56 : 72,
            height: 2,
            background: 'rgba(255,255,255,0.16)',
            borderRadius: 2,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${pct}%`,
              height: '100%',
              background: accent,
              transition: 'width 0.2s linear',
            }}
          />
        </div>
        <span
          className="font-sans-body"
          style={{
            fontSize: 11,
            letterSpacing: '0.08em',
            color: 'rgba(255,255,255,0.6)',
            fontVariantNumeric: 'tabular-nums',
            minWidth: 34,
          }}
        >
          {pct}%
        </span>
      </div>
      <button
        onClick={onSkip}
        className="font-sans-body"
        style={{
          background: 'none',
          border: 'none',
          borderBottom: '1px solid rgba(255,255,255,0.25)',
          padding: '10px 6px 4px 0',
          fontSize: 11.5,
          letterSpacing: '0.12em',
          color: 'rgba(255,255,255,0.6)',
          cursor: 'pointer',
          transition: 'color 0.3s ease, border-color 0.3s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.color = accent;
          e.currentTarget.style.borderColor = accent;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.color = 'rgba(255,255,255,0.6)';
          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.25)';
        }}
      >
        {skipLabel} ↓
      </button>
    </div>
  );
}
