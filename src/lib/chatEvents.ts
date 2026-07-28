/* Custom events used to drive the chat widget and cross-section navigation
 * from outside the ChatWidget component tree. Kept in a plain module so
 * ChatWidget.tsx stays a component-only export (fast-refresh friendly). */

export const OPEN_PROJECT_EVENT = 'linfeng-open-project';
export const SCROLL_SECTION_EVENT = 'linfeng-scroll-section';
export const OPEN_EVENT = 'open-linfeng-chat';

export function openProjectById(id: string) {
  window.dispatchEvent(new CustomEvent(OPEN_PROJECT_EVENT, { detail: id }));
}

export function openLinfengChat() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}
