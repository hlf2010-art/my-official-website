/* The fragment of the current URL as an element id. A malformed escape
 * (e.g. #%E0%A4%A from a truncated link) makes decodeURIComponent throw,
 * which would take the whole page down; fall back to the raw text. */
export function readHashId(hash = typeof window === 'undefined' ? '' : window.location.hash) {
  const raw = hash.replace(/^#/, '');
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
