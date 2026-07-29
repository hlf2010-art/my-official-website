/**
 * Public assets must resolve from the site root. Relative URLs work at `/`,
 * but become `/zh/images/...` or `/en/images/...` on localized routes.
 */
export function publicAsset(path: string): string {
  if (!path || path.startsWith('/') || /^(?:[a-z][a-z\d+.-]*:|#)/i.test(path)) return path;
  return `/${path}`;
}
