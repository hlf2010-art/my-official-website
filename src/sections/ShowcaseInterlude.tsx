import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useConfigs } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { B } from '../components/briefing/briefingData';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Closing coda after the three live-demo booths.
 * A single statement fades in, holds, and releases — the thin rule beneath
 * carries all three product accents (copilot teal → briefing emerald → kora
 * violet) as the visual through-line behind the shared principle.
 */
export default function ShowcaseInterlude() {
  const { interludeConfig } = useConfigs();
  const isMobile = useIsMobile();
  const reduced = usePrefersReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef(0);
  const smoothRef = useRef(0);
  const [progress, setProgress] = useState(0);
  const [entered, setEntered] = useState(reduced);

  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        targetRef.current = self.progress;
      },
    });
    return () => st.kill();
  }, []);

  useEffect(() => {
    const tick = () => {
      const t = targetRef.current;
      const s = smoothRef.current;
      /* reduced motion: direct follow, no trailing */
      const next = s + (t - s) * (reduced ? 1 : 0.12);
      if (Math.abs(next - s) > 0.0004 || Math.abs(t - next) < 0.0004) {
        smoothRef.current = Math.abs(t - next) < 0.0004 ? t : next;
        setProgress(smoothRef.current);
      }
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
    };
  }, [reduced]);

  /* The 100vh sticky stage starts intersecting long before its centered copy
     is visible. Observe the copy through a narrow middle-of-viewport band so
     the character entrance begins where the reader can actually see it. Keep
     observing after exit so returning to the coda replays the entrance. */
  useEffect(() => {
    if (reduced) return;
    const copy = copyRef.current;
    if (!copy) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        requestAnimationFrame(() => setEntered(entry.isIntersecting));
      },
      { threshold: 0, rootMargin: '-42% 0px -42% 0px' }
    );
    observer.observe(copy);
    return () => observer.disconnect();
  }, [reduced]);

  const p = progress;
  const textEntered = entered || reduced;
  const fadeIn = ease(seg(p, 0, 0.3));
  const fadeOut = seg(p, 0.66, 0.94);
  /* The interlude must have a visible first frame. It still settles into
     full opacity as the reader enters, but never opens as an empty screen. */
  const op = Math.max(0.48, (0.48 + fadeIn * 0.52) * (1 - fadeOut));
  const drift = (1 - fadeIn) * 34 - fadeOut * 34;
  const hold = seg(p, 0.38, 0.66); // slow inhale during the hold
  const textShadow = '0 2px 24px rgba(0,0,0,0.45)';

  return (
    <div ref={trackRef} style={{ position: 'relative', height: '180vh' }}>
      <div
        style={{
          position: 'sticky',
          top: 0,
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 6vw',
          textAlign: 'center',
        }}
      >
        <div
          className="font-sans-body"
          style={{
            fontSize: 11,
            letterSpacing: '0.35em',
            textTransform: 'uppercase',
            color: 'rgba(255,255,255,0.55)',
            marginBottom: isMobile ? 22 : 30,
            opacity: op,
            transform: `translateY(${drift * 0.6}px)`,
            textShadow,
          }}
        >
          {interludeConfig.kicker}
        </div>
        <div
          ref={copyRef}
          data-interlude-copy
          className="font-serif-display"
          style={{
            fontSize: isMobile ? 'clamp(34px, 8.5vw, 54px)' : 'clamp(44px, 6vw, 88px)',
            fontWeight: 300,
            letterSpacing: `${(0.08 + hold * 0.06).toFixed(3)}em`,
            lineHeight: 1.25,
            opacity: op,
            transform: `translateY(${drift}px) scale(${0.97 + fadeIn * 0.03})`,
            textShadow,
          }}
        >
          {[interludeConfig.lineA, interludeConfig.lineB].map((line, lineIndex) => (
            <span key={lineIndex} style={{ color: lineIndex === 0 ? 'rgba(255,255,255,0.72)' : '#FFFFFF' }}>
              {Array.from(line).map((character, characterIndex) => {
                const delay = lineIndex * 180 + characterIndex * 46;
                return (
                  <span
                    key={`${lineIndex}-${characterIndex}`}
                    style={{
                      display: 'inline-block',
                      whiteSpace: 'pre',
                      opacity: textEntered ? 1 : 0,
                      transform: textEntered ? 'translateY(0)' : 'translateY(0.48em)',
                      transition: reduced
                        ? 'none'
                        : `opacity 520ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, transform 760ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
                    }}
                  >
                    {character}
                  </span>
                );
              })}
            </span>
          ))}
        </div>

        {/* thin breathing rule — carries the three product accents */}
        <div
          style={{
            marginTop: isMobile ? 26 : 36,
            width: `${(fadeIn * (isMobile ? 160 : 260)).toFixed(0)}px`,
            height: 1,
            background: `linear-gradient(90deg, #2FD4A7, ${B.accent}, #8B5CF6)`,
            opacity: op * 0.7,
          }}
        />
      </div>
    </div>
  );
}
