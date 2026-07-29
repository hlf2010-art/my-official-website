import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import * as zh from './config';
import * as en from './config.en';
import { LangContext } from './i18n-hooks';
import type { Lang } from './i18n-hooks';
import { navigateTo, ROUTE_CHANGE_EVENT, routeForLocale, routeFromLocation } from './lib/routes';

export type { Lang } from './i18n-hooks';

const STORAGE_KEY = 'site-lang';

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    if (typeof window !== 'undefined') return routeFromLocation().locale;
    try {
      return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'zh';
    } catch {
      return 'zh';
    }
  });

  const setLang = (l: Lang) => {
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
    document.documentElement.lang = lang === 'en' ? en.siteConfig.language : zh.siteConfig.language;
  }, [lang]);

  useEffect(() => {
    const syncLanguageFromRoute = () => setLangState(routeFromLocation().locale);
    window.addEventListener('popstate', syncLanguageFromRoute);
    window.addEventListener(ROUTE_CHANGE_EVENT, syncLanguageFromRoute);
    return () => {
      window.removeEventListener('popstate', syncLanguageFromRoute);
      window.removeEventListener(ROUTE_CHANGE_EVENT, syncLanguageFromRoute);
    };
  }, []);

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}
