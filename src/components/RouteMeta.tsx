import { useEffect } from 'react';
import { alternateRoutesFor, routeMetaFor, siteUrl } from '../lib/routes';
import type { PortfolioRoute } from '../lib/routes';

function setMeta(selector: string, content: string) {
  const element = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (element) element.content = content;
}

export default function RouteMeta({ route }: { route: PortfolioRoute }) {
  useEffect(() => {
    const meta = routeMetaFor(route);
    if (!meta) return;
    const canonical = `${siteUrl}${meta.path}`;
    document.title = meta.title;
    document.documentElement.lang = meta.locale === 'en' ? 'en' : 'zh-CN';
    setMeta('meta[name="description"]', meta.description);
    setMeta('meta[property="og:title"]', meta.title);
    setMeta('meta[property="og:description"]', meta.description);
    setMeta('meta[property="og:url"]', canonical);

    const canonicalLink = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (canonicalLink) canonicalLink.href = canonical;

    document.head.querySelectorAll('link[data-route-alternate="true"]').forEach((element) => element.remove());
    alternateRoutesFor(route).forEach((alternate) => {
      const link = document.createElement('link');
      link.rel = 'alternate';
      link.hreflang = alternate.locale === 'zh' ? 'zh-CN' : 'en';
      link.href = `${siteUrl}${alternate.path}`;
      link.dataset.routeAlternate = 'true';
      document.head.appendChild(link);
    });

    const jsonLd = document.getElementById('route-jsonld');
    if (jsonLd) {
      jsonLd.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': meta.kind === 'work' ? 'CreativeWork' : meta.kind === 'about' ? 'Person' : 'WebSite',
        name: meta.title,
        description: meta.description,
        url: canonical,
      });
    }
  }, [route]);

  return null;
}
