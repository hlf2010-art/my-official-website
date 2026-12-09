import { createContext, useContext } from 'react';
import * as zh from './config';

export type Lang = 'zh' | 'en';
export type Configs = typeof zh;

export interface LangContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
}

export const LangContext = createContext<LangContextValue>({
  lang: 'zh',
  setLang: () => {},
});

export function useLang(): LangContextValue {
  return useContext(LangContext);
}

/* The English copy ships as its own chunk, so a Chinese visitor never
   downloads it. main.tsx waits for it before the first render of an /en
   route, and LangProvider loads it before switching to English, so
   useConfigs never has to fall back mid-page. */
let en: Configs | null = null;
let enRequest: Promise<Configs> | null = null;

export function loadEnglish(): Promise<Configs> {
  if (en) return Promise.resolve(en);
  enRequest ??= import('./config.en').then(
    (mod) => (en = mod),
    (error) => {
      enRequest = null;
      throw error;
    },
  );
  return enRequest;
}

export function englishReady(): boolean {
  return en !== null;
}

export function useConfigs(): Configs {
  const { lang } = useLang();
  return lang === 'en' && en ? en : zh;
}
