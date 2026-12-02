/* The ⌘K command palette is driven by one window event, so any button on the
 * page can open it without importing the component. */
export const OPEN_PALETTE_EVENT = 'linfeng-open-palette';

export function openPalette() {
  window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
}

export function isApplePlatform() {
  if (typeof navigator === 'undefined') return true;
  const p = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform || navigator.platform || navigator.userAgent;
  return /mac|iphone|ipad|ipod/i.test(p);
}

/* The key cap shown beside every palette trigger: ⌘K on Apple, Ctrl K elsewhere. */
export function paletteKeyLabel() {
  return isApplePlatform() ? '⌘K' : 'Ctrl K';
}
