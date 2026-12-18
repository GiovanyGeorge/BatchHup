import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Language, TextDirection } from '@/types/domain';
import { ar } from './ar';
import { en, type TranslationDictionary } from './en';

const STORAGE_KEY = 'batchhub.language';

interface LanguageContextValue {
  language: Language;
  dir: TextDirection;
  isRtl: boolean;
  t: TranslationDictionary;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return 'ar';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(readInitialLanguage);

  const dir: TextDirection = language === 'ar' ? 'rtl' : 'ltr';
  const isRtl = dir === 'rtl';

  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = dir;

    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage write errors
    }
  }, [language, dir]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      dir,
      isRtl,
      t: language === 'ar' ? ar : en,
      setLanguage: (next) => setLanguageState(next),
      toggleLanguage: () => setLanguageState((prev) => (prev === 'en' ? 'ar' : 'en')),
    }),
    [language, dir, isRtl],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
