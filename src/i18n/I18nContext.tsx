import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  fetchTipsFa,
  loadCachedTipsFa,
  loadNativeOfflineTipsFa,
  lookupPersianTip,
  type TipsTranslationMap,
} from '../services/tipsService';
import { isNativeApp } from '../services/native';
import {
  TRANSLATIONS,
  translateBuildSummary,
  type Language,
  type Translations,
} from './translations';

const LANG_STORAGE_KEY = 'stash:v1:lang';

function readStoredLanguage(): Language {
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (raw === 'fa' || raw === 'en') return raw;
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

interface I18nContextValue {
  lang: Language;
  isFa: boolean;
  dir: 'ltr' | 'rtl';
  t: Translations;
  setLang: (next: Language) => void;
  toggleLang: () => void;
  translateTip: (englishTip?: string) => string | undefined;
  translateSummary: (summary: string) => string;
  refreshTipsFa: (forceNetwork?: boolean) => Promise<void>;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => readStoredLanguage());
  const [tipsFa, setTipsFa] = useState<TipsTranslationMap>(() => loadCachedTipsFa());

  useEffect(() => {
    const dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang]);

  const refreshTipsFa = useCallback(async (forceNetwork = false) => {
    const loaded = await fetchTipsFa(forceNetwork);
    if (Object.keys(loaded).length > 0) {
      setTipsFa(loaded);
    }
  }, []);

  // Load/prefetch Persian tips dictionary silently in background so switching to Persian works 100% offline
  useEffect(() => {
    let cancelled = false;
    if (isNativeApp()) {
      void loadNativeOfflineTipsFa().then((offline) => {
        if (!cancelled && Object.keys(offline).length > 0) {
          setTipsFa((prev) => (Object.keys(prev).length > 0 ? prev : offline));
        }
      });
    }
    void refreshTipsFa(false);
    return () => {
      cancelled = true;
    };
  }, [refreshTipsFa]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'fa' : 'en');
  }, [lang, setLang]);

  const translateTip = useCallback(
    (englishTip?: string) => {
      if (!englishTip) return undefined;
      if (lang !== 'fa') return englishTip;
      return lookupPersianTip(englishTip, tipsFa);
    },
    [lang, tipsFa],
  );

  const translateSummary = useCallback(
    (summary: string) => translateBuildSummary(summary, lang),
    [lang],
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      isFa: lang === 'fa',
      dir: lang === 'fa' ? 'rtl' : 'ltr',
      t: TRANSLATIONS[lang],
      setLang,
      toggleLang,
      translateTip,
      translateSummary,
      refreshTipsFa,
    }),
    [lang, setLang, toggleLang, translateTip, translateSummary, refreshTipsFa],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
