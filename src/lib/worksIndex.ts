/* The works index is lazy and mounts only after the foyer, so a click on
 * "作品" during a first visit can fire before its listener exists. Every
 * caller opens it through here: a request made before the index has
 * mounted is kept and honoured when it mounts. */
export const worksIndexStore = { mounted: false, pending: false };

export function openWorksIndex() {
  if (!worksIndexStore.mounted) worksIndexStore.pending = true;
  window.dispatchEvent(new CustomEvent('linfeng-open-works-index'));
}
