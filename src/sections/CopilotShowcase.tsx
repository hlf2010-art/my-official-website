import { useLayoutEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import CopilotDashboard from '../components/copilot/CopilotDashboard';
import { useConfigs } from '../i18n';
import { useIsMobile } from '../hooks/useIsMobile';

/**
 * Scroll-driven live demo of the Manufacturing Copilot.
 * A 320vh track with a CSS-sticky viewport; ScrollTrigger maps scroll
 * progress (0..1) to the dashboard's staged animation.
 */
export default function CopilotShowcase() {
  const { copilotShowcaseConfig } = useConfigs();
  const isMobile = useIsMobile();
  const trackRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => setProgress(self.progress),
    });
    return () => st.kill();
  }, []);

  const textShadow = '0 2px 24px rgba(0,0,0,0.45)';

  return (
    <div
      ref={trackRef}
      style={{
        position: 'relative',
        height: isMobile ? '280vh' : '340vh',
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
          padding: isMobile ? '72px 16px 40px' : '72px 2rem 48px',
          boxSizing: 'border-box',
        }}
      >
        {/* header */}
        <div style={{ maxWidth: 1120, margin: '0 auto', width: '100%', marginBottom: isMobile ? 18 : 28 }}>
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
              fontSize: isMobile ? 'clamp(28px, 7vw, 40px)' : 'clamp(36px, 4.2vw, 60px)',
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
          <p
            className="font-sans-body"
            style={{
              fontSize: isMobile ? 13 : 15,
              fontWeight: 300,
              lineHeight: 1.8,
              color: 'rgba(255,255,255,0.78)',
              margin: 0,
              maxWidth: 560,
              textShadow,
            }}
          >
            {copilotShowcaseConfig.caption}
          </p>
        </div>

        {/* dashboard */}
        <div style={{ maxWidth: 1120, margin: '0 auto', width: '100%' }}>
          <CopilotDashboard mode="showcase" progress={progress} />
        </div>
      </div>
    </div>
  );
}
