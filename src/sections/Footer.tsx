import { useConfigs, useLang } from '../i18n-hooks';
import { Mail, Phone, Linkedin, Dribbble, ArrowUpRight, ArrowUp, Sparkles, MapPin, GraduationCap, Globe2, BadgeCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import WeChatIcon from '../components/icons/WeChatIcon';
import { useIsMobile } from '../hooks/useIsMobile';
import { openLinfengChat } from '../lib/chatEvents';
import { lenisStore } from '../lib/lenis';
import { publicAsset } from '../lib/publicAsset';
import { keepWords } from '../lib/keepWords';

function pickEntryIcon(text: string, href?: string, icon?: 'wechat' | 'pin' | 'school' | 'globe' | 'badge'): LucideIcon | typeof WeChatIcon | null {
  if (icon === 'pin') return MapPin;
  if (icon === 'school') return GraduationCap;
  if (icon === 'globe') return Globe2;
  if (icon === 'badge') return BadgeCheck;
  if (href && href.startsWith('mailto:')) return Mail;
  if (href && href.startsWith('tel:')) return Phone;
  if (icon === 'wechat') return WeChatIcon;
  if (text.includes('微信') || /wechat/i.test(text)) return WeChatIcon;
  if (/linkedin/i.test(text)) return Linkedin;
  if (/dribbble/i.test(text)) return Dribbble;
  if (href) return ArrowUpRight;
  return null;
}

export default function Footer() {
  const { footerConfig, chatConfig, heroConfig, experienceConfig } = useConfigs();
  const { lang } = useLang();
  const isMobile = useIsMobile();
  const email = footerConfig.columns.flatMap((c) => c.entries).find((e) => e.href?.startsWith('mailto:'))?.href;

  if (!footerConfig.visionText && !footerConfig.brandName && footerConfig.columns.length === 0) {
    return null;
  }

  return (
    <footer
      id="footer"
      style={{
        position: 'relative',
        width: '100%',
        background: '#141413',
        zIndex: 4,
        overflow: 'hidden',
      }}
    >
      {footerConfig.videoPath && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.15,
            zIndex: 0,
          }}
        >
          <video
            autoPlay
            loop
            muted
            playsInline
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          >
            <source src={footerConfig.videoPath} type="video/mp4" />
          </video>
        </div>
      )}

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          padding: isMobile ? '12vh 6vw 8vh' : '16vh 8vw 8vh',
        }}
      >
        {footerConfig.visionText && (
          /* The coda: the invitation set large on one sheet of paper, then the
             ways to act on it. The email address itself is the primary action,
             so the footer list below leaves it out. */
          <div className="coda coda--card" data-coda>
            {/* Drafting-sheet crop marks at the corners. Decoration only. */}
            <span className="coda-crop coda-crop--tl" aria-hidden="true" />
            <span className="coda-crop coda-crop--tr" aria-hidden="true" />
            <span className="coda-crop coda-crop--bl" aria-hidden="true" />
            <span className="coda-crop coda-crop--br" aria-hidden="true" />
            <div className="coda-body">
              <p className="coda-line font-serif-display">{keepWords(footerConfig.visionText)}</p>
              <span className="coda-seal font-serif-display" aria-hidden="true">临风</span>
            </div>
            <div className="coda-actions">
              {email && (
                <a className="cta-signal font-sans-body" href={email}>
                  <Mail size={15} strokeWidth={1.6} aria-hidden="true" />
                  {email.replace('mailto:', '')}
                </a>
              )}
              {heroConfig.resumeLabel && (
                <a className="ghost-button font-sans-body" href={publicAsset(experienceConfig.resumePath)} target="_blank" rel="noopener noreferrer">
                  {heroConfig.resumeLabel}
                  <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" />
                </a>
              )}
              <button type="button" className="text-link font-sans-body coda-chat" onClick={openLinfengChat}>
                <Sparkles size={13} strokeWidth={1.5} aria-hidden="true" />
                {chatConfig.entryLabel}
              </button>
            </div>
          </div>
        )}

        {footerConfig.columns.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile
                ? '1fr'
                : 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: isMobile ? '36px' : '48px',
              /* same measure as the contact sheet above, so the card, the
                 columns and the closing rule share one left and right edge */
              maxWidth: 1180,
              margin: '0 auto',
              paddingBottom: '60px',
              borderBottom: '1px solid rgba(237, 234, 227,0.06)',
            }}
          >
            {footerConfig.columns.map((col) => {
              /* certification column follows the hero creds hierarchy:
                 muted eyebrow heading → slightly brighter, letter-spaced
                 names. Other columns keep the default footer rhythm. */
              const isCertCol = /认证|certificat/i.test(col.heading);
              const headingStyle: React.CSSProperties = {
                fontSize: '11px',
                letterSpacing: '0.25em',
                color: 'var(--paper-low)',
                textTransform: 'uppercase',
                marginBottom: '16px',
              };
              const entryStyle: React.CSSProperties = isCertCol
                ? { fontSize: '14px', fontWeight: 400, letterSpacing: '0.05em', opacity: 0.75 }
                : { fontSize: '15px', opacity: 0.78 };
              return (
              <div key={col.heading}>
                <p
                  className="font-sans-body"
                  style={headingStyle}
                >
                  {col.heading}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '14px' : '8px' }}>
                  {col.entries.filter((entry) => !entry.href?.startsWith('mailto:')).map((entry, idx) => {
                    const EntryIcon = pickEntryIcon(entry.text, entry.href, entry.icon);
                    const isMultiLine = entry.text.includes('\n');
                    return entry.href ? (
                      <a
                        key={idx}
                        href={entry.href}
                        className="footer-entry"
                        style={{
                          color: '#EDEAE3',
                          textDecoration: 'none',
                          lineHeight: 1.8,
                          transition: 'opacity 0.4s',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '9px',
                          ...entryStyle,
                        }}
                        onMouseEnter={(e) => {
                          (e.currentTarget as HTMLElement).style.opacity = '1';
                        }}
                        onMouseLeave={(e) => {
                          (e.currentTarget as HTMLElement).style.opacity = String(entryStyle.opacity ?? 0.6);
                        }}
                      >
                        {EntryIcon && (
                          <EntryIcon size={14} strokeWidth={1.5} className="entry-icon" />
                        )}
                        {entry.text}
                      </a>
                    ) : (
                      <span
                        key={idx}
                        className="footer-entry"
                        style={{
                          color: '#EDEAE3',
                          lineHeight: 1.8,
                          whiteSpace: 'pre-line',
                          display: isMultiLine ? 'block' : 'inline-flex',
                          alignItems: 'center',
                          gap: '9px',
                          ...entryStyle,
                        }}
                      >
                        {EntryIcon && !isMultiLine && (
                          <EntryIcon
                            size={14}
                            strokeWidth={1.5}
                            className="entry-icon entry-icon-static"
                          />
                        )}
                        {entry.text}
                      </span>
                    );
                  })}
                </div>
              </div>
              );
            })}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '20px',
            maxWidth: 1180,
            margin: '0 auto',
            paddingTop: '32px',
          }}
        >
          {/* On a phone the name and the copyright stack on the left and the
              back-to-top control keeps its place on the right, instead of
              wrapping onto a row of its own. */}
          <div
            style={
              isMobile
                ? { display: 'flex', flexDirection: 'column', gap: 6 }
                : { display: 'contents' }
            }
          >
            {footerConfig.brandName && (
              <p
                className="font-serif-display"
                style={{
                  margin: 0,
                  fontSize: '16px',
                  letterSpacing: '0.15em',
                  color: 'rgba(237, 234, 227,0.6)',
                }}
              >
                {footerConfig.brandName}
              </p>
            )}
            {footerConfig.copyright && (
              <p
                className="font-sans-body"
                style={{
                  margin: 0,
                  fontSize: '12px',
                  color: 'rgba(237, 234, 227,0.6)',
                }}
              >
                {footerConfig.copyright}
              </p>
            )}
          </div>
          <button
            aria-label={lang === 'en' ? 'Back to top' : '回到顶部'}
            className="to-top"
            onClick={() => {
              if (lenisStore.current) {
                lenisStore.current.scrollTo(0, { duration: 1.4, force: true });
              } else {
                window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
              }
            }}
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              border: '1px solid rgba(237, 234, 227,0.25)',
              background: 'transparent',
              color: 'rgba(237, 234, 227,0.8)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flex: '0 0 auto',
            }}
          >
            <ArrowUp size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </footer>
  );
}
