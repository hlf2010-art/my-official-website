import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useConfigs, useLang } from '../i18n-hooks';
import type { Lang } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import { useDialogFocus } from '../hooks/useDialogFocus';
import { lenisStore } from '../lib/lenis';
import Magnetic from './Magnetic';
import { openPalette, paletteKeyLabel } from '../lib/palette';

function BrandLogo({ size }: { size: number }) {
  return (
    /* 个人 Logo「LF 风蚀字母」：L 的主干与脚落地，F 的两条横臂被风吹离 —— 风不在图里，风在断裂处 */
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <path d="M16 12 V 31.5 C 16 34.5, 17.5 35.5, 20 35.5" stroke="#EDEAE3" strokeWidth="3" strokeLinecap="round" />
      <path className="logo-wind logo-wind-1" d="M25.5 18 C 30.5 18, 35.5 17.3, 41 16" stroke="#EDEAE3" strokeWidth="3" strokeLinecap="round" />
      <path className="logo-wind logo-wind-2" d="M25.5 28.5 C 30.5 28.5, 35.5 27.8, 41 26.5" stroke="#EDEAE3" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function LangToggle({ compact }: { compact?: boolean }) {
  const { lang, setLang } = useLang();
  return (
    <div
      role="group"
      aria-label="Language / 语言"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '2px',
        padding: '3px',
        borderRadius: '20px',
        border: '1px solid rgba(255,255,255,0.22)',
        flexShrink: 0,
      }}
    >
      {(['zh', 'en'] as Lang[]).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className="font-sans-body"
          aria-pressed={lang === l}
          style={{
            background: lang === l ? 'rgba(255,255,255,0.9)' : 'transparent',
            border: 'none',
            borderRadius: '14px',
            color: lang === l ? '#141413' : '#FFFFFF',
            opacity: lang === l ? 1 : 0.55,
            fontSize: compact ? '11px' : '11px',
            letterSpacing: '0.08em',
            padding: compact ? '0 12px' : '0 12px',
            /* segments are real touch targets on every viewport */
            minHeight: compact ? 36 : 32,
            minWidth: 36,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'background-color 0.3s var(--ease-expo), color 0.3s var(--ease-expo), opacity 0.3s var(--ease-expo)',
          }}
        >
          {l === 'zh' ? '中' : 'EN'}
        </button>
      ))}
    </div>
  );
}

export default function Navigation() {
  const { navigationConfig } = useConfigs();
  const { lang } = useLang();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const menuDialogRef = useRef<HTMLDivElement>(null);
  const menuFirstLinkRef = useRef<HTMLButtonElement>(null);
  const isMobile = useIsMobile();

  const closeMenu = () => setMenuOpen(false);

  useDialogFocus({
    open: menuOpen,
    containerRef: menuDialogRef,
    initialFocusRef: menuFirstLinkRef,
    returnFocusRef: menuTriggerRef,
    onEscape: closeMenu,
  });

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 80);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Lock page scroll while the mobile menu is open */
  useEffect(() => {
    document.documentElement.style.overflow = menuOpen ? 'hidden' : '';
    window.dispatchEvent(new CustomEvent('linfeng-nav-menu', { detail: menuOpen }));
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [menuOpen]);

  /* Route through the app's shared scroll channel: consistent Lenis easing,
   * native-instant fallback under reduced motion, and the landing breathe
   * highlight — same behavior as the AI twin's guided navigation.
   * Exception: "作品" opens the works index — a direct jump to any case,
   * which the linear gallery scroll can't offer. */
  const handleNavClick = (id: string) => {
    closeMenu();
    if (id === 'gallery') {
      window.dispatchEvent(new CustomEvent('linfeng-open-works-index'));
      return;
    }
    window.dispatchEvent(new CustomEvent('linfeng-scroll-section', { detail: id }));
  };

  const handleLogoClick = () => {
    closeMenu();
    if (lenisStore.current) {
      lenisStore.current.scrollTo(0, { duration: 1.4, force: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  };

  if (!navigationConfig.brandMark && navigationConfig.links.length === 0) {
    return null;
  }

  return (
    <>
      <nav
        ref={navRef}
        className="pd-topbar"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          zIndex: 100,
          paddingLeft: isMobile ? '5vw' : '4vw',
          paddingRight: isMobile ? '5vw' : '4vw',
          paddingBottom: isMobile ? 10 : 12,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          transition: 'background-color 0.5s ease',
          backgroundColor: scrolled || menuOpen ? 'rgba(20, 20, 19, 0.7)' : 'transparent',
          backdropFilter: scrolled || menuOpen ? 'blur(8px)' : 'none',
          WebkitBackdropFilter: scrolled || menuOpen ? 'blur(8px)' : 'none',
        }}
      >
        <Magnetic strength={7} radius={70}>
          <button
            aria-label={lang === 'en' ? `${navigationConfig.brandMark} · Back to top` : `${navigationConfig.brandMark} · 回到顶部`}
            className="nav-logo"
            onClick={handleLogoClick}
            style={{
              background: 'none',
              border: 'none',
              padding: isMobile ? '7px' : '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <BrandLogo size={isMobile ? 28 : 30} />
            <span className="nav-brand-name font-sans-body" style={{ marginLeft: 6 }}>{navigationConfig.brandMark}</span>
          </button>
        </Magnetic>

        {/* Desktop: inline links + language toggle */}
        {!isMobile && (
          <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
            {navigationConfig.links.map((item) => (
              <button
                key={item.targetId}
                onClick={() => handleNavClick(item.targetId)}
                className="font-sans-body nav-link"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#EDEAE3',
                  opacity: 0.72,
                  fontSize: '13.5px',
                  letterSpacing: '0',
                  cursor: 'pointer',
                  transition: 'opacity 0.4s ease',
                  /* 44px-tall hit area; the visible type stays the same size */
                  padding: '12px 8px',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.opacity = '1';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.opacity = '0.72';
                }}
              >
                {item.label}
              </button>
            ))}
            <button type="button" className="nav-palette font-sans-body" onClick={openPalette} title={lang === 'en' ? 'Open the command palette' : '打开命令面板'}>
              {lang === 'en' ? 'Search' : '搜索'}
              <kbd className="kbd font-mono-label">{paletteKeyLabel()}</kbd>
            </button>
            <LangToggle />
          </div>
        )}

        {/* Mobile: language toggle always visible + hamburger */}
        {isMobile && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <LangToggle compact />
            <button
              ref={menuTriggerRef}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation-menu"
              onClick={() => setMenuOpen((v) => !v)}
              style={{
                background: 'none',
                border: 'none',
                padding: '11px',
                cursor: 'pointer',
                color: '#EDEAE3',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {menuOpen ? <X size={22} strokeWidth={1.5} /> : <Menu size={22} strokeWidth={1.5} />}
            </button>
          </div>
        )}
      </nav>

      {/* Mobile full-screen menu overlay */}
      {isMobile && menuOpen && (
        <div
          id="mobile-navigation-menu"
          ref={menuDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 90,
            background: 'rgba(20,20,19,0.92)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '0 10vw',
            animation: 'fade-in var(--dur-hover) var(--ease-expo)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {navigationConfig.links.map((item, i) => (
              <button
                key={item.targetId}
                ref={i === 0 ? menuFirstLinkRef : undefined}
                onClick={() => handleNavClick(item.targetId)}
                className="font-serif-display"
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom:
                    i === navigationConfig.links.length - 1
                      ? 'none'
                      : '1px solid rgba(255,255,255,0.08)',
                  textAlign: 'left',
                  color: '#EDEAE3',
                  fontSize: 'clamp(30px, 8vw, 42px)',
                  fontWeight: 300,
                  letterSpacing: '0.06em',
                  padding: '18px 0',
                  cursor: 'pointer',
                  opacity: 0,
                  animation: `rise var(--dur-enter) var(--ease-expo) ${0.08 + i * 0.07}s forwards`,
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
