import routeManifest from '../content/route-manifest.json';

export type Locale = 'zh' | 'en';
export type RouteKind = 'home' | 'about' | 'philosophy' | 'work' | 'tokens' | 'not-found';

export interface PortfolioRoute {
  kind: RouteKind;
  locale: Locale;
  projectId?: string;
}

export interface RouteMeta {
  path: string;
  locale: Locale;
  kind: Exclude<RouteKind, 'tokens' | 'not-found'>;
  projectId?: string;
  title: string;
  description: string;
}

const routes = routeManifest.routes as RouteMeta[];
export const siteUrl = routeManifest.siteUrl.replace(/\/$/, '');
export const ROUTE_CHANGE_EVENT = 'linfeng-route-change';

function normalizePathname(pathname: string) {
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed || '/';
}

export function pathForRoute(route: PortfolioRoute) {
  if (route.kind === 'home') return `/${route.locale}`;
  if (route.kind === 'about') return `/${route.locale}/about`;
  if (route.kind === 'philosophy') return `/${route.locale}/philosophy`;
  if (route.kind === 'work' && route.projectId) return `/${route.locale}/work/${route.projectId}`;
  if (route.kind === 'tokens') return '/tokens';
  return `/${route.locale}`;
}

/* The static preview build keeps the route in memory: it may be served from
   any path, so it never reads or writes the address bar. */
const STATIC_PREVIEW = import.meta.env.VITE_STATIC_PREVIEW === '1';
let previewPath = '/zh';

export function routeFromLocation(location = window.location): PortfolioRoute {
  const pathname = STATIC_PREVIEW ? previewPath : normalizePathname(location.pathname);
  if (pathname === '/') return { kind: 'home', locale: 'zh' };
  if (pathname === '/tokens') return { kind: 'tokens', locale: 'zh' };

  const parts = pathname.split('/').filter(Boolean);
  const locale: Locale = parts[0] === 'en' ? 'en' : 'zh';
  if (parts.length === 1 && (parts[0] === 'zh' || parts[0] === 'en')) return { kind: 'home', locale };
  if (parts.length === 2 && parts[1] === 'about') return { kind: 'about', locale };
  if (parts.length === 2 && parts[1] === 'philosophy') return { kind: 'philosophy', locale };
  if (parts.length === 3 && parts[1] === 'work') {
    const projectId = parts[2];
    if (routes.some((route) => route.locale === locale && route.projectId === projectId)) {
      return { kind: 'work', locale, projectId };
    }
  }
  return { kind: 'not-found', locale };
}

export function routeMetaFor(route: PortfolioRoute): RouteMeta | undefined {
  return routes.find(
    (entry) =>
      entry.locale === route.locale &&
      entry.kind === route.kind &&
      (entry.projectId ?? undefined) === (route.projectId ?? undefined)
  );
}

export function alternateRoutesFor(route: PortfolioRoute) {
  if (route.kind === 'tokens' || route.kind === 'not-found') return [];
  return routes.filter(
    (entry) => entry.kind === route.kind && (entry.projectId ?? undefined) === (route.projectId ?? undefined)
  );
}

export function routeForLocale(route: PortfolioRoute, locale: Locale): PortfolioRoute {
  return { ...route, locale };
}

export function navigateTo(route: PortfolioRoute, options: { replace?: boolean; hash?: string } = {}) {
  const url = `${pathForRoute(route)}${options.hash ?? ''}`;
  if (STATIC_PREVIEW) {
    previewPath = pathForRoute(route);
    window.dispatchEvent(new CustomEvent(ROUTE_CHANGE_EVENT));
    return;
  }
  const state = { ...(window.history.state ?? {}), portfolioRoute: true };
  if (options.replace) window.history.replaceState(state, '', url);
  else window.history.pushState(state, '', url);
  window.dispatchEvent(new CustomEvent(ROUTE_CHANGE_EVENT));
}
