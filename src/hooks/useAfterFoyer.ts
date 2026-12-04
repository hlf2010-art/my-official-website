import { useEffect, useState } from 'react';
import { lenisStore } from '../lib/lenis';

const WORK_HASH = new Set(['#sympo', '#gallery', '#archive', '#method', '#footer']);

function alreadyPastFoyer() {
  if (typeof window === 'undefined') return false;
  if (WORK_HASH.has(window.location.hash)) return true;
  return window.scrollY >= 48;
}

/**
 * False while the visitor is still on the foyer. Used to keep the work
 * chapter, chat, and other below-fold modules off the first paint.
 */
export function useAfterFoyer(immediate = false) {
  const [ready, setReady] = useState(() => immediate || alreadyPastFoyer());

  useEffect(() => {
    if (ready) return;
    const y = () => Math.max(window.scrollY, lenisStore.current?.scroll ?? 0);
    const go = () => {
      setReady(true);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointerdown', go);
      window.removeEventListener('keydown', go);
      window.removeEventListener('linfeng-scroll-section', go);
      lenisStore.current?.off('scroll', onScroll);
    };
    const onScroll = () => {
      if (y() < 48) return;
      go();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointerdown', go);
    window.addEventListener('keydown', go);
    window.addEventListener('linfeng-scroll-section', go);
    const t = window.setTimeout(() => lenisStore.current?.on('scroll', onScroll), 0);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointerdown', go);
      window.removeEventListener('keydown', go);
      window.removeEventListener('linfeng-scroll-section', go);
      lenisStore.current?.off('scroll', onScroll);
    };
  }, [ready]);

  return ready;
}
