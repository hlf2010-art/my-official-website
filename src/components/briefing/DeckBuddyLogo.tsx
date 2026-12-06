import { useId } from 'react';
import { B, FONT } from './briefingData';

/* DeckBuddy brand mark — a stacked deck of slides with a rising storyline
   across the front page, and the four-point AI spark hovering off the top
   corner: scattered inputs become a narrative deck, with the AI buddy doing
   the assembly. Emerald gradient from the BCG brand ramp, SVG so it stays
   crisp at any size. */
export function DeckBuddyMark({ size = 16 }: { size?: number }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={B.green} />
          <stop offset="1" stopColor={B.accent} />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="7" fill={`url(#${id})`} />
      {/* back slide — the stack */}
      <rect x="9" y="4.5" width="10.5" height="8" rx="1.6" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.5" />
      {/* front slide */}
      <rect x="4.5" y="8.5" width="10.5" height="8" rx="1.6" stroke="#FFFFFF" strokeWidth="1.8" />
      {/* rising storyline */}
      <path d="M6.8 14.2l1.9-1.9 1.5 1.4 2.4-2.9" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      {/* AI spark */}
      <path d="M18.2 2.6l.62 1.68 1.68.62-1.68.62-.62 1.68-.62-1.68-1.68-.62 1.68-.62z" fill="#FFFFFF" />
    </svg>
  );
}

/* Two-tone wordmark: "Deck" solid, "Buddy" brand-tinted. `dark` for the
   showcase's dark window chrome, `light` for pale surfaces. */
export default function DeckBuddyLogo({
  variant = 'dark',
  size = 14,
  mark = true,
  wordmark = true,
}: {
  variant?: 'dark' | 'light';
  size?: number;
  mark?: boolean;
  wordmark?: boolean;
}) {
  const dark = variant === 'dark';
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: Math.max(4, size * 0.42), fontFamily: FONT, lineHeight: 1, userSelect: 'none' }}>
      {mark && <DeckBuddyMark size={Math.round(size * 1.3)} />}
      {wordmark && (
        <span style={{ fontSize: size, fontWeight: 700, letterSpacing: '0.01em' }}>
          <span style={{ color: dark ? '#FFFFFF' : '#1D211F' }}>Deck</span>
          <span style={{ color: dark ? B.accent : B.green }}>Buddy</span>
        </span>
      )}
    </span>
  );
}
