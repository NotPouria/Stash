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
  getNativeAppIcon,
  setNativeAppIcon,
  syncNativeSystemBars,
} from '../services/nativeBridge';

export type ThemeId = 'crimson' | 'void' | 'stealth' | 'frost' | 'arcane';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  shortName: string;
  taglineEn: string;
  taglineRu: string;
  taglineFa: string;
  isLight: boolean;
  themeColor: string;
  swatches: [string, string, string];
}

export const THEME_STORAGE_KEY = 'stash_theme_v1';
export const APP_ICON_STORAGE_KEY = 'stash_app_icon_v1';
export const DEFAULT_THEME: ThemeId = 'crimson';

export const THEMES: ThemeMeta[] = [
  {
    id: 'crimson',
    name: 'Crimson Aegis',
    shortName: 'Crimson',
    taglineEn: 'Volcanic obsidian & Dota crimson',
    taglineRu: 'Вулканический обсидиан и алый Dota',
    taglineFa: 'تیره آتشفشانی با قرمز دوتا',
    isLight: false,
    themeColor: '#090607',
    swatches: ['#090607', '#1C1316', '#EF4444'],
  },
  {
    id: 'void',
    name: 'Void Nebula',
    shortName: 'Void',
    taglineEn: 'Cosmic obsidian & amethyst violet',
    taglineRu: 'Космический обсидиан и аметист',
    taglineFa: 'بنفش کهکشانی و عمیق',
    isLight: false,
    themeColor: '#07050E',
    swatches: ['#07050E', '#1B1330', '#A855F7'],
  },
  {
    id: 'stealth',
    name: 'Stealth Mono',
    shortName: 'Stealth',
    taglineEn: 'Pure AMOLED black & crisp white',
    taglineRu: 'Чистый чёрный AMOLED и белый',
    taglineFa: 'مشکی خالص AMOLED و سفید شفاف',
    isLight: false,
    themeColor: '#000000',
    swatches: ['#000000', '#191B1F', '#FAFAFA'],
  },
  {
    id: 'frost',
    name: 'Frosthaven Light',
    shortName: 'Frost',
    taglineEn: 'Clean daylight slate & glacial blue',
    taglineRu: 'Светлая дневная тема и ледяной синий',
    taglineFa: 'تم روشن، خوانا و یخی',
    isLight: true,
    themeColor: '#EDF2F7',
    swatches: ['#EDF2F7', '#FFFFFF', '#0284C7'],
  },
  {
    id: 'arcane',
    name: 'Aghanim Arcane',
    shortName: 'Arcane',
    taglineEn: 'Midnight sapphire & Aghanim cyan',
    taglineRu: 'Полуночный сапфир и бирюза Аганима',
    taglineFa: 'آبی نیمه‌شب و فیروزه‌ای آگانیم',
    isLight: false,
    themeColor: '#050A14',
    swatches: ['#050A14', '#14223B', '#38BDF8'],
  },
];

export const THEME_BY_ID: Record<ThemeId, ThemeMeta> = THEMES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ThemeId, ThemeMeta>,
);

export function isValidThemeId(raw: unknown): raw is ThemeId {
  return (
    raw === 'crimson' ||
    raw === 'void' ||
    raw === 'stealth' ||
    raw === 'frost' ||
    raw === 'arcane'
  );
}

function readStoredTheme(): ThemeId {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isValidThemeId(stored)) return stored;
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_THEME;
}

function readStoredAppIcon(): ThemeId {
  try {
    const stored = window.localStorage.getItem(APP_ICON_STORAGE_KEY);
    if (isValidThemeId(stored)) return stored;
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_THEME;
}

function applyAppIconToDocument(iconId: ThemeId) {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (link) {
    link.href = `./icons/icon-${iconId}.svg`;
  }
}

function applyThemeToDocument(themeId: ThemeId) {
  const meta = THEME_BY_ID[themeId] ?? THEME_BY_ID[DEFAULT_THEME];
  const root = document.documentElement;
  root.dataset.theme = meta.id;
  root.classList.toggle('dark', !meta.isLight);
  root.style.colorScheme = meta.isLight ? 'light' : 'dark';

  const metaTag = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (metaTag) {
    metaTag.content = meta.themeColor;
  }

  void syncNativeSystemBars(meta.themeColor, meta.isLight);
}

interface ThemeContextValue {
  theme: ThemeId;
  themeMeta: ThemeMeta;
  isLight: boolean;
  appIcon: ThemeId;
  setTheme: (next: ThemeId) => void;
  setAppIcon: (next: ThemeId) => Promise<boolean>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(readStoredTheme);
  const [appIcon, setAppIconState] = useState<ThemeId>(readStoredAppIcon);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    applyAppIconToDocument(appIcon);
  }, [appIcon]);

  useEffect(() => {
    let active = true;
    void getNativeAppIcon().then((nativeIcon) => {
      if (active && nativeIcon && isValidThemeId(nativeIcon)) {
        setAppIconState(nativeIcon);
        try {
          window.localStorage.setItem(APP_ICON_STORAGE_KEY, nativeIcon);
        } catch {
          // Ignore storage write errors
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const setTheme = useCallback((next: ThemeId) => {
    setThemeState(next);
    applyThemeToDocument(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const setAppIcon = useCallback(async (next: ThemeId): Promise<boolean> => {
    setAppIconState(next);
    applyAppIconToDocument(next);
    try {
      window.localStorage.setItem(APP_ICON_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
    return setNativeAppIcon(next);
  }, []);

  const value = useMemo<ThemeContextValue>(() => {
    const themeMeta = THEME_BY_ID[theme] ?? THEME_BY_ID[DEFAULT_THEME];
    return {
      theme,
      themeMeta,
      isLight: themeMeta.isLight,
      appIcon,
      setTheme,
      setAppIcon,
    };
  }, [theme, appIcon, setTheme, setAppIcon]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
