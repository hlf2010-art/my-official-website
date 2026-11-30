import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useLang } from '../i18n-hooks';
import { navigateTo } from '../lib/routes';
import PageLinks from '../components/PageLinks';

const COPY = {
  zh: {
    no: '404',
    title: '这一页不在这里。',
    body: '链接可能已经过期，或者地址拼错了。作品都还在，从首页或作品索引继续看。',
    home: '回到首页',
    index: '打开作品索引',
    docTitle: '页面不存在｜华临风',
  },
  en: {
    no: '404',
    title: 'This page isn’t here.',
    body: 'The link may be out of date, or the address mistyped. All the work is still here: carry on from the home page or the works index.',
    home: 'Back to home',
    index: 'Open the works index',
    docTitle: 'Page not found | Linfeng Hua',
  },
} as const;

/** Unknown routes get an honest page instead of a silent copy of home. */
export default function NotFound() {
  const { lang } = useLang();
  const c = COPY[lang];

  useEffect(() => {
    document.title = c.docTitle;
    let robots = document.head.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    const previous = robots?.content;
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = 'noindex';
    return () => {
      if (previous === undefined) robots?.remove();
      else if (robots) robots.content = previous;
    };
  }, [c.docTitle]);

  return (
    <div style={{ position: 'relative', zIndex: 10, minHeight: '100svh', display: 'flex', flexDirection: 'column' }}>
      <div className="pd-topbar" style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 5vw 12px' }}>
        <PageLinks />
      </div>
      <section style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 6vw 10vh', maxWidth: 900 }}>
        <p className="font-mono-label section-eyebrow">{c.no}</p>
        <h1 className="font-serif-display section-title">{c.title}</h1>
        <p className="font-sans-body section-lede">{c.body}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 28, marginTop: 36 }}>
          <button type="button" className="cta-signal font-sans-body" onClick={() => navigateTo({ kind: 'home', locale: lang })}>
            <ArrowLeft size={15} strokeWidth={1.5} aria-hidden="true" />
            {c.home}
          </button>
          <button
            type="button"
            className="hero-chat-link font-sans-body"
            onClick={() => window.dispatchEvent(new CustomEvent('linfeng-open-works-index'))}
          >
            {c.index}
          </button>
        </div>
      </section>
    </div>
  );
}
