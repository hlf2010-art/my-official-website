import { useId } from 'react';
import { K, FONT } from './recruitingData';

/* recruiting-platform brand mark — a flight-path arc crossing a horizon line: the solid
   dot is talent setting out, the open ring is the overseas employer, and the
   arc between them is the cross-border match. Drawn in SVG on the product's
   indigo→purple gradient, so it stays crisp at any size. */
export function BrandMarkIcon({ size = 16 }: { size?: number }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={K.indigo} />
          <stop offset="1" stopColor={K.purple} />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="7" fill={`url(#${id})`} />
      {/* horizon — the border being crossed */}
      <path d="M4.2 18.4A10.5 10.5 0 0 1 19.8 18.4" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.7" strokeLinecap="round" />
      {/* origin — talent */}
      <circle cx="5.6" cy="15.6" r="1.8" fill="#FFFFFF" />
      {/* flight path */}
      <path d="M7.1 14Q10.4 6.8 15.2 5.9" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      {/* destination — the overseas match */}
      <circle cx="17.7" cy="5.8" r="2.2" stroke="#FFFFFF" strokeWidth="1.9" fill="none" />
    </svg>
  );
}

/* Two-tone wordmark: "Hire" solid, "Now" brand-tinted — the "now" is the
   product's promise, so it gets the accent. `dark` sits on the navy sidebar,
   `light` on white cards. */
export default function BrandLogo({
  variant = 'light',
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
      {mark && <BrandMarkIcon size={Math.round(size * 1.3)} />}
      {wordmark && (
        <span style={{ fontSize: size, fontWeight: 700, letterSpacing: '0.01em' }}>
          <span style={{ color: dark ? '#FFFFFF' : K.textHi }}>Hire</span>
          <span style={{ color: dark ? '#A5B4FC' : K.indigo }}>Now</span>
        </span>
      )}
    </span>
  );
}
