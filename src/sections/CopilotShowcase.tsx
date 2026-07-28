import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import CopilotDashboard from '../components/copilot/CopilotDashboard';
import ShowcaseCTA from './ShowcaseCTA';
import ShowcaseControls from './ShowcaseControls';
import { useConfigs } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { lenisStore } from '../lib/lenis';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/* Scene captions crossfade at these scroll-progress centers */
const SCENE_CENTERS = [0.13, 0.28, 0.5, 0.68, 0.85, 0.95];
const SCENE_WIDTH = 0.07;

/* Camera pan: as the conversation plays, the whole dashboard glides up so
   the chat area enters the viewport (donut/cards exit top). */
const PAN_START = 0.44;
const PAN_END = 0.74;

/**
 * Scroll-driven live demo of the Manufacturing Copilot.
 * A long scroll track with a CSS-sticky viewport; ScrollTrigger feeds a
 * lerped progress value into the dashboard's staged choreography —
 * Apple-product-page style: the story plays as you scroll, reverses as
 * you scroll back.
 */
export default function CopilotShowcase({ onSelect, onSelectDemo }: { onSelect: (id: string) => void; onSelectDemo: (id: string) => void }) {
  const { copilotShowcaseConfig } = useConfigs();
  const isMobile = useIsMobile();
  const reduced = usePrefersReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const dashRef = useRef<HTMLDivElement>(null);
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

  /* cache board geometry via ResizeObserver — reading offsetHeight inside the
     ticker after React commits would force a synchronous layout every frame */
  const sizeRef = useRef({ top: 0, height: 0 });
  useEffect(() => {
    const el = dashRef.current;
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

  /* critically-damped-ish smoothing — turns wheel steps into fluid motion.
     Progress updates are quantized so frames with sub-perceptible deltas
     skip React reconciliation entirely. */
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
      /* camera pan follows the conversation — reads cached geometry only */
      const p = smoothRef.current;
      const { top, height } = sizeRef.current;
      const need = Math.max(0, top + height + 28 - window.innerHeight);
      const nextShift = ease(clamp01((p - PAN_START) / (PAN_END - PAN_START))) * need;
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
  const introOp = clamp01(1 - Math.abs(p - 0.02) / SCENE_WIDTH);

  return (
    <div
      ref={trackRef}
      style={{
        position: 'relative',
        height: isMobile ? '640vh' : '660vh',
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
        {/* scroll progress — thin teal rule along the viewport top */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            height: 2,
            width: `${(p * 100).toFixed(2)}%`,
            background: 'linear-gradient(90deg, #1B8A6B, #2FD4A7)',
            opacity: p > 0.005 && p < 0.995 ? 0.85 : 0,
            transition: 'opacity 0.4s',
            zIndex: 10,
            pointerEvents: 'none',
          }}
        />

        <ShowcaseControls
          progress={p}
          accent="#2FD4A7"
          skipLabel={copilotShowcaseConfig.skipLabel}
          onSkip={handleSkip}
        />

        {/* header */}
        <div style={{ maxWidth: 1120, margin: '0 auto', width: '100%', marginBottom: isMobile ? 14 : 24 }}>
          <div
            className="font-sans-body"
            style={{
              fontSize: 10,
              letterSpacing: '0.3em',
              color: 'rgba(255,255,255,0.6)',
              textTransform: 'uppercase',
              marginBottom: 14,
              textShadow,
            }}
          >
            {copilotShowcaseConfig.sectionLabel}
          </div>
          <h2
            className="font-serif-display"
            style={{
              fontSize: isMobile ? 'clamp(26px, 6.4vw, 38px)' : 'clamp(34px, 3.8vw, 56px)',
              fontWeight: 200,
              letterSpacing: '0.06em',
              lineHeight: 1.15,
              margin: 0,
              marginBottom: 12,
              color: '#ffffff',
              textShadow,
            }}
          >
            {copilotShowcaseConfig.title}
          </h2>

          {/* crossfading scene narration — fixed height to avoid layout shift */}
          <div style={{ position: 'relative', height: isMobile ? 46 : 30, maxWidth: 620 }}>
            <p
              className="font-sans-body"
              style={{
                position: 'absolute',
                inset: 0,
                fontSize: isMobile ? 12.5 : 14.5,
                fontWeight: 300,
                lineHeight: 1.7,
                color: 'rgba(255,255,255,0.78)',
                margin: 0,
                textShadow,
                opacity: introOp,
              }}
            >
              {copilotShowcaseConfig.caption}
            </p>
            {copilotShowcaseConfig.scenes.map((s, i) => (
              <p
                key={i}
                className="font-sans-body"
                style={{
                  position: 'absolute',
                  inset: 0,
                  fontSize: isMobile ? 12.5 : 14.5,
                  fontWeight: 300,
                  lineHeight: 1.7,
                  color: 'rgba(255,255,255,0.78)',
                  margin: 0,
                  textShadow,
                  opacity: clamp01(1 - Math.abs(p - SCENE_CENTERS[i]) / SCENE_WIDTH),
                }}
              >
                {s}
              </p>
            ))}
          </div>
        </div>

        {/* dashboard — pans up as the conversation plays; CTA reveals with the finale */}
        <div
          ref={dashRef}
          style={{
            maxWidth: 1120,
            margin: '0 auto',
            width: '100%',
            transform: `translateY(${(-shift).toFixed(1)}px)`,
            willChange: 'transform',
          }}
        >
          <CopilotDashboard mode="showcase" progress={p} />
          <ShowcaseCTA
            label={copilotShowcaseConfig.ctaLabel}
            progress={p}
            start={0.95}
            accent="#2FD4A7"
            onClick={() => onSelect('manufacturing-copilot')}
            demoLabel={copilotShowcaseConfig.demoCtaLabel}
            onDemoClick={() => onSelectDemo('manufacturing-copilot')}
          />
        </div>
      </div>
    </div>
  );
}
