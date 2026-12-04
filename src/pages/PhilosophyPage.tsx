import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import PageLinks from '../components/PageLinks';
import AgentMethod from '../sections/AgentMethod';
import { useConfigs } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';

interface Props {
  onBack: () => void;
}

/* The design philosophy on its own page: attention orchestration and the
 * AI workflow, under the same top bar as the About page. */
export default function PhilosophyPage({ onBack }: Props) {
  const { aboutConfig } = useConfigs();
  const isMobile = useIsMobile();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div style={{ position: 'relative', zIndex: 10, minHeight: '100vh', color: '#EDEAE3' }}>
      <div
        className="pd-topbar"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          paddingLeft: isMobile ? '5vw' : '4vw',
          paddingRight: isMobile ? '5vw' : '4vw',
          paddingBottom: isMobile ? 10 : 12,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          transition: 'background-color 0.5s ease',
          backdropFilter: scrolled ? 'blur(8px)' : 'none',
          WebkitBackdropFilter: scrolled ? 'blur(8px)' : 'none',
          backgroundColor: scrolled ? 'rgba(20,20,19,0.7)' : 'transparent',
        }}
      >
        <button
          onClick={onBack}
          className="font-sans-body back-pill"
          style={{
            color: 'rgba(255,255,255,0.85)',
            fontSize: isMobile ? 12 : 11,
            letterSpacing: isMobile ? '0.22em' : '0.25em',
            textTransform: 'uppercase',
            padding: isMobile ? '0 20px' : '9px 18px',
          }}
        >
          <ArrowLeft size={13} strokeWidth={1.5} />
          {aboutConfig.backLabel}
        </button>
        <PageLinks current="method" />
      </div>
      <AgentMethod asPage />
    </div>
  );
}
