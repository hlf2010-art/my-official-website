import type Lenis from 'lenis';

/* Shared handle so overlays (chat widget, menus) can pause page scroll. */
export const lenisStore: { current: Lenis | null } = { current: null };
