import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  fetchTipsFa,
  getWebCachedTipsFa,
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

export const LANGUAGE_OPTIONS: ReadonlyArray<{
  id: Language;
  short: string;
  nativeName: string;
}> = [
  { id: 'en', short: 'EN', nativeName: 'English' },
  { id: 'ru', short: 'RU', nativeName: 'Русский' },
  { id: 'fa', short: 'فا', nativeName: 'فارسی' },
];

function readStoredLanguage(): Language {
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (raw === 'fa' || raw === 'en' || raw === 'ru') return raw;
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

interface I18nContextValue {
  lang: Language;
  isFa: boolean;
  isRu: boolean;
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
  const [tipsFa, setTipsFa] = useState<TipsTranslationMap>({});
  const tipsLoadedRef = useRef(false);
  const langRef = useRef(lang);
  langRef.current = lang;

  useEffect(() => {
    const dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang]);

  const refreshTipsFa = useCallback(async (forceNetwork = false) => {
    if (langRef.current !== 'fa') return;
    const loaded = await fetchTipsFa(forceNetwork);
    if (Object.keys(loaded).length > 0) {
      tipsLoadedRef.current = true;
      setTipsFa(loaded);
    }
  }, []);

  // Conditional loading: only fetch & parse the ~900KB Persian tips dictionary when Persian is active
  useEffect(() => {
    if (lang !== 'fa' || tipsLoadedRef.current) return;
    let cancelled = false;
    let remoteResolved = false;

    const offlineLoader = isNativeApp()
      ? loadNativeOfflineTipsFa()
      : getWebCachedTipsFa();

    void offlineLoader.then((offline) => {
      if (!cancelled && !remoteResolved && Object.keys(offline).length > 0) {
        tipsLoadedRef.current = true;
        setTipsFa((prev) => (Object.keys(prev).length > 0 ? prev : offline));
      }
    });

    const isOfflineNow =
      typeof navigator !== 'undefined' && navigator.onLine === false;
    if (!isOfflineNow) {
      void fetchTipsFa(false).then((loaded) => {
        if (!cancelled && Object.keys(loaded).length > 0) {
          remoteResolved = true;
          tipsLoadedRef.current = true;
          setTipsFa(loaded);
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: Language = prev === 'en' ? 'ru' : prev === 'ru' ? 'fa' : 'en';
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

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
      isRu: lang === 'ru',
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
