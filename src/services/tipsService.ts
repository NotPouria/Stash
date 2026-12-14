import { hashTip, normalizeTipKey } from '../utils/tipHash';

export type TipsTranslationMap = Record<string, string>;

const TIPS_FA_CACHE_KEY = 'stash:v1:tips-fa';

function resolveTipsFaUrl(): string {
  return new URL('./data/tips-fa.json', document.baseURI).toString();
}

export function loadCachedTipsFa(): TipsTranslationMap {
  try {
    const raw = window.localStorage.getItem(TIPS_FA_CACHE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as TipsTranslationMap;
  } catch {
    return {};
  }
}

function saveCachedTipsFa(map: TipsTranslationMap): void {
  try {
    window.localStorage.setItem(TIPS_FA_CACHE_KEY, JSON.stringify(map));
  } catch {
    // Quota full or private mode — Workbox cache still backs ./data/tips-fa.json
  }
}

export async function fetchTipsFa(forceNetwork = false): Promise<TipsTranslationMap> {
  const url = resolveTipsFaUrl();
  try {
    const res = await fetch(url, {
      cache: forceNetwork ? 'reload' : 'default',
    });
    if (!res.ok) {
      return loadCachedTipsFa();
    }
    const parsed: unknown = await res.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return loadCachedTipsFa();
    }
    const map = parsed as TipsTranslationMap;
    if (Object.keys(map).length > 0) {
      saveCachedTipsFa(map);
    }
    return map;
  } catch {
    return loadCachedTipsFa();
  }
}

export function lookupPersianTip(
  englishTip: string | undefined,
  tipsFa: TipsTranslationMap,
): string | undefined {
  if (!englishTip) return undefined;
  const norm = normalizeTipKey(englishTip);
  if (!norm) return undefined;
  return tipsFa[hashTip(norm)] ?? englishTip;
}
