/* Prototype A/B store for the WebGL background: white smoke vs. ocean current.
 * TEMPORARY — remove once a direction is chosen.
 * Mode persists in localStorage; ?bg=smoke|current overrides (and persists),
 * which also enables deterministic screenshots for review. */
import { useSyncExternalStore } from 'react';

export type BackgroundMode = 'smoke' | 'current';

const KEY = 'lf-bg-proto';
const listeners = new Set<() => void>();

function readInitial(): BackgroundMode {
  if (typeof window === 'undefined') return 'smoke';
  const q = new URLSearchParams(window.location.search).get('bg');
  if (q === 'current' || q === 'smoke') {
    window.localStorage.setItem(KEY, q);
    return q;
  }
  const saved = window.localStorage.getItem(KEY);
  return saved === 'current' ? 'current' : 'smoke';
}

let mode: BackgroundMode = readInitial();

export function getBackgroundMode(): BackgroundMode {
  return mode;
}

export function setBackgroundMode(next: BackgroundMode) {
  if (next === mode) return;
  mode = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    /* private mode — non-persistent toggle is fine */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useBackgroundMode(): BackgroundMode {
  return useSyncExternalStore(subscribe, getBackgroundMode, () => 'smoke');
}
