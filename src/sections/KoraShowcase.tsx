import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import KoraBoard from '../components/kora/KoraBoard';
import ShowcaseCTA from './ShowcaseCTA';
import ShowcaseControls from './ShowcaseControls';
import { useConfigs } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { lenisStore } from '../lib/lenis';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/* Scene captions crossfade at these scroll-progress centers */
const SCENE_CENTERS = [0.13, 0.3, 0.52, 0.74, 0.85, 0.94];
const SCENE_WIDTH = 0.07;

/* Story/pan split: the first STORY_END of the track plays the full story
   (storyP 0→1) while the board stays put; the remaining tail is reserved
   for the upward glide, so nothing moves until all content has played.
   The track is lengthened by 1/STORY_END to keep the story's absolute
   scroll pacing unchanged. */
const STORY_END = 0.85;

/**
 * Scroll-driven live demo of the HireNow cross-border hiring platform.
 * First half: the employer reviews AI-ranked candidates (view, reject,
 * teach the model). Second half: the job seeker's side — Skill Map,
 * auto-applied jobs, and the Kora career agent.
 */
export default function KoraShowcase({ onSelect, onSelectDemo }: { onSelect: (id: string) => void; onSelectDemo: (id: string) => void }) {
  const { koraShowcaseConfig } = useConfigs();
  const isMobile = useIsMobile();
  const reduced = usePrefersReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef(0);
  const smoothRef = useRef(0);
  const [progress, setProgress] = useState(0);
  const [shift, setShift] = useState(0);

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

  /* cache board geometry via ResizeObserver — avoids forced sync layouts */
  const sizeRef = useRef({ top: 0, height: 0 });
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const measure = () => {
      sizeRef.current = { top: el.offsetTop, height: el.offsetHeight };
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  useEffect(() => {
    const tick = () => {
      const t = targetRef.current;
      const s = smoothRef.current;
      /* reduced motion: progress follows scroll 1:1, no inertial trailing */
      const k = reduced ? 1 : isMobile ? 0.2 : 0.12;
      const next = s + (t - s) * k;
      if (Math.abs(next - s) > 0.0004 || Math.abs(t - next) < 0.0004) {
        smoothRef.current = Math.abs(t - next) < 0.0004 ? t : next;
        const q = Math.round(smoothRef.current * 1000) / 1000;
        setProgress((prev) => (prev === q ? prev : q));
      }
      const p = smoothRef.current;
      const { top, height } = sizeRef.current;
      const need = Math.max(0, top + height + 28 - window.innerHeight);
      /* camera pan — only in the tail, after the story has fully played */
      const nextShift = ease(clamp01((p - STORY_END) / (1 - STORY_END))) * need;
      setShift((prev) => (Math.abs(prev - nextShift) > 0.5 ? nextShift : prev));
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
    };
  }, [reduced, isMobile]);

  /* Skip exit: land just past the pinned track, next section in view */
  const handleSkip = () => {
    const el = trackRef.current;
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY + el.offsetHeight - window.innerHeight + 2;
    if (lenisStore.current) {
      lenisStore.current.scrollTo(y, { duration: 1.2, force: true });
    } else {
      window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
    }
  };

  const textShadow = '0 2px 24px rgba(0,0,0,0.45)';
  const p = progress;
  /* story progress — reaches 1 at STORY_END, then holds while the board glides */
  const storyP = clamp01(p / STORY_END);
  const introOp = clamp01(1 - Math.abs(storyP - 0.02) / SCENE_WIDTH);

  return (
    <div
      ref={trackRef}
      style={{
        position: 'relative',
        /* lengthened by 1/STORY_END: story keeps its absolute pacing,
           the tail is a dedicated upward glide */
        height: isMobile ? '823vh' : '753vh',
      }}
    >
      <div
        style={{
          position: 'sticky',
          top: 0,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: isMobile ? '64px 14px 32px' : '64px 2rem 40px',
          boxSizing: 'border-box',
        }}
      >
        {/* scroll progress — thin indigo rule along the viewport top */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            height: 2,
            width: `${(p * 100).toFixed(2)}%`,
            background: 'linear-gradient(90deg, #4F46E5, #8B5CF6)',
            opacity: p > 0.005 && p < 0.995 ? 0.85 : 0,
            transition: 'opacity 0.4s',
            zIndex: 10,
            pointerEvents: 'none',
          }}
        />

        <ShowcaseControls
          progress={p}
          accent="#8B5CF6"
          skipLabel={koraShowcaseConfig.skipLabel}
          onSkip={handleSkip}
        />

        {/* header */}
        <div style={{ maxWidth: 1120, margin: '0 auto', width: '100%', marginBottom: isMobile ? 14 : 24 }}>
          <div
            className="font-sans-body"
            style={{
              fontSize: 'var(--fs-eyebrow)',
              letterSpacing: '0.3em',
              color: 'rgba(255,255,255,0.6)',
              textTransform: 'uppercase',
              marginBottom: 14,
              textShadow,
            }}
          >
            {koraShowcaseConfig.sectionLabel}
          </div>
          <h2
            className="font-serif-display"
            style={{
              fontSize: isMobile ? 'clamp(26px, 6.4vw, 38px)' : 'clamp(34px, 3.8vw, 56px)',
              fontWeight: 300,
              letterSpacing: '0.06em',
              lineHeight: 1.15,
              margin: 0,
              marginBottom: 12,
              color: '#ffffff',
              textShadow,
            }}
          >
            {koraShowcaseConfig.title}
          </h2>

          <div style={{ position: 'relative', height: isMobile ? 46 : 30, maxWidth: 620 }}>
            <p
              className="font-sans-body"
              style={{
                position: 'absolute', inset: 0,
                fontSize: isMobile ? 12.5 : 14.5, fontWeight: 300, lineHeight: 1.7,
                color: 'rgba(255,255,255,0.78)', margin: 0, textShadow, opacity: introOp,
              }}
            >
              {koraShowcaseConfig.caption}
            </p>
            {koraShowcaseConfig.scenes.map((s, i) => (
              <p
                key={i}
                className="font-sans-body"
                style={{
                  position: 'absolute', inset: 0,
                  fontSize: isMobile ? 12.5 : 14.5, fontWeight: 300, lineHeight: 1.7,
                  color: 'rgba(255,255,255,0.78)', margin: 0, textShadow,
                  opacity: clamp01(1 - Math.abs(storyP - SCENE_CENTERS[i]) / SCENE_WIDTH),
                }}
              >
                {s}
              </p>
            ))}
          </div>
        </div>

        {/* board — stays put until the story fully plays, then glides up */}
        <div
          ref={boardRef}
          style={{
            maxWidth: 1120,
            margin: '0 auto',
            width: '100%',
            transform: `translateY(${(-shift).toFixed(1)}px)`,
            willChange: 'transform',
          }}
        >
          <KoraBoard progress={storyP} />
          <ShowcaseCTA
            label={koraShowcaseConfig.ctaLabel}
            progress={storyP}
            start={0.97}
            accent="#4F46E5"
            hoverText="#FFFFFF"
            onClick={() => onSelect('nora-hiring')}
            demoLabel={koraShowcaseConfig.demoCtaLabel}
            onDemoClick={() => onSelectDemo('nora-hiring')}
          />
        </div>
      </div>
    </div>
  );
}
