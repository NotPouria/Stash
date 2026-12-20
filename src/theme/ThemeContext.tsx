import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type ThemeId = 'crimson' | 'void' | 'stealth' | 'frost' | 'arcane';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  taglineEn: string;
  taglineFa: string;
  isLight: boolean;
  themeColor: string;
  swatches: [string, string, string];
}

export const THEME_STORAGE_KEY = 'stash_theme_v1';
export const DEFAULT_THEME: ThemeId = 'crimson';

export const THEMES: ThemeMeta[] = [
  {
    id: 'crimson',
    name: 'Crimson Aegis',
    taglineEn: 'Volcanic obsidian & Dota crimson',
    taglineFa: 'تیره آتشفشانی با قرمز دوتا',
    isLight: false,
    themeColor: '#090607',
    swatches: ['#090607', '#1C1316', '#EF4444'],
  },
  {
    id: 'void',
    name: 'Void Nebula',
    taglineEn: 'Cosmic obsidian & amethyst violet',
    taglineFa: 'بنفش کهکشانی و عمیق',
    isLight: false,
    themeColor: '#07050E',
    swatches: ['#07050E', '#1B1330', '#A855F7'],
  },
  {
    id: 'stealth',
    name: 'Stealth Mono',
    taglineEn: 'Pure AMOLED black & crisp white',
    taglineFa: 'مشکی خالص AMOLED و سفید شفاف',
    isLight: false,
    themeColor: '#000000',
    swatches: ['#000000', '#191B1F', '#FAFAFA'],
  },
  {
    id: 'frost',
    name: 'Frosthaven Light',
    taglineEn: 'Clean daylight slate & glacial blue',
    taglineFa: 'تم روشن، خوانا و یخی',
    isLight: true,
    themeColor: '#EDF2F7',
    swatches: ['#EDF2F7', '#FFFFFF', '#0284C7'],
  },
  {
    id: 'arcane',
    name: 'Aghanim Arcane',
    taglineEn: 'Midnight sapphire & Aghanim cyan',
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
}

interface ThemeContextValue {
  theme: ThemeId;
  themeMeta: ThemeMeta;
  isLight: boolean;
  setTheme: (next: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(readStoredTheme);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const setTheme = useCallback((next: ThemeId) => {
    setThemeState(next);
    applyThemeToDocument(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const value = useMemo<ThemeContextValue>(() => {
    const themeMeta = THEME_BY_ID[theme] ?? THEME_BY_ID[DEFAULT_THEME];
    return {
      theme,
      themeMeta,
      isLight: themeMeta.isLight,
      setTheme,
    };
  }, [theme, setTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
