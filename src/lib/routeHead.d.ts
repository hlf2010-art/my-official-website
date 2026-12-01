export interface HeadRoute {
  path: string;
  locale: string;
  kind: string;
  projectId?: string;
  title: string;
  description: string;
}

export interface HeadManifest {
  siteUrl: string;
  person: Record<string, unknown> & { zh: { siteName: string }; en?: { siteName: string } };
  routes: HeadRoute[];
}

export function siteUrlOf(manifest: HeadManifest): string;
export function htmlLang(locale: string): string;
export function ogLocale(locale: string): string;
export function siteNameFor(manifest: HeadManifest, locale: string): string;
export function canonicalFor(manifest: HeadManifest, route: HeadRoute): string;
export function alternatesFor(manifest: HeadManifest, route: HeadRoute): { hreflang: string; href: string }[];
export function jsonLdFor(manifest: HeadManifest, route: HeadRoute): Record<string, unknown>;
export function jsonLdText(manifest: HeadManifest, route: HeadRoute): string;
export function applyRouteHead(html: string, manifest: HeadManifest, route: HeadRoute): string;
