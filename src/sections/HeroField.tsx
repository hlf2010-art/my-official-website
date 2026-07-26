import { useConfigs } from '../i18n';
import { ArrowDown, ChevronDown, Sparkles } from 'lucide-react';
import { useIsMobile } from '../hooks/useIsMobile';
import { openLinfengChat } from '../components/ChatWidget';

export default function HeroField() {
  const { heroConfig, chatConfig } = useConfigs();
  const textShadow = '0 2px 24px rgba(0,0,0,0.45)';
  const isMobile = useIsMobile();

  if (!heroConfig.wordmarkText && !heroConfig.titleLine1) {
    return null;
  }

  return (
    <section
      style={{
        position: 'relative',
        width: '100%',
        height: '100vh',
        display: 'flex',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          flex: '1 1 auto',
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : '1.4fr 1fr',
          alignItems: 'center',
          padding: isMobile ? '0 8vw' : '0 6vw',
          gap: isMobile ? '4vh' : '6vw',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: isMobile ? 'flex-start' : 'center',
          }}
        >
          <h2
            className="font-serif-display"
            style={{
              fontSize: isMobile ? 'clamp(30px, 8.5vw, 46px)' : 'clamp(48px, 7vw, 112px)',
              fontWeight: 300,
              color: '#ffffff',
              letterSpacing: '0.15em',
              textShadow,
              margin: 0,
            }}
          >
            {heroConfig.wordmarkText}
          </h2>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'flex-start',
            textAlign: 'left',
            maxWidth: '440px',
          }}
        >
          {heroConfig.eyebrow && (
            <p
              className="font-sans-body"
              style={{
                fontSize: '12px',
                letterSpacing: '0.3em',
                color: 'rgba(255,255,255,0.75)',
                textTransform: 'uppercase',
                marginBottom: '28px',
                marginLeft: isMobile ? 0 : '60px',
                textShadow,
              }}
            >
              {heroConfig.eyebrow}
            </p>
          )}

          <h1
            className="font-serif-display"
            style={{
              fontSize: 'clamp(32px, 3vw, 52px)',
              fontWeight: 300,
              lineHeight: 1.3,
              color: '#ffffff',
              wordBreak: 'keep-all',
              marginBottom: '24px',
              marginLeft: isMobile ? 0 : '60px',
              textShadow,
            }}
          >
            {heroConfig.titleLine1}
            {heroConfig.titleLine2 && (
              <>
                <br />
                {heroConfig.titleLine2}
              </>
            )}
          </h1>

          {(heroConfig.descriptionLine1 || heroConfig.descriptionLine2) && (
            <p
              className="font-sans-body"
              style={{
                fontSize: '14px',
                lineHeight: 1.9,
                color: 'rgba(255,255,255,0.75)',
                fontWeight: 300,
                marginBottom: '40px',
                marginLeft: isMobile ? 0 : '60px',
                textShadow,
              }}
            >
              {heroConfig.descriptionLine1}
              {heroConfig.descriptionLine2 && (
                <>
                  <br />
                  {heroConfig.descriptionLine2}
                </>
              )}
            </p>
          )}

          {heroConfig.ctaText && (
            <button
              className="font-sans-body cta-btn"
              onClick={() => {
                if (heroConfig.ctaTargetId) {
                  /* shared scroll channel: Lenis easing + landing highlight,
                     native instant under reduced motion */
                  window.dispatchEvent(
                    new CustomEvent('linfeng-scroll-section', { detail: heroConfig.ctaTargetId })
                  );
                }
              }}
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.5)',
                borderRadius: '40px',
                padding: '14px 32px',
                color: '#ffffff',
                fontSize: '13px',
                letterSpacing: '0.15em',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                backdropFilter: 'blur(6px)',
                WebkitBackdropFilter: 'blur(6px)',
                marginLeft: isMobile ? 0 : '60px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.18)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.8)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.08)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.5)';
              }}
            >
              {heroConfig.ctaText}
              <ArrowDown size={15} strokeWidth={1.5} className="cta-icon" />
            </button>
          )}

          {chatConfig.entryLabel && (
            <button
              className="font-sans-body"
              onClick={openLinfengChat}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                marginTop: '24px',
                marginLeft: isMobile ? 0 : '60px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                color: 'rgba(255,255,255,0.65)',
                fontSize: '13px',
                letterSpacing: '0.12em',
                cursor: 'pointer',
                textShadow,
                transition: 'color 0.3s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#30B0D0';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'rgba(255,255,255,0.65)';
              }}
            >
              <Sparkles size={13} strokeWidth={1.5} />
              {chatConfig.entryLabel}
            </button>
          )}
        </div>
      </div>

      {/* Scroll hint */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          bottom: '36px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        <div
          className="scroll-hint-line"
          style={{
            width: '1px',
            height: '44px',
            background: 'rgba(255,255,255,0.7)',
          }}
        />
        <ChevronDown
          size={14}
          strokeWidth={1.5}
          color="rgba(255,255,255,0.7)"
          className="scroll-hint-chevron"
        />
      </div>
    </section>
  );
}
