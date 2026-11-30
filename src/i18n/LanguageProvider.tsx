import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { isLanguage, LANGUAGE_STORAGE_KEY, resolveLanguage } from './language';
import type { Language } from './language';
import { koreanMessages } from './ko';
import { localizedContent } from './content';

function savedLanguage() {
  try {
    return localStorage.getItem(LANGUAGE_STORAGE_KEY);
  } catch {
    return null;
  }
}
function urlLanguage() {
  return new URLSearchParams(location.search).get('lang');
}
function initialLanguage() {
  return resolveLanguage({
    urlLanguage: urlLanguage(),
    storedLanguage: savedLanguage(),
    browserLanguage: navigator.language,
  });
}

type TranslationValues = Record<string, string | number>;
const LanguageContext = createContext<{
  language: Language;
  setLanguage: (language: Language) => void;
  t: (text: string, values?: TranslationValues) => string;
  content: ReturnType<typeof localizedContent>;
} | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, updateLanguage] = useState<Language>(initialLanguage);
  const manuallyChosen = useRef(isLanguage(urlLanguage()) || isLanguage(savedLanguage()));
  const setLanguage = useCallback((next: Language) => {
    manuallyChosen.current = true;
    updateLanguage(next);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      /* Private browsing may disable storage. */
    }
    const url = new URL(location.href);
    url.searchParams.set('lang', next);
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  }, []);

  useEffect(() => {
    if (manuallyChosen.current) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 1500);
    let active = true;
    fetch('/api/locale', { signal: controller.signal, cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: unknown) => {
        if (!active || manuallyChosen.current || !data || typeof data !== 'object') return;
        const country = 'country' in data && typeof data.country === 'string' ? data.country : null;
        updateLanguage(resolveLanguage({ country, browserLanguage: navigator.language }));
      })
      .catch(() => {
        /* Browser-language fallback is already displayed. */
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, []);

  useEffect(() => {
    const pop = () => {
      const explicit = urlLanguage();
      if (isLanguage(explicit)) {
        manuallyChosen.current = true;
        updateLanguage(explicit);
      }
    };
    addEventListener('popstate', pop);
    return () => removeEventListener('popstate', pop);
  }, []);

  const t = useCallback(
    (text: string, values?: TranslationValues) => {
      const translated =
        language === 'ko' && Object.hasOwn(koreanMessages, text) ? koreanMessages[text] : text;
      return translated.replace(/\{(\w+)\}/g, (placeholder, key: string) =>
        String(values?.[key] ?? placeholder),
      );
    },
    [language],
  );

  useEffect(() => {
    document.documentElement.lang = language;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        t(
          'Explore the cyberpunk district of Emil Nigay, a frontend developer in Seoul building thoughtful digital experiences with React, Next.js, and TypeScript.',
        ),
      );
    document
      .querySelector('meta[property="og:description"]')
      ?.setAttribute(
        'content',
        t(
          'Frontend craft, full-stack curiosity. Explore projects in education, cybersecurity, and commerce.',
        ),
      );
  }, [language, t]);

  const content = useMemo(() => localizedContent(language), [language]);
  const value = useMemo(
    () => ({ language, setLanguage, t, content }),
    [language, setLanguage, t, content],
  );
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error('useLanguage must be used within LanguageProvider');
  return value;
}
