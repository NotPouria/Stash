import { hashTip, normalizeTipKey } from '../utils/tipHash';
import {
  fetchJsonWithTimeout,
  getRemoteDataUrl,
  isNativeApp,
  readNativeCachedJson,
  writeNativeCachedJson,
} from './native';

export type TipsTranslationMap = Record<string, string>;

const TIPS_FA_CACHE_KEY = 'stash:v1:tips-fa';

function resolveBundledTipsFaUrl(): string {
  return new URL('./data/tips-fa.json', document.baseURI).toString();
}

function isValidTipsMap(parsed: unknown): parsed is TipsTranslationMap {
  return Boolean(parsed && typeof parsed === 'object' && !Array.isArray(parsed));
}

export function loadCachedTipsFa(): TipsTranslationMap {
  try {
    const raw = window.localStorage.getItem(TIPS_FA_CACHE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!isValidTipsMap(parsed)) return {};
    return parsed;
  } catch {
    return {};
  }
}

function saveCachedTipsFa(map: TipsTranslationMap): void {
  try {
    window.localStorage.setItem(TIPS_FA_CACHE_KEY, JSON.stringify(map));
  } catch {
    // Quota full or private mode — Workbox or native Cache Storage backs tips-fa.json
  }
}

async function fetchBundledTipsFa(): Promise<TipsTranslationMap> {
  try {
    const res = await fetch(resolveBundledTipsFaUrl(), { cache: 'default' });
    if (!res.ok) return {};
    const parsed: unknown = await res.json();
    return isValidTipsMap(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export async function loadNativeOfflineTipsFa(): Promise<TipsTranslationMap> {
  const [cachedRemote, bundled] = await Promise.all([
    readNativeCachedJson<TipsTranslationMap>('tips-fa.json'),
    fetchBundledTipsFa(),
  ]);
  const merged: TipsTranslationMap = {
    ...bundled,
    ...(isValidTipsMap(cachedRemote) ? cachedRemote : {}),
  };
  if (Object.keys(merged).length > 0) {
    saveCachedTipsFa(merged);
  }
  return merged;
}

export async function fetchTipsFa(forceNetwork = false): Promise<TipsTranslationMap> {
  if (isNativeApp()) {
    try {
      const remoteUrl = getRemoteDataUrl('tips-fa.json', forceNetwork);
      const parsed = await fetchJsonWithTimeout<TipsTranslationMap>(remoteUrl, {
        timeoutMs: forceNetwork ? 12000 : 8000,
        forceNetwork,
      });
      if (isValidTipsMap(parsed) && Object.keys(parsed).length > 0) {
        void writeNativeCachedJson('tips-fa.json', parsed);
        saveCachedTipsFa(parsed);
        return parsed;
      }
    } catch {
      // Fall back to offline cache or bundled APK dictionary
    }

    const offline = await loadNativeOfflineTipsFa();
    if (Object.keys(offline).length > 0) {
      return offline;
    }
    return loadCachedTipsFa();
  }

  const url = resolveBundledTipsFaUrl();
  try {
    const res = await fetch(url, {
      cache: forceNetwork ? 'reload' : 'default',
    });
    if (!res.ok) {
      return loadCachedTipsFa();
    }
    const parsed: unknown = await res.json();
    if (!isValidTipsMap(parsed)) {
      return loadCachedTipsFa();
    }
    if (Object.keys(parsed).length > 0) {
      saveCachedTipsFa(parsed);
    }
    return parsed;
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
