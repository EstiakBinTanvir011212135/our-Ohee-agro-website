import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LANGUAGE, translations } from './translations';

const STORAGE_KEY = 'ohee_agro_language';

const LanguageContext = createContext(null);

function getInitialLanguage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'bn' || saved === 'en') {
        return saved;
      }
    }
  } catch {
    // Storage access may be restricted in sandboxed environments; fall back to default.
  }
  return DEFAULT_LANGUAGE;
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(getInitialLanguage);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, language);
      }
    } catch {
      // Ignore storage persistence failures.
    }
  }, [language]);

  const setLanguage = (nextLang) => {
    if (nextLang === 'bn' || nextLang === 'en') {
      setLanguageState(nextLang);
    }
  };

  const toggleLanguage = () => {
    setLanguageState((prev) => (prev === 'bn' ? 'en' : 'bn'));
  };

  const value = useMemo(() => {
    const t = translations[language] || translations[DEFAULT_LANGUAGE];
    return {
      language,
      isBangla: language === 'bn',
      setLanguage,
      toggleLanguage,
      t,
    };
  }, [language]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

/**
 * @returns {{
 *   language: 'bn' | 'en',
 *   isBangla: boolean,
 *   setLanguage: (nextLang: 'bn' | 'en') => void,
 *   toggleLanguage: () => void,
 *   t: typeof translations.bn
 * }}
 */
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
