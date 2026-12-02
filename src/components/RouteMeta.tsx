import { useEffect } from 'react';
import routeManifest from '../content/route-manifest.json';
import { alternatesFor, canonicalFor, htmlLang, jsonLdText, ogLocale, siteNameFor } from '../lib/routeHead.js';
import type { HeadManifest } from '../lib/routeHead.js';
import { routeMetaFor } from '../lib/routes';
import type { PortfolioRoute } from '../lib/routes';

const manifest = routeManifest as unknown as HeadManifest;

function setMeta(selector: string, content: string) {
  const element = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (element) element.content = content;
}

/* Keeps the head in step with client-side navigation. The prerendered HTML
   already carries the same tags (src/lib/routeHead.js builds both). */
export default function RouteMeta({ route }: { route: PortfolioRoute }) {
  useEffect(() => {
    const meta = routeMetaFor(route);
    if (!meta) return;
    const canonical = canonicalFor(manifest, meta);
    document.title = meta.title;
    document.documentElement.lang = htmlLang(meta.locale);
    setMeta('meta[name="description"]', meta.description);
    setMeta('meta[property="og:title"]', meta.title);
    setMeta('meta[property="og:description"]', meta.description);
    setMeta('meta[property="og:url"]', canonical);
    setMeta('meta[property="og:site_name"]', siteNameFor(manifest, meta.locale));
    setMeta('meta[property="og:locale"]', ogLocale(meta.locale));
    setMeta('meta[property="og:locale:alternate"]', ogLocale(meta.locale === 'en' ? 'zh' : 'en'));

    const canonicalLink = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (canonicalLink) canonicalLink.href = canonical;

    document.head.querySelectorAll('link[data-route-alternate="true"]').forEach((element) => element.remove());
    alternatesFor(manifest, meta).forEach((alternate) => {
      const link = document.createElement('link');
      link.rel = 'alternate';
      link.hreflang = alternate.hreflang;
      link.href = alternate.href;
      link.dataset.routeAlternate = 'true';
      document.head.appendChild(link);
    });

    const jsonLd = document.getElementById('route-jsonld');
    if (jsonLd) jsonLd.textContent = jsonLdText(manifest, meta);
  }, [route]);

  return null;
}
