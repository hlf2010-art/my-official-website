/* TEMPORARY prototype toggle for A/B-ing the WebGL background
 * (white smoke ↔ ocean current). Remove with backgroundMode.ts
 * once a direction is chosen. */
import { useBackgroundMode, setBackgroundMode } from './backgroundMode';

const OPTIONS = [
  { id: 'smoke' as const, label: '雾', latin: 'SMOKE' },
  { id: 'current' as const, label: '流', latin: 'CURRENT' },
];

export default function BackgroundModeToggle() {
  const mode = useBackgroundMode();
  return (
    <div
      role="group"
      aria-label="背景原型切换"
      style={{
        position: 'fixed',
        left: 20,
        bottom: 20,
        zIndex: 80,
        display: 'flex',
        gap: 2,
        padding: 3,
        borderRadius: 999,
        border: '1px solid rgba(237,232,228,0.16)',
        background: 'rgba(5,10,15,0.4)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
    >
      {OPTIONS.map((opt) => {
        const active = mode === opt.id;
        return (
          <button
            key={opt.id}
            onClick={() => setBackgroundMode(opt.id)}
            aria-pressed={active}
            style={{
              appearance: 'none',
              border: 'none',
              cursor: 'pointer',
              borderRadius: 999,
              padding: '5px 12px',
              fontFamily: "Inter, 'Noto Sans SC', sans-serif",
              fontSize: 11,
              letterSpacing: '0.08em',
              color: active ? 'rgba(237,232,228,0.95)' : 'rgba(237,232,228,0.45)',
              background: active ? 'rgba(237,232,228,0.14)' : 'transparent',
              transition: 'color 0.25s ease, background 0.25s ease',
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
