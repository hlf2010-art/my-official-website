import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import * as zh from './config';
import { englishReady, LangContext, loadEnglish } from './i18n-hooks';
import type { Lang } from './i18n-hooks';
import { navigateTo, ROUTE_CHANGE_EVENT, routeForLocale, routeFromLocation } from './lib/routes';

export type { Lang } from './i18n-hooks';

const STORAGE_KEY = 'site-lang';
const LANG_OUT_MS = 200;
const LANG_IN_MS = 560;

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    if (typeof window !== 'undefined') return routeFromLocation().locale;
    try {
      return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'zh';
    } catch {
      return 'zh';
    }
  });

  /* Switching language: the page content dims and softens for a moment,
   * the words change while nothing is legible, then it settles back. The
   * nav stays put, so the pill's thumb slides on its own. */
  const setLang = (l: Lang) => {
    /* Fetch the English copy first; the switch itself then runs as before. */
    if (l === 'en' && !englishReady()) {
      loadEnglish().then(() => setLang('en'), () => {});
      return;
    }
    const root = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || l === lang || root.classList.contains('is-lang-out')) {
      applyLang(l);
      return;
    }
    root.classList.remove('is-lang-in');
    root.classList.add('is-lang-out');
    window.setTimeout(() => {
      applyLang(l);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          root.classList.remove('is-lang-out');
          root.classList.add('is-lang-in');
          window.setTimeout(() => root.classList.remove('is-lang-in'), LANG_IN_MS);
        }),
      );
    }, LANG_OUT_MS);
  };

  const applyLang = (l: Lang) => {
    const current = routeFromLocation();
    const route = current.kind === 'tokens' || current.kind === 'not-found' ? { kind: 'home' as const, locale: l } : routeForLocale(current, l);
    navigateTo(route, { replace: current.locale === l, hash: window.location.hash });
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* private mode */
    }
    setLangState(l);
  };

  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : zh.siteConfig.language;
  }, [lang]);

  useEffect(() => {
    const syncLanguageFromRoute = () => {
      const locale = routeFromLocation().locale;
      if (locale === 'en' && !englishReady()) {
        loadEnglish().then(() => setLangState(routeFromLocation().locale), () => {});
        return;
      }
      setLangState(locale);
    };
    window.addEventListener('popstate', syncLanguageFromRoute);
    window.addEventListener(ROUTE_CHANGE_EVENT, syncLanguageFromRoute);
    return () => {
      window.removeEventListener('popstate', syncLanguageFromRoute);
      window.removeEventListener(ROUTE_CHANGE_EVENT, syncLanguageFromRoute);
    };
  }, []);

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}
