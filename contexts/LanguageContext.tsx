
import React, { createContext, useState, useCallback, ReactNode, useEffect } from 'react';
import { Language } from '../types';

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string, substitutions?: Record<string, string | number>) => string;
  loadingTranslations: boolean;
  translationError: string | null;
}

export const LanguageContext = createContext<LanguageContextType>({} as LanguageContextType);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const storedLang = localStorage.getItem('narrateVerseLanguage') as Language | null;
      return storedLang || 'en';
    } catch (e) {
      console.warn("Failed to access localStorage for language preference, defaulting to 'en'. Error:", e);
      return 'en';
    }
  });
  const [translations, setTranslations] = useState<Record<string, any>>({});
  const [loadingTranslations, setLoadingTranslations] = useState<boolean>(false);
  const [translationError, setTranslationError] = useState<string | null>(null);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem('narrateVerseLanguage', lang);
    } catch (e) {
      console.warn(`Failed to set localStorage for language preference '${lang}'. The application will continue with the language set in memory for this session. Error:`, e);
    }
  }, []);

  useEffect(() => {
    const fetchTranslations = async () => {
      setLoadingTranslations(true);
      setTranslationError(null);
      try {
        const response = await fetch(`/locales/${language}.json`);
        if (!response.ok) {
          throw new Error(`Failed to load translations for ${language}: ${response.statusText}`);
        }
        const data = await response.json();
        setTranslations(data);
      } catch (error: any) {
        console.error("Error fetching translations:", error);
        setTranslationError(error.message || `Could not load translations for ${language}.`);
        // Fallback to English if current language fails, unless it's already English failing
        if (language !== 'en') {
            console.warn("Falling back to English translations.");
            try {
                const enResponse = await fetch(`/locales/en.json`);
                if (enResponse.ok) {
                    setTranslations(await enResponse.json());
                } else {
                     setTranslationError(`Failed to load translations for ${language} and fallback English.`);
                }
            } catch (enError: any) {
                setTranslationError(`Failed to load translations for ${language} and fallback English: ${enError.message}`);
            }
        }
      } finally {
        setLoadingTranslations(false);
      }
    };

    fetchTranslations();
  }, [language]);

  const t = useCallback((key: string, substitutions?: Record<string, string | number>): string => {
    const keys = key.split('.');
    let text: any = translations;
    for (const k of keys) {
      if (text && typeof text === 'object' && k in text) {
        text = text[k];
      } else {
        // console.warn(`Translation key "${key}" not found for language "${language}".`);
        return key; // Fallback to key
      }
    }

    if (typeof text === 'string') {
      if (substitutions) {
        return Object.entries(substitutions).reduce((acc, [subKey, subValue]) => {
          return acc.replace(new RegExp(`{{${subKey}}}`, 'g'), String(subValue));
        }, text);
      }
      return text;
    }
    // console.warn(`Translation key "${key}" did not resolve to a string for language "${language}". Resolved to: `, text);
    return key; // Fallback to key if resolved value is not a string
  }, [translations, language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, loadingTranslations, translationError }}>
      {children}
    </LanguageContext.Provider>
  );
};
