import { createContext, useContext } from 'react';
import * as zh from './config';
import * as en from './config.en';

export type Lang = 'zh' | 'en';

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

export function useConfigs(): typeof zh {
  const { lang } = useLang();
  return lang === 'en' ? en : zh;
}
