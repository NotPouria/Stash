import { hashTip, normalizeTipKey } from '../utils/tipHash';
import {
  fetchJsonTextWithTimeout,
  getApkBuildStamp,
  getRemoteDataUrl,
  isNativeApp,
  readNativeCachedEntry,
  writeNativeCachedText,
} from './native';

export type TipsTranslationMap = Record<string, string>;

function resolveBundledTipsFaUrl(): string {
  return new URL('./data/tips-fa.json', document.baseURI).toString();
}

function isValidTipsMap(parsed: unknown): parsed is TipsTranslationMap {
  return Boolean(parsed && typeof parsed === 'object' && !Array.isArray(parsed));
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

export async function getWebCachedTipsFa(): Promise<TipsTranslationMap> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return {};
  }
  try {
    const match = await window.caches.match(resolveBundledTipsFaUrl());
    if (!match) return {};
    const parsed: unknown = await match.json();
    return isValidTipsMap(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export async function loadNativeOfflineTipsFa(): Promise<TipsTranslationMap> {
  const cachedEntry = await readNativeCachedEntry('tips-fa.json');
  const currentBuild = getApkBuildStamp();

  if (
    cachedEntry &&
    (!currentBuild || cachedEntry.meta.apkBuild === currentBuild)
  ) {
    try {
      const parsed: unknown = await cachedEntry.response.json();
      if (isValidTipsMap(parsed) && Object.keys(parsed).length > 0) {
        return parsed;
      }
    } catch {
      // Fall through to bundled APK copy
    }
  }

  const bundled = await fetchBundledTipsFa();
  if (!cachedEntry) return bundled;

  try {
    const cachedRemote: unknown = await cachedEntry.response.json();
    if (isValidTipsMap(cachedRemote)) {
      return { ...bundled, ...cachedRemote };
    }
  } catch {
    // Ignore corrupt cache
  }
  return bundled;
}

export async function fetchTipsFa(forceNetwork = false): Promise<TipsTranslationMap> {
  if (isNativeApp()) {
    try {
      const remoteUrl = getRemoteDataUrl('tips-fa.json', forceNetwork);
      const { data: parsed, rawText } =
        await fetchJsonTextWithTimeout<TipsTranslationMap>(remoteUrl, {
          timeoutMs: forceNetwork ? 12000 : 8000,
          forceNetwork,
        });
      if (isValidTipsMap(parsed) && Object.keys(parsed).length > 0) {
        const buildStamp = getApkBuildStamp();
        void writeNativeCachedText(
          'tips-fa.json',
          rawText,
          buildStamp ? { 'X-Stash-Apk-Build': buildStamp } : undefined,
        );
        return parsed;
      }
    } catch {
      // Fall back to offline Cache Storage or bundled APK dictionary
    }

    return loadNativeOfflineTipsFa();
  }

  const url = resolveBundledTipsFaUrl();
  try {
    const res = await fetch(url, {
      cache: forceNetwork ? 'reload' : 'default',
    });
    if (!res.ok) {
      return getWebCachedTipsFa();
    }
    const parsed: unknown = await res.json();
    if (!isValidTipsMap(parsed)) {
      return getWebCachedTipsFa();
    }
    return parsed;
  } catch {
    return getWebCachedTipsFa();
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
