import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import * as zh from './config';
import * as en from './config.en';
import { LangContext } from './i18n-hooks';
import type { Lang } from './i18n-hooks';

export type { Lang } from './i18n-hooks';

const STORAGE_KEY = 'site-lang';

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'zh';
    } catch {
      return 'zh';
    }
  });

  const setLang = (l: Lang) => {
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* private mode */
    }
    setLangState(l);
  };

  useEffect(() => {
    const cfg = lang === 'en' ? en.siteConfig : zh.siteConfig;
    document.title = cfg.siteTitle;
    document.documentElement.lang = cfg.language;
    let meta = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = cfg.siteDescription;
  }, [lang]);

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}
