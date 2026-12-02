/* Head metadata shared by the build (index.html), the prerender script and the
   client-side RouteMeta, so every path emits the same canonical, hreflang,
   Open Graph locale and structured data. Plain JS so Node can import it too.
   Every function takes the route manifest (src/content/route-manifest.json). */

export function siteUrlOf(manifest) {
  return manifest.siteUrl.replace(/\/$/, '');
}

export function htmlLang(locale) {
  return locale === 'en' ? 'en' : 'zh-CN';
}

export function ogLocale(locale) {
  return locale === 'en' ? 'en_US' : 'zh_CN';
}

export function canonicalFor(manifest, route) {
  return `${siteUrlOf(manifest)}${route.path}`;
}

/* The same page in each language, plus x-default. The site root serves the
   Chinese home page, so the Chinese version is the default. */
export function alternatesFor(manifest, route) {
  const siteUrl = siteUrlOf(manifest);
  const related = manifest.routes.filter(
    (entry) => entry.kind === route.kind && (entry.projectId || null) === (route.projectId || null),
  );
  const links = related.map((entry) => ({ hreflang: htmlLang(entry.locale), href: `${siteUrl}${entry.path}` }));
  const fallback = related.find((entry) => entry.locale === 'zh') ?? related[0];
  if (fallback) links.push({ hreflang: 'x-default', href: `${siteUrl}${fallback.path}` });
  return links;
}

export function siteNameFor(manifest, locale) {
  return (manifest.person[locale] ?? manifest.person.zh).siteName;
}

function personNode(manifest, locale) {
  const siteUrl = siteUrlOf(manifest);
  const person = manifest.person;
  const local = person[locale] ?? person.zh;
  return {
    '@type': 'Person',
    '@id': `${siteUrl}/#person`,
    name: local.name,
    alternateName: person.alternateName.filter((name) => name !== local.name),
    jobTitle: local.jobTitle,
    description: local.description,
    worksFor: person.worksFor,
    alumniOf: person.alumniOf,
    knowsAbout: local.knowsAbout,
    homeLocation: person.homeLocation,
    url: `${siteUrl}/${locale}`,
    image: `${siteUrl}${person.image}`,
    sameAs: person.sameAs,
  };
}

export function jsonLdFor(manifest, route) {
  const siteUrl = siteUrlOf(manifest);
  const url = canonicalFor(manifest, route);
  const inLanguage = htmlLang(route.locale);
  const person = personNode(manifest, route.locale);
  const personRef = { '@id': person['@id'] };
  const website = {
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    name: siteNameFor(manifest, route.locale),
    url: `${siteUrl}/${route.locale}`,
    inLanguage,
    author: personRef,
    publisher: personRef,
  };
  let page;
  if (route.kind === 'work') {
    page = {
      '@type': 'CreativeWork',
      '@id': `${url}#work`,
      name: route.title.split('｜')[0],
      description: route.description,
      url,
      inLanguage,
      author: personRef,
      isPartOf: { '@id': website['@id'] },
    };
  } else {
    page = {
      '@type': route.kind === 'about' ? 'ProfilePage' : 'WebPage',
      '@id': `${url}#page`,
      name: route.title,
      description: route.description,
      url,
      inLanguage,
      isPartOf: { '@id': website['@id'] },
      ...(route.kind === 'about' ? { mainEntity: personRef } : { about: personRef }),
    };
  }
  return { '@context': 'https://schema.org', '@graph': [person, website, page] };
}

function escapeAttr(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

/* JSON inside <script> must not be able to close the tag. */
export function jsonLdText(manifest, route) {
  return JSON.stringify(jsonLdFor(manifest, route)).replaceAll('<', '\\u003c');
}

/* Rewrites the head of the built index.html for one route. The template must
   carry the tags below (index.html in the repo root does). */
export function applyRouteHead(html, manifest, route) {
  const canonical = canonicalFor(manifest, route);
  const alternates = alternatesFor(manifest, route)
    .map((link) => `<link rel="alternate" hreflang="${link.hreflang}" href="${link.href}" data-route-alternate="true" />`)
    .join('\n    ');
  const otherLocale = route.locale === 'en' ? 'zh' : 'en';
  return html
    .replace(/<html lang="[^"]+">/, `<html lang="${htmlLang(route.locale)}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeAttr(route.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${escapeAttr(route.description)}" />`)
    .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${escapeAttr(route.title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${escapeAttr(route.description)}" />`)
    .replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${canonical}" />`)
    .replace(/<meta property="og:site_name" content="[^"]*" \/>/, `<meta property="og:site_name" content="${escapeAttr(siteNameFor(manifest, route.locale))}" />`)
    .replace(/<meta property="og:locale" content="[^"]*" \/>/, `<meta property="og:locale" content="${ogLocale(route.locale)}" />`)
    .replace(/<meta property="og:locale:alternate" content="[^"]*" \/>/, `<meta property="og:locale:alternate" content="${ogLocale(otherLocale)}" />`)
    .replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${canonical}" />`)
    .replace(/<!-- route-alternates -->[\s\S]*?<!-- \/route-alternates -->/, `<!-- route-alternates -->\n    ${alternates}\n    <!-- /route-alternates -->`)
    .replace(
      /<script id="route-jsonld" type="application\/ld\+json">[^<]*<\/script>/,
      `<script id="route-jsonld" type="application/ld+json">${jsonLdText(manifest, route)}</script>`,
    );
}
