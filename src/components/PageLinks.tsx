import { useConfigs } from '../i18n-hooks';
import { useIsMobile } from '../hooks/useIsMobile';
import { LangToggle } from './Navigation';

/**
 * Right side of the reading-page top bar (case study, about). Keeps the
 * site's main destinations one click away after a long read — works,
 * about, contact — plus the language switch, so a reader who finishes a
 * case never has to go "back" to reach out. Mobile keeps only the
 * language switch; the case page's works index covers navigation there.
 */
export default function PageLinks({ current }: { current?: 'about' }) {
  const { navigationConfig } = useConfigs();
  const isMobile = useIsMobile();
  /* Same tabs, type and spacing as the home navigation, so the bar does not
   * change when a visitor moves between pages. */
  const links = navigationConfig.links;

  const go = (id: string) => {
    if (id === 'gallery') {
      window.dispatchEvent(new CustomEvent('linfeng-open-works-index'));
      return;
    }
    window.dispatchEvent(new CustomEvent('linfeng-scroll-section', { detail: id }));
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 14 }}>
      {!isMobile &&
        links.map((l) => (
          <button
            key={l.targetId}
            type="button"
            className="font-sans-body nav-link"
            aria-current={current === 'about' && l.targetId === 'about' ? 'page' : undefined}
            onClick={() => go(l.targetId)}
            style={{
              background: 'none',
              border: 'none',
              color: '#EDEAE3',
              opacity: current === 'about' && l.targetId === 'about' ? 1 : 0.72,
              fontSize: '13.5px',
              letterSpacing: '0',
              padding: '12px 8px',
              cursor: 'pointer',
              transition: 'opacity 0.4s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = current === 'about' && l.targetId === 'about' ? '1' : '0.72')}
          >
            {l.label}
          </button>
        ))}
      <div>
        <LangToggle compact={isMobile} />
      </div>
    </div>
  );
}
