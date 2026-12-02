/**
 * Public assets must resolve from the site root. Relative URLs work at `/`,
 * but become `/zh/images/...` or `/en/images/...` on localized routes.
 */
const STATIC_PREVIEW = import.meta.env.VITE_STATIC_PREVIEW === '1';

export function publicAsset(path: string): string {
  if (!path || /^(?:[a-z][a-z\d+.-]*:|#|\/\/)/i.test(path)) return path;
  /* A static preview build is served from an unknown sub-path, so it keeps
     asset URLs relative to the page instead of the site root. */
  if (STATIC_PREVIEW) return path.startsWith('/') ? `.${path}` : `./${path}`;
  if (path.startsWith('/')) return path;
  return `/${path}`;
}
